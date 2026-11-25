// Màn hình Giỏ hàng khóa học và thanh toán chuyển khoản ngân hàng qua mã VietQR tự động
import { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Clipboard,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  QrCode,
  CheckCircle2,
  Heart,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  BookOpen,
  User,
  Ticket,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { cartService } from '@/features/cart/services/cart.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { Cart } from '@/features/cart/types/cart.types'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { VoucherSelectorModal } from '@/features/vouchers/components/voucher.selector.modal'
import type { UserVoucher } from '@/features/vouchers/types/voucher'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function CartScreen() {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [cart, setCart] = useState<Cart | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)
  const [selectedVoucher, setSelectedVoucher] = useState<UserVoucher | null>(null)
  const [discountAmount, setDiscountAmount] = useState<number>(0)
  const [showVoucherModal, setShowVoucherModal] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleCopyText = (text: string, field: string) => {
    if (!text) return
    Clipboard.setString(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const fetchCart = async () => {
    try {
      setIsLoading(true)
      const data = await cartService.getCart()
      setCart(data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    } finally {
      setIsLoading(false)
    }
  }

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      const data = await cartService.getCart()
      setCart(data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchCart()
  }, [])

  useEffect(() => {
    if (order && !isPaid) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(order.order_code)
          if (statusRes.status === 'PAID') {
            setIsPaid(true)
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            await cartService.clearCart()
            fetchCart()
          }
        } catch {}
      }, 3000)
    }

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [order, isPaid])

  const handleRemoveItem = async (courseId: string) => {
    try {
      const updated = await cartService.removeFromCart(courseId)
      setCart(updated)
      showToast({ type: 'success', message: t('cart.removeItemSuccess') })
    } catch {
      showToast({ type: 'error', message: t('cart.removeItemError') })
    }
  }

  const handleClearCart = async () => {
    showConfirm({
      title: t('cart.clearCartTitle'),
      message: t('cart.clearCartMessage'),
      confirmText: t('cart.clearCartConfirm'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const updated = await cartService.clearCart()
          setCart(updated)
          showToast({ type: 'success', message: t('cart.clearCartSuccess') })
        } catch {
          showToast({ type: 'error', message: t('cart.clearCartError') })
        }
      },
    })
  }

  const proceedToCheckout = async () => {
    if (!cart || cart.items.length === 0) return

    try {
      setIsProcessing(true)
      const courseIds = cart.items.map((i) => i.course_id)
      const finalAmount = Math.max(0, cart.total_amount - discountAmount)
      const newOrder = await subscriptionService.createPaymentOrder({
        order_type: 'COURSE',
        course_ids: courseIds,
        amount: finalAmount,
        billing_cycle: 'ONCE',
        voucher_code: selectedVoucher?.code,
      })
      setOrder(newOrder)
    } catch {
      showAlert({
        type: 'error',
        title: t('common.error'),
        message: t('errors.serverErrorDesc'),
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCheckout = async () => {
    if (!cart || cart.items.length === 0) return

    const hasPlacementScore = Boolean(
      (user?.placement_test_score && Number(user.placement_test_score) > 0) ||
      (user?.current_estimated_score && Number(user.current_estimated_score) > 0) ||
      (user?.target_toeic_score && Number(user.target_toeic_score) > 0) ||
      user?.placement_tested_at
    )

    if (!hasPlacementScore) {
      setShowPlacementPromptModal(true)
      return
    }

    proceedToCheckout()
  }

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
    setCopiedField(null)
  }

  const items = cart?.items || []
  const totalAmount = cart?.total_amount || 0
  const finalAmount = Math.max(0, totalAmount - discountAmount)

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 bg-surface border-b border-slate-100 shadow-xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl bg-surfaceSubtle items-center justify-center border border-slate-200/70"
          activeOpacity={0.7}
        >
          <ArrowLeft size={19} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 ml-3.5">
          <Text className="text-lg font-black text-slate-900 tracking-tight">{t('cart.title')}</Text>
          <Text className="text-xs text-slate-500 font-bold mt-0.5">
            {t('cart.coursesCount', { count: items.length })}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => router.push('/wishlist')}
            className="w-10 h-10 rounded-2xl bg-surfaceSubtle items-center justify-center border border-slate-200/70 shadow-xs"
            activeOpacity={0.7}
            accessibilityLabel={t('wishlist.title')}
          >
            <Heart size={18} color="#ef4444" />
          </TouchableOpacity>

          {items.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearCart}
              className="w-10 h-10 rounded-2xl bg-rose-50 items-center justify-center border border-rose-200/70 shadow-xs"
              activeOpacity={0.7}
              accessibilityLabel={t('cart.clearCartTitle')}
            >
              <Trash2 size={16} color={theme.colors.error} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-bold text-slate-500">{t('cart.loading')}</Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-200 items-center justify-center mb-4 shadow-xs">
            <ShoppingCart size={36} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('cart.emptyTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('cart.emptyDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-xs flex-row items-center gap-2"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.85}
          >
            <Sparkles size={16} color="#ffffff" />
            <Text className="text-white text-xs font-black">{t('cart.exploreCourses')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerClassName="p-4 gap-3.5 pb-36"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
              />
            }
            ListHeaderComponent={
              <View className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3 flex-row items-center gap-2.5 mb-1">
                <ShieldCheck size={20} color="#059669" />
                <View className="flex-1">
                  <Text className="text-xs font-black text-emerald-900">{t('cart.securePayment')}</Text>
                  <Text className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                    {t('cart.lifetimeAccess')}
                  </Text>
                </View>
              </View>
            }
            renderItem={({ item }) => (
              <View className="bg-surface rounded-3xl p-4 border border-slate-200/80 shadow-xs flex-row items-start gap-3.5">
                <View className="w-24 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60 relative">
                  {item.thumbnail_url ? (
                    <Image
                      source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                      className="w-full h-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="w-full h-full bg-emerald-50 items-center justify-center">
                      <BookOpen size={24} color={theme.colors.primary} />
                    </View>
                  )}
                </View>

                <View className="flex-1 justify-between py-0.5 min-h-[76px]">
                  <Text className="text-xs font-black text-slate-900 leading-snug" numberOfLines={2}>
                    {item.title}
                  </Text>

                  {item.instructor_name ? (
                    <View className="flex-row items-center gap-1 mt-1">
                      <User size={11} color="#64748b" />
                      <Text className="text-[11px] text-slate-500 font-medium" numberOfLines={1}>
                        {item.instructor_name}
                      </Text>
                    </View>
                  ) : null}

                  <View className="flex-row items-baseline gap-1 mt-1.5">
                    <Text className="text-sm font-black text-emerald-600">
                      {item.price.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200/70 items-center justify-center mt-0.5"
                  onPress={() => handleRemoveItem(item.course_id)}
                  activeOpacity={0.7}
                  accessibilityLabel={t('cart.removeItemSuccess')}
                >
                  <Trash2 size={14} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            )}
            ListFooterComponent={
              <View className="bg-surface rounded-3xl p-4 border border-slate-200/80 shadow-xs gap-2.5 mt-1">
                <Text className="text-xs font-black text-slate-900 tracking-tight mb-1">
                  {t('dashboard.overview')}
                </Text>

                <TouchableOpacity
                  onPress={() => setShowVoucherModal(true)}
                  activeOpacity={0.7}
                  className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-dashed border-primary/50 mb-1"
                >
                  <View className="flex-row items-center gap-2 flex-1 mr-2">
                    <Ticket size={16} color={theme.colors.primary} />
                    <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                      {selectedVoucher
                        ? `Ưu đãi: ${selectedVoucher.code} (-${selectedVoucher.discount_percent}%)`
                        : 'Chọn hoặc nhập thẻ ưu đãi (Voucher)'}
                    </Text>
                  </View>
                  <Text className="text-xs font-bold text-primary">
                    {selectedVoucher ? 'Đổi thẻ' : 'Chọn thẻ'}
                  </Text>
                </TouchableOpacity>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs font-semibold text-slate-500">{t('cart.subtotal')}</Text>
                  <Text className="text-xs font-black text-slate-800">
                    {totalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs font-semibold text-slate-500">{t('cart.discount')}</Text>
                  <Text className={`text-xs font-bold ${discountAmount > 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                    {discountAmount > 0
                      ? `-${discountAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} ${t('common.currency')}`
                      : `0 ${t('common.currency')}`}
                  </Text>
                </View>

                <View className="h-px bg-slate-100 my-1" />

                <View className="flex-row justify-between items-center">
                  <Text className="text-sm font-black text-slate-900">{t('cart.totalPayment')}</Text>
                  <Text className="text-base font-black text-emerald-600">
                    {finalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                  </Text>
                </View>
              </View>
            }
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface/95 border-t border-slate-200/80 px-5 py-3.5 pb-6 shadow-lg backdrop-blur-md">
            <View className="flex-row items-center justify-between mb-2.5">
              <Text className="text-xs font-bold text-slate-500">{t('cart.totalPayment')}</Text>
              <Text className="text-lg font-black text-emerald-600">
                {finalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
              </Text>
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                isProcessing ? 'opacity-60' : ''
              }`}
              onPress={handleCheckout}
              disabled={isProcessing}
              activeOpacity={0.85}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <QrCode size={17} color="#ffffff" />
                  <Text className="text-white text-xs font-black">{t('cart.checkoutButton')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {order ? (
        <AppModal
          visible={Boolean(order)}
          onClose={closeQrModal}
          title={t('cart.qrModalTitle')}
          subtitle={t('cart.qrModalSubtitle')}
          icon={<QrCode size={18} color={theme.colors.primary} />}
        >
          {isPaid ? (
            <View className="items-center py-5 gap-2">
              <View className="w-16 h-16 rounded-full bg-emerald-50 items-center justify-center mb-1 border border-emerald-200">
                <CheckCircle2 size={40} color={theme.colors.success} />
              </View>
              <Text className="text-base font-black text-emerald-700">{t('cart.paymentSuccessTitle')}</Text>
              <Text className="text-xs text-slate-500 text-center leading-relaxed max-w-[260px]">
                {t('cart.paymentSuccessDesc')}
              </Text>
              <TouchableOpacity
                className="mt-4 bg-primary px-7 py-3 rounded-2xl shadow-xs"
                onPress={() => {
                  closeQrModal()
                  router.push('/(tabs)/courses')
                }}
                activeOpacity={0.85}
              >
                <Text className="text-white text-xs font-black">{t('cart.learnNow')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center gap-3">
              <View className="flex-row items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
                <View className="w-2 h-2 rounded-full bg-amber-500" />
                <Text className="text-[11px] font-bold text-amber-800">{t('cart.waitingPayment')}</Text>
              </View>

              {order.qr_url ? (
                <Image
                  source={{ uri: order.qr_url }}
                  className="w-48 h-48 rounded-2xl bg-white border border-slate-200"
                  resizeMode="contain"
                />
              ) : (
                <View className="w-48 h-48 rounded-2xl bg-surfaceSubtle items-center justify-center border border-slate-200">
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
              )}

              <View className="w-full bg-surfaceSubtle rounded-2xl p-3.5 border border-slate-200/80 gap-2.5">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs font-medium text-slate-500">{t('cart.amountLabel')}</Text>
                  <Text className="text-sm font-black text-emerald-600">
                    {order.amount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                  </Text>
                </View>

                {order.order_code ? (
                  <View className="flex-row justify-between items-center pt-2 border-t border-slate-200/60">
                    <Text className="text-xs font-medium text-slate-500">{t('cart.transferContentLabel')}</Text>
                    <TouchableOpacity
                      onPress={() => handleCopyText(String(order.order_code), 'code')}
                      className="flex-row items-center gap-1.5 bg-surface px-2.5 py-1 rounded-xl border border-slate-200"
                      activeOpacity={0.7}
                    >
                      <Text className="text-xs font-black text-slate-900">{order.order_code}</Text>
                      {copiedField === 'code' ? (
                        <Check size={12} color={theme.colors.success} />
                      ) : (
                        <Copy size={12} color="#94a3b8" />
                      )}
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            </View>
          )}
        </AppModal>
      ) : null}

      <CoursePlacementPromptModal
        open={showPlacementPromptModal}
        onClose={() => setShowPlacementPromptModal(false)}
        onProceedPurchase={() => {
          setShowPlacementPromptModal(false)
          proceedToCheckout()
        }}
      />

      <VoucherSelectorModal
        open={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        orderType="COURSE"
        totalAmount={totalAmount}
        selectedVoucher={selectedVoucher}
        onApplyVoucher={(voucher, disc) => {
          setSelectedVoucher(voucher)
          setDiscountAmount(disc)
        }}
      />
    </SafeAreaView>
  )
}
