// Màn hình Nâng cấp tài khoản VIP Premium và thanh toán tự động qua mã VietQR
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Crown,
  Sparkles,
  QrCode,
  CheckCircle2,
  BookOpen,
  Headphones,
  RefreshCw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useSubscriptionPlansQuery } from '@/features/upgrade/hooks/use.subscription.query'
import type { SubscriptionPlanDto } from '@/features/upgrade/schemas/subscription.schema'
import { VietQrPaymentContent } from '@/features/upgrade/components/vietqr.payment.content'
import { checkPaymentOrderOnce, mergePaymentOrderStatus } from '@/features/upgrade/lib/payment.order'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'

export interface DisplayPlan {
  slug: string
  billing_cycle: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'LIFETIME' | string
  title: string
  price: number
  priceLabel: string
  period: string
  badge: string | null
  isPopular: boolean
}

export default function UpgradeVipScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)
  const [refreshing, setRefreshing] = useState(false)

  const {
    data: remotePlans = [],
    isLoading: isLoadingPlans,
    isError: isPlansError,
    refetch: refetchPlans,
  } = useSubscriptionPlansQuery()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await refetchPlans()
    } finally {
      setRefreshing(false)
    }
  }, [refetchPlans])

  const perks = useMemo(
    () => [
      {
        icon: Sparkles,
        title: t('upgrade.perkAiTitle'),
        desc: t('upgrade.perkAiDesc'),
      },
      {
        icon: BookOpen,
        title: t('upgrade.perkToeicTitle'),
        desc: t('upgrade.perkToeicDesc'),
      },
      {
        icon: Headphones,
        title: t('upgrade.perkListeningTitle'),
        desc: t('upgrade.perkListeningDesc'),
      },
    ],
    [t],
  )

  const plans = useMemo<DisplayPlan[]>(() => {
    if (!remotePlans || remotePlans.length === 0) return []
    return remotePlans
      .filter((p: SubscriptionPlanDto) => p.is_active !== false && p.price > 0)
      .map((p: SubscriptionPlanDto) => {
        const effectivePrice =
          typeof p.discount_price === 'number' && p.discount_price > 0 && p.discount_price < p.price
            ? p.discount_price
            : p.price
        return {
          slug: p.slug,
          billing_cycle: p.billing_cycle || 'MONTHLY',
          title:
            (i18n.language === 'en'
              ? (p.name || p.name_vi)
              : (p.name_vi || p.name)) ||
            (p.billing_cycle === 'YEARLY'
              ? t('upgrade.yearlyPlan')
              : p.billing_cycle === 'LIFETIME'
                ? t('upgrade.lifetimePlan')
                : p.billing_cycle === 'QUARTERLY'
                  ? isVi
                    ? 'Gói 3 Tháng'
                    : '3-Month Plan'
                  : t('upgrade.monthlyPlan')),
          price: effectivePrice,
          priceLabel: `${effectivePrice.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} ${t('common.currency')}`,
          period:
            p.billing_cycle === 'YEARLY'
              ? t('upgrade.perYear')
              : p.billing_cycle === 'LIFETIME'
                ? t('upgrade.lifetime')
                : p.billing_cycle === 'QUARTERLY'
                  ? isVi
                    ? '/ 3 tháng'
                    : '/ 3 months'
                  : t('upgrade.perMonth'),
          badge: p.badge || (p.is_popular ? t('upgrade.save38') : null),
          isPopular: Boolean(p.is_popular),
        }
      })
  }, [remotePlans, t, i18n.language])

  const [selectedPlanSlug, setSelectedPlanSlug] = useState<string>('')
  useEffect(() => {
    if (plans.length > 0 && !selectedPlanSlug) {
      const popular = plans.find((p) => p.isPopular) || plans[0]
      if (popular) setSelectedPlanSlug(popular.slug)
    }
  }, [plans, selectedPlanSlug])

  const selectedPlan = useMemo<DisplayPlan | null>(() => {
    return plans.find((p: DisplayPlan) => p.slug === selectedPlanSlug) || plans[0] || null
  }, [plans, selectedPlanSlug])

  const finalAmount = selectedPlan?.price ?? 0
  const [isProcessing, setIsProcessing] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [isOrderExpired, setIsOrderExpired] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleUpgradePaid = () => {
    setIsPaid(true)
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    if (user) {
      setUser({ ...user, is_premium: true })
    }
    void useAuthStore.getState().checkAuth()
  }

  useEffect(() => {
    if (order && !isPaid && !isOrderExpired) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(order.order_code)
          if (statusRes.status === 'PAID') {
            handleUpgradePaid()
          } else if (statusRes.status === 'UNDERPAID') {
            setOrder((prev) => mergePaymentOrderStatus(prev, statusRes))
          } else if (statusRes.status === 'EXPIRED' || statusRes.status === 'CANCELLED') {
            setIsOrderExpired(true)
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
          }
        } catch {}
      }, 3000)
    }

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [order, isPaid, isOrderExpired, user, setUser])

  const handleCheckOrderStatus = async () => {
    if (!order || isCheckingStatus) return
    setIsCheckingStatus(true)
    try {
      await checkPaymentOrderOnce({
        order,
        locale: i18n.language === 'en' ? 'en-US' : 'vi-VN',
        currencyLabel: t('common.currency'),
        translate: t,
        fetchStatus: (code) => subscriptionService.getPaymentOrderStatus(code),
        onPaid: handleUpgradePaid,
        onUpdateOrder: setOrder,
        onExpired: () => {
          setIsOrderExpired(true)
          if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
        },
        onNotify: (toast) => showToast(toast),
      })
    } finally {
      setIsCheckingStatus(false)
    }
  }

  const handleCreateOrder = async () => {
    if (!selectedPlan) return
    try {
      setIsProcessing(true)
      setIsOrderExpired(false)
      const res = await subscriptionService.createPaymentOrder({
        plan_slug: selectedPlan.slug,
        billing_cycle: selectedPlan.billing_cycle,
        order_type: 'SUBSCRIPTION',
        amount: finalAmount,
      })
      setOrder(res)
    } catch {
      showToast({
        title: t('common.error'),
        message: t('errors.serverErrorDesc'),
        type: 'error',
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const [isCancelling, setIsCancelling] = useState(false)

  const handleCancelSubscription = () => {
    showConfirm({
      title: t('upgrade.cancelConfirmTitle'),
      message: t('upgrade.cancelConfirmMsg'),
      confirmText: t('upgrade.cancelConfirmBtn'),
      cancelText: t('upgrade.cancelKeepBtn'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setIsCancelling(true)
          await subscriptionService.cancelSubscription('User requested cancel from mobile app')
          if (user) {
            setUser({ ...user, is_premium: false })
          }
        } catch {
          showToast({
            title: t('common.error'),
            message: t('upgrade.cancelError'),
            type: 'error',
          })
        } finally {
          setIsCancelling(false)
        }
      },
    })
  }

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
    setIsOrderExpired(false)
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('upgrade.title')}</Text>
          <Text className="text-xs text-textSecondary font-medium">{t('upgrade.subtitle')}</Text>
        </View>
        <View className="w-10" />
      </View>

      <View className="flex-1 bg-background">
        <ScrollView
        contentContainerClassName="p-4 gap-5 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View className="bg-surface rounded-3xl p-6 items-center border border-warning/30 shadow-sm relative overflow-hidden">
          <View className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-warningSoft/50" />
          <View className="w-16 h-16 rounded-2xl bg-warning items-center justify-center mb-3.5 shadow-sm">
            <Crown size={32} color="#ffffff" />
          </View>
          <Text className="text-xl font-black text-textPrimary text-center">{t('upgrade.bannerTitle')}</Text>
          <Text className="text-sm text-textSecondary text-center mt-2 leading-relaxed max-w-[280px]">
            {t('upgrade.bannerDesc')}
          </Text>
        </View>

        {user?.is_premium && (
          <View className="bg-surface rounded-2xl p-4 border border-warning/40 shadow-sm">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-3">
                <View className="w-10 h-10 rounded-xl bg-warningSoft items-center justify-center">
                  <Crown size={20} color={theme.colors.warning} />
                </View>
                <View>
                  <Text className="text-sm font-bold text-textPrimary">
                    {t('upgrade.currentPlanLabel', { plan: user.subscription_plan || 'VIP PRO' })}
                  </Text>
                  <Text className="text-xs text-textSecondary mt-0.5">
                    {user.subscription_expires_at
                      ? t('upgrade.activeUntil', {
                          date: new Date(user.subscription_expires_at).toLocaleDateString(
                            i18n.language === 'en' ? 'en-US' : 'vi-VN',
                          ),
                        })
                      : t('upgrade.lifetimeAccess')}
                  </Text>
                </View>
              </View>
              <View className="bg-primarySoft px-3 py-1 rounded-full border border-primary/20">
                <Text className="text-[11px] font-bold text-primary">{t('common.active').toUpperCase()}</Text>
              </View>
            </View>

            <TouchableOpacity
              className="py-2.5 rounded-xl border border-error/30 items-center bg-error/5"
              onPress={handleCancelSubscription}
              disabled={isCancelling}
              activeOpacity={0.8}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color={theme.colors.error} />
              ) : (
                <Text className="text-xs font-bold text-error">{t('upgrade.cancelAutoRenew')}</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View className="gap-3">
          <Text className="text-base font-bold text-textPrimary">{t('upgrade.perksTitle')}</Text>
          <View className="gap-2.5">
            {perks.map((perk, idx) => {
              const IconComp = perk.icon
              return (
                <View key={idx} className="flex-row items-center bg-surface rounded-2xl p-3.5 border border-primary/10 shadow-sm gap-3.5">
                  <View className="w-11 h-11 rounded-2xl bg-primarySoft items-center justify-center">
                    <IconComp size={22} color={theme.colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-textPrimary">{perk.title}</Text>
                    <Text className="text-xs text-textSecondary mt-0.5 leading-snug">{perk.desc}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className="gap-3">
          <Text className="text-base font-bold text-textPrimary">{t('upgrade.choosePlanTitle')}</Text>

          {isLoadingPlans ? (
            <View className="py-10 items-center justify-center bg-surface rounded-2xl border border-border">
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text className="text-xs text-textSecondary mt-2.5 font-bold">
                {isVi ? 'Đang tải danh sách gói VIP...' : 'Loading VIP plans...'}
              </Text>
            </View>
          ) : isPlansError || plans.length === 0 ? (
            <View className="py-8 px-4 items-center justify-center bg-surface rounded-2xl border border-border">
              <Text className="text-xs text-textSecondary font-bold text-center">
                {isVi
                  ? 'Không thể tải thông tin gói VIP từ hệ thống.'
                  : 'Unable to load VIP plans from the server.'}
              </Text>
              <TouchableOpacity
                onPress={() => refetchPlans()}
                activeOpacity={0.7}
                className="mt-3 px-4 py-2 rounded-xl bg-primary flex-row items-center gap-1.5"
              >
                <RefreshCw size={14} color="#ffffff" />
                <Text className="text-xs font-bold text-white">{isVi ? 'Thử lại' : 'Retry'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="gap-3">
              {plans.map((plan: DisplayPlan) => {
                const isSelected = selectedPlan?.slug === plan.slug

                return (
                  <TouchableOpacity
                    key={plan.slug}
                    className={`bg-surface rounded-2xl p-4 border-2 relative shadow-sm ${
                      isSelected
                        ? 'border-primary bg-primarySoft/40'
                        : plan.isPopular
                          ? 'border-warning/50'
                          : 'border-primary/10'
                    }`}
                    onPress={() => {
                      setSelectedPlanSlug(plan.slug)
                    }}
                    activeOpacity={0.8}
                  >
                    {plan.badge ? (
                      <View className="absolute -top-2.5 right-4 bg-warning px-2.5 py-0.5 rounded-full shadow-sm">
                        <Text className="text-[10px] font-black text-white">{plan.badge}</Text>
                      </View>
                    ) : null}

                    <View className="flex-row justify-between items-center">
                      <Text className="text-base font-bold text-textPrimary">{plan.title}</Text>
                      <View className={`w-5 h-5 rounded-full border-2 items-center justify-center ${isSelected ? 'border-primary' : 'border-primary/20'}`}>
                        {isSelected ? <View className="w-2.5 h-2.5 rounded-full bg-primary" /> : null}
                      </View>
                    </View>

                    <View className="flex-row items-baseline mt-2">
                      <Text className="text-2xl font-black text-primary">{plan.priceLabel}</Text>
                      <Text className="text-xs text-textSecondary font-medium"> {plan.period}</Text>
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>

        {selectedPlan && (
          <View className="bg-surface rounded-2xl p-4 border border-border gap-3 shadow-xs">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-semibold text-textSecondary">
                {isVi ? 'Giá gói VIP' : 'VIP Plan Price'}
              </Text>
              <Text className="text-xs font-bold text-textPrimary">{selectedPlan.priceLabel}</Text>
            </View>

            <View className="h-px bg-border my-0.5" />

            <View className="flex-row justify-between items-center">
              <Text className="text-sm font-black text-textPrimary">
                {isVi ? 'Tổng thanh toán' : 'Total Payment'}
              </Text>
              <Text className="text-base font-black text-primary">
                {finalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
              </Text>
            </View>
          </View>
        )}

        <TouchableOpacity
          className={`flex-row items-center justify-center bg-primary py-4 rounded-2xl shadow-md ${
            isProcessing || !selectedPlan ? 'opacity-60' : ''
          }`}
          onPress={handleCreateOrder}
          disabled={isProcessing || !selectedPlan}
          activeOpacity={0.8}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color={theme.colors.white} />
          ) : (
            <View className="flex-row items-center gap-2">
              <QrCode size={20} color={theme.colors.white} />
              <Text className="text-white text-base font-bold">
                {isVi ? 'Thanh toán VietQR' : 'Pay with VietQR'} ({finalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')})
              </Text>
            </View>
          )}
        </TouchableOpacity>
        </ScrollView>
      </View>

      {order ? (
        <AppModal
          visible={Boolean(order)}
          onClose={closeQrModal}
          title={t('upgrade.paymentModalTitle')}
          icon={<QrCode size={18} color={theme.colors.primary} />}
        >
          {isPaid ? (
            <View className="items-center py-6 gap-3">
              <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-1">
                <CheckCircle2 size={40} color={theme.colors.primary} />
              </View>
              <Text className="text-xl font-black text-textPrimary">{t('upgrade.welcomeVip')}</Text>
              <Text className="text-sm text-textSecondary text-center leading-relaxed">
                {t('upgrade.vipActivatedDesc')}
              </Text>
              <TouchableOpacity
                className="mt-4 bg-primary px-6 py-3.5 rounded-2xl shadow-sm w-full items-center"
                onPress={() => {
                  closeQrModal()
                  router.replace('/(tabs)/profile')
                }}
                activeOpacity={0.8}
              >
                <Text className="text-white text-sm font-bold">{t('upgrade.startExperience')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <VietQrPaymentContent
              order={order}
              instructionText={t('upgrade.scanQrPrompt')}
              waitingText={t('upgrade.autoActivating')}
              isExpiredFromServer={isOrderExpired}
              isRecreating={isProcessing}
              isCheckingStatus={isCheckingStatus}
              onRecreateOrder={handleCreateOrder}
              onCheckStatus={handleCheckOrderStatus}
              onExpired={() => setIsOrderExpired(true)}
            />
          )}
        </AppModal>
      ) : null}
    </SafeAreaView>
  )
}
