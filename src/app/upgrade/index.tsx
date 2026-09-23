// Màn hình Nâng cấp tài khoản VIP Premium và thanh toán tự động qua mã VietQR
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Crown,
  Sparkles,
  QrCode,
  CheckCircle2,
  X,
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

const PLANS = [
  {
    slug: 'vip-monthly',
    billing_cycle: 'MONTHLY',
    title: 'Gói 1 Tháng',
    price: 199000,
    priceLabel: '199.000 đ',
    period: '/ tháng',
    badge: null,
  },
  {
    slug: 'vip-yearly',
    billing_cycle: 'YEARLY',
    title: 'Gói 1 Năm',
    price: 1490000,
    priceLabel: '1.490.000 đ',
    period: '/ năm',
    badge: 'TIẾT KIỆM 38%',
    isPopular: true,
  },
  {
    slug: 'vip-lifetime',
    billing_cycle: 'LIFETIME',
    title: 'Gói Trọn Đời',
    price: 2990000,
    priceLabel: '2.990.000 đ',
    period: 'trọn đời',
    badge: 'ƯU ĐÃI LỚN',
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

  const [selectedPlan, setSelectedPlan] = useState(PLANS[1])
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
      Alert.alert('Lỗi', 'Không thể khởi tạo đơn hàng VIP qua VietQR. Vui lòng thử lại.')
    } finally {
      setIsProcessing(false)
    }
  }

  const [isCancelling, setIsCancelling] = useState(false)

  const handleCancelSubscription = () => {
    Alert.alert(
      'Hủy gia hạn gói VIP',
      'Bạn có chắc chắn muốn hủy gia hạn tự động gói VIP không? Bạn vẫn sẽ giữ nguyên mọi đặc quyền VIP cho đến khi hết hạn gói hiện tại.',
      [
        { text: 'Giữ lại gói', style: 'cancel' },
        {
          text: 'Xác nhận hủy',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsCancelling(true)
              await subscriptionService.cancelSubscription('User requested cancel from mobile app')
              Alert.alert('Đã hủy thành công', 'Bạn đã hủy gia hạn tự động gói VIP.')
              if (user) {
                setUser({ ...user, is_premium: false })
              }
            } catch {
              Alert.alert('Lỗi', 'Không thể hủy gói lúc này. Vui lòng liên hệ bộ phận hỗ trợ.')
            } finally {
              setIsCancelling(false)
            }
          },
        },
      ],
    )
  }

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">LingoSphere VIP PRO</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Mở khóa toàn bộ tính năng cao cấp</Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-5 pb-10">
        <View className="bg-white rounded-2xl p-5 items-center border border-[#fef08a]">
          <View className="w-[60px] h-[60px] rounded-full bg-[#eab308] items-center justify-center mb-3">
            <Crown size={32} color="#ffffff" />
          </View>
          <Text className="text-lg font-extrabold text-[#0f172a] text-center">Học tiếng Anh bứt phá cùng VIP</Text>
          <Text className="text-[13px] text-[#64748b] text-center mt-1.5 leading-[18px]">
            Trải nghiệm học tập cá nhân hóa với sức mạnh của trí tuệ nhân tạo và lộ trình chuyên sâu.
          </Text>
        </View>

        {user?.is_premium && (
          <View className="bg-white rounded-2xl p-4 border border-[#eab308]">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                <View className="w-8 h-8 rounded-full bg-[#fef08a] items-center justify-center">
                  <Crown size={18} color="#ca8a04" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#0f172a]">
                    Gói hiện tại: {user.subscription_plan || 'VIP PRO'}
                  </Text>
                  <Text className="text-xs text-[#64748b]">
                    Hạn dùng:{' '}
                    {user.subscription_expires_at
                      ? new Date(user.subscription_expires_at).toLocaleDateString('vi-VN')
                      : 'Không giới hạn'}
                  </Text>
                </View>
              </View>
              <View className="bg-[#ecfdf5] px-2.5 py-1 rounded-full border border-[#a7f3d0]">
                <Text className="text-[11px] font-bold text-[#059669]">ĐANG HOẠT ĐỘNG</Text>
              </View>
            </View>

            <TouchableOpacity
              className="py-2.5 rounded-xl border border-[#ef4444] items-center bg-[#fef2f2]"
              onPress={handleCancelSubscription}
              disabled={isCancelling}
              activeOpacity={0.8}
            >
              {isCancelling ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <Text className="text-xs font-bold text-[#ef4444]">Hủy gia hạn tự động VIP</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View className="gap-3">
          <Text className="text-[15px] font-bold text-[#0f172a]">Quyền lợi đặc quyền của gói VIP</Text>
          <View className="gap-2.5">
            {PERKS.map((perk, idx) => {
              const IconComp = perk.icon
              return (
                <View key={idx} className="flex-row items-center bg-white rounded-xl p-3 border border-[#e2e8f0] gap-3">
                  <View className="w-[38px] h-[38px] rounded-full bg-[#ecfdf5] items-center justify-center">
                    <IconComp size={20} color={theme.colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-[#0f172a]">{perk.title}</Text>
                    <Text className="text-xs text-[#94a3b8] mt-0.5">{perk.desc}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className="gap-3">
          <Text className="text-[15px] font-bold text-[#0f172a]">Chọn gói đăng ký phù hợp</Text>
          <View className="gap-2.5">
            {PLANS.map((plan) => {
              const isSelected = selectedPlan.slug === plan.slug

              return (
                <TouchableOpacity
                  key={plan.slug}
                  className={`bg-white rounded-2xl p-4 border-2 relative ${
                    isSelected
                      ? 'border-[#059669] bg-[#ecfdf5]'
                      : plan.isPopular
                        ? 'border-[#eab308]'
                        : 'border-[#e2e8f0]'
                  }`}
                  onPress={() => setSelectedPlan(plan)}
                  activeOpacity={0.8}
                >
                  {plan.badge ? (
                    <View className="absolute -top-2.5 right-3.5 bg-[#eab308] px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-white">{plan.badge}</Text>
                    </View>
                  ) : null}

                  <View className="flex-row justify-between items-center">
                    <Text className="text-[15px] font-bold text-[#0f172a]">{plan.title}</Text>
                    <View className="w-5 h-5 rounded-full border-2 border-[#e2e8f0] items-center justify-center">
                      {isSelected ? <View className="w-2.5 h-2.5 rounded-full bg-[#059669]" /> : null}
                    </View>
                  </View>

                  <View className="flex-row items-baseline mt-2">
                    <Text className="text-xl font-extrabold text-[#059669]">{plan.priceLabel}</Text>
                    <Text className="text-[13px] text-[#94a3b8]"> {plan.period}</Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        <TouchableOpacity
          className={`flex-row items-center justify-center bg-[#059669] py-3.5 rounded-2xl ${isProcessing ? 'opacity-60' : ''}`}
          onPress={handleCreateOrder}
          disabled={isProcessing}
          activeOpacity={0.8}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <QrCode size={18} color="#FFF" className="mr-2" />
              <Text className="text-white text-[15px] font-bold">Nâng cấp qua VietQR ({selectedPlan.priceLabel})</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {order ? (
        <Modal visible transparent animationType="fade" onRequestClose={closeQrModal}>
          <View className="flex-1 bg-black/60 justify-center items-center p-5">
            <View className="w-full max-w-[420px] bg-white rounded-3xl p-5 border border-[#e2e8f0]">
              <View className="flex-row justify-between items-center mb-3">
                <View className="flex-row items-center gap-2">
                  <QrCode size={20} color={theme.colors.primary} />
                  <Text className="text-base font-bold text-[#0f172a]">Thanh toán VietQR VIP</Text>
                </View>
                <TouchableOpacity onPress={closeQrModal} className="p-1" activeOpacity={0.7}>
                  <X size={20} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              {isPaid ? (
                <View className="items-center py-5 gap-2.5">
                  <CheckCircle2 size={54} color={theme.colors.success} />
                  <Text className="text-lg font-extrabold text-[#16a34a]">Chào mừng bạn đến với VIP!</Text>
                  <Text className="text-[13px] text-[#64748b] text-center">
                    Gói tài khoản VIP PRO đã được kích hoạt thành công trên ứng dụng.
                  </Text>
                  <TouchableOpacity
                    className="mt-2.5 bg-[#059669] px-5 py-3 rounded-xl"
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
                <View className="items-center gap-3">
                  <Text className="text-xs text-[#64748b] text-center">
                    Quét mã VietQR bằng ứng dụng ngân hàng để kích hoạt tài khoản tự động:
                  </Text>

                  {order.qr_url ? (
                    <Image source={{ uri: order.qr_url }} className="w-[220px] h-[220px] rounded-xl" />
                  ) : (
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                  )}

                  <View className="w-full bg-[#f8fafc] rounded-xl p-3 gap-1.5 border border-[#f1f5f9]">
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#94a3b8]">Ngân hàng:</Text>
                      <Text className="text-xs font-semibold text-[#0f172a]">{order.bank_info?.bank_name}</Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#94a3b8]">Số tài khoản:</Text>
                      <Text className="text-[13px] font-extrabold text-[#0f172a] font-mono">{order.bank_info?.account_number}</Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#94a3b8]">Chủ tài khoản:</Text>
                      <Text className="text-xs font-semibold text-[#0f172a]">{order.bank_info?.account_name}</Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#94a3b8]">Số tiền:</Text>
                      <Text className="text-[13px] font-extrabold text-[#059669]">
                        {order.amount?.toLocaleString('vi-VN')} đ
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#94a3b8]">Nội dung:</Text>
                      <Text className="text-[13px] font-extrabold text-[#ea580c] font-mono">{order.order_code}</Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2 mt-1.5">
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text className="text-[11px] text-[#94a3b8] flex-1">
                      Hệ thống tự động kích hoạt ngay sau khi nhận được tiền...
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </Modal>
      ) : null}
    </SafeAreaView>
  )
}
