// Màn hình Nâng cấp tài khoản VIP Premium và thanh toán tự động qua mã VietQR
import React, { useState, useEffect, useRef, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Crown,
  Sparkles,
  QrCode,
  CheckCircle2,
  Zap,
  BookOpen,
  Headphones,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useSubscriptionPlansQuery } from '@/features/upgrade/hooks/use.subscription.query'
import type { SubscriptionPlanDto } from '@/features/upgrade/schemas/subscription.schema'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export interface DisplayPlan {
  slug: string
  billing_cycle: 'MONTHLY' | 'YEARLY' | 'LIFETIME'
  title: string
  price: number
  priceLabel: string
  period: string
  badge: string | null
  isPopular: boolean
}

const DEFAULT_PLANS: DisplayPlan[] = [
  {
    slug: 'vip-monthly',
    billing_cycle: 'MONTHLY' as const,
    title: 'Gói 1 Tháng',
    price: 199000,
    priceLabel: '199.000 đ',
    period: '/ tháng',
    badge: null,
    isPopular: false,
  },
  {
    slug: 'vip-yearly',
    billing_cycle: 'YEARLY' as const,
    title: 'Gói 1 Năm',
    price: 1490000,
    priceLabel: '1.490.000 đ',
    period: '/ năm',
    badge: 'TIẾT KIỆM 38%',
    isPopular: true,
  },
  {
    slug: 'vip-lifetime',
    billing_cycle: 'LIFETIME' as const,
    title: 'Gói Trọn Đời',
    price: 2990000,
    priceLabel: '2.990.000 đ',
    period: 'trọn đời',
    badge: 'ƯU ĐÃI LỚN',
    isPopular: false,
  },
]

const PERKS = [
  {
    icon: Sparkles,
    title: 'Gia sư AI không giới hạn',
    desc: 'Hỏi đáp bài tập, phân tích lỗi sai và dịch thuật song ngữ tức thì',
  },
  {
    icon: BookOpen,
    title: 'Trọn bộ 50+ đề thi TOEIC ETS',
    desc: 'Thi thử không giới hạn, xem đáp án chi tiết và mẹo làm bài',
  },
  {
    icon: Headphones,
    title: 'Luyện nghe chép & Phát âm AI',
    desc: 'Truy cập toàn bộ bài tập Dictation và chấm điểm phát âm chuẩn',
  },
  {
    icon: Zap,
    title: 'Tăng tốc x2 điểm kinh nghiệm (XP)',
    desc: 'Nâng cao vị trí dẫn đầu trên Bảng Vinh Danh học viên toàn quốc',
  },
]

export default function UpgradeVipScreen() {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const { data: remotePlans = [] } = useSubscriptionPlansQuery()

  const plans = useMemo<DisplayPlan[]>(() => {
    if (remotePlans && remotePlans.length > 0) {
      return remotePlans.map((p: SubscriptionPlanDto) => {
        const effectivePrice =
          typeof p.discount_price === 'number' && p.discount_price > 0 && p.discount_price < p.price
            ? p.discount_price
            : p.price
        return {
          slug: p.slug,
          billing_cycle: (p.billing_cycle || 'MONTHLY') as 'MONTHLY' | 'YEARLY' | 'LIFETIME',
          title:
            p.name_vi ||
            p.name ||
            (p.billing_cycle === 'YEARLY'
              ? 'Gói 1 Năm'
              : p.billing_cycle === 'LIFETIME'
                ? 'Gói Trọn Đời'
                : 'Gói 1 Tháng'),
          price: effectivePrice,
          priceLabel: `${effectivePrice.toLocaleString('vi-VN')} đ`,
          period:
            p.billing_cycle === 'YEARLY'
              ? '/ năm'
              : p.billing_cycle === 'LIFETIME'
                ? 'trọn đời'
                : '/ tháng',
          badge: p.badge || (p.is_popular ? 'TIẾT KIỆM' : null),
          isPopular: Boolean(p.is_popular),
        }
      })
    }
    return DEFAULT_PLANS
  }, [remotePlans])

  const [selectedPlanSlug, setSelectedPlanSlug] = useState<string>('vip-yearly')
  const selectedPlan = useMemo<DisplayPlan>(() => {
    return plans.find((p: DisplayPlan) => p.slug === selectedPlanSlug) || plans[1] || plans[0]
  }, [plans, selectedPlanSlug])
  const [isProcessing, setIsProcessing] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (order && !isPaid) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(order.order_code)
          if (statusRes.status === 'PAID') {
            setIsPaid(true)
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            if (user) {
              setUser({ ...user, is_premium: true })
            }
          }
        } catch {}
      }, 3000)
    }

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    }
  }, [order, isPaid, user, setUser])

  const handleCreateOrder = async () => {
    try {
      setIsProcessing(true)
      const res = await subscriptionService.createPaymentOrder({
        plan_slug: selectedPlan.slug,
        billing_cycle: selectedPlan.billing_cycle,
        order_type: 'SUBSCRIPTION',
        amount: selectedPlan.price,
      })
      setOrder(res)
    } catch {
      showAlert({
        title: 'Lỗi',
        message: 'Không thể khởi tạo đơn hàng VIP qua VietQR. Vui lòng thử lại.',
        type: 'error',
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const [isCancelling, setIsCancelling] = useState(false)

  const handleCancelSubscription = () => {
    showConfirm({
      title: 'Hủy gia hạn gói VIP',
      message:
        'Bạn có chắc chắn muốn hủy gia hạn tự động gói VIP không? Bạn vẫn sẽ giữ nguyên mọi đặc quyền VIP cho đến khi hết hạn gói hiện tại.',
      confirmText: 'Xác nhận hủy',
      cancelText: 'Giữ lại gói',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setIsCancelling(true)
          await subscriptionService.cancelSubscription('User requested cancel from mobile app')
          showToast({
            type: 'success',
            title: 'Đã hủy thành công',
            message: 'Bạn đã hủy gia hạn tự động gói VIP.',
          })
          if (user) {
            setUser({ ...user, is_premium: false })
          }
        } catch {
          showAlert({
            title: 'Lỗi',
            message: 'Không thể hủy gói lúc này. Vui lòng liên hệ bộ phận hỗ trợ.',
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
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">LingoSphere VIP PRO</Text>
          <Text className="text-xs text-textSecondary font-medium">Mở khóa toàn bộ tính năng cao cấp</Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-5 pb-12" showsVerticalScrollIndicator={false}>
        <View className="bg-surface rounded-3xl p-6 items-center border border-warning/30 shadow-sm relative overflow-hidden">
          <View className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-warningSoft/50" />
          <View className="w-16 h-16 rounded-2xl bg-warning items-center justify-center mb-3.5 shadow-sm">
            <Crown size={32} color="#ffffff" />
          </View>
          <Text className="text-xl font-black text-textPrimary text-center">Bứt phá tiếng Anh cùng VIP PRO</Text>
          <Text className="text-sm text-textSecondary text-center mt-2 leading-relaxed max-w-[280px]">
            Trải nghiệm học tập không giới hạn với sức mạnh AI, 50+ đề thi TOEIC ETS và kho bài tập chuẩn quốc tế.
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
                    Gói hiện tại: {user.subscription_plan || 'VIP PRO'}
                  </Text>
                  <Text className="text-xs text-textSecondary mt-0.5">
                    Hạn dùng:{' '}
                    {user.subscription_expires_at
                      ? new Date(user.subscription_expires_at).toLocaleDateString('vi-VN')
                      : 'Không giới hạn'}
                  </Text>
                </View>
              </View>
              <View className="bg-primarySoft px-3 py-1 rounded-full border border-primary/20">
                <Text className="text-[11px] font-bold text-primary">ĐANG HOẠT ĐỘNG</Text>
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
                <Text className="text-xs font-bold text-error">Hủy gia hạn tự động VIP</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View className="gap-3">
          <Text className="text-base font-bold text-textPrimary">Đặc quyền học tập tối thượng</Text>
          <View className="gap-2.5">
            {PERKS.map((perk, idx) => {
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
          <Text className="text-base font-bold text-textPrimary">Chọn gói đăng ký phù hợp</Text>
          <View className="gap-3">
            {plans.map((plan: DisplayPlan) => {
              const isSelected = selectedPlan.slug === plan.slug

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
                  onPress={() => setSelectedPlanSlug(plan.slug)}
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
        </View>

        <TouchableOpacity
          className={`flex-row items-center justify-center bg-primary py-4 rounded-2xl shadow-md ${isProcessing ? 'opacity-60' : ''}`}
          onPress={handleCreateOrder}
          disabled={isProcessing}
          activeOpacity={0.8}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color={theme.colors.white} />
          ) : (
            <View className="flex-row items-center gap-2">
              <QrCode size={20} color={theme.colors.white} />
              <Text className="text-white text-base font-bold">Nâng cấp qua VietQR ({selectedPlan.priceLabel})</Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      {order ? (
        <AppModal
          visible={Boolean(order)}
          onClose={closeQrModal}
          title="Thanh toán VietQR VIP"
          icon={<QrCode size={18} color={theme.colors.primary} />}
        >
          {isPaid ? (
            <View className="items-center py-6 gap-3">
              <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-1">
                <CheckCircle2 size={40} color={theme.colors.primary} />
              </View>
              <Text className="text-xl font-black text-textPrimary">Chào mừng bạn đến với VIP!</Text>
              <Text className="text-sm text-textSecondary text-center leading-relaxed">
                Gói tài khoản VIP PRO đã được kích hoạt thành công trên toàn bộ hệ thống.
              </Text>
              <TouchableOpacity
                className="mt-4 bg-primary px-6 py-3.5 rounded-2xl shadow-sm w-full items-center"
                onPress={() => {
                  closeQrModal()
                  router.replace('/(tabs)/profile')
                }}
                activeOpacity={0.8}
              >
                <Text className="text-white text-sm font-bold">Bắt đầu trải nghiệm</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center gap-3.5">
              <Text className="text-xs text-textSecondary text-center leading-relaxed">
                Quét mã VietQR bằng ứng dụng ngân hàng bất kỳ để kích hoạt tài khoản tức thì:
              </Text>

              {order.qr_url ? (
                <View className="p-2 bg-white rounded-2xl border border-primary/10 shadow-sm">
                  <Image source={{ uri: order.qr_url }} className="w-[210px] h-[210px] rounded-xl" />
                </View>
              ) : (
                <ActivityIndicator size="large" color={theme.colors.primary} />
              )}

              <View className="w-full bg-surfaceSubtle rounded-2xl p-3.5 gap-2 border border-primary/10">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Ngân hàng:</Text>
                  <Text className="text-xs font-bold text-textPrimary">{order.bank_info?.bank_name}</Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Số tài khoản:</Text>
                  <Text className="text-sm font-black text-textPrimary font-mono">{order.bank_info?.account_number}</Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Chủ tài khoản:</Text>
                  <Text className="text-xs font-bold text-textPrimary">{order.bank_info?.account_name}</Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Số tiền:</Text>
                  <Text className="text-sm font-black text-primary">
                    {order.amount?.toLocaleString('vi-VN')} đ
                  </Text>
                </View>
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Nội dung:</Text>
                  <Text className="text-sm font-black text-streak font-mono">{order.order_code}</Text>
                </View>
              </View>

              <View className="flex-row items-center gap-2 mt-1">
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text className="text-xs text-textSecondary flex-1">
                  Hệ thống tự động kích hoạt ngay sau khi nhận được chuyển khoản...
                </Text>
              </View>
            </View>
          )}
        </AppModal>
      ) : null}
    </SafeAreaView>
  )
}
