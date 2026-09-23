// Màn hình Giỏ hàng khóa học và thanh toán chuyển khoản ngân hàng qua mã VietQR tự động
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Modal,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  QrCode,
  CheckCircle2,
  X,
  Heart,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { cartService } from '@/features/cart/services/cart.service'
import type { Cart } from '@/features/cart/types/cart.types'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'

export default function CartScreen() {
  const [cart, setCart] = useState<Cart | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchCart = async () => {
    try {
      setIsLoading(true)
      const data = await cartService.getCart()
      setCart(data)
    } catch {
      Alert.alert('Lỗi', 'Không thể tải thông tin giỏ hàng')
    } finally {
      setIsLoading(false)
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
    } catch {
      Alert.alert('Lỗi', 'Không thể xóa khóa học khỏi giỏ hàng')
    }
  }

  const handleClearCart = async () => {
    Alert.alert('Xóa giỏ hàng', 'Bạn có chắc chắn muốn xóa toàn bộ giỏ hàng?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          try {
            const updated = await cartService.clearCart()
            setCart(updated)
          } catch {
            Alert.alert('Lỗi', 'Không thể xóa giỏ hàng')
          }
        },
      },
    ])
  }

  const handleCheckout = async () => {
    if (!cart || cart.items.length === 0) return

    try {
      setIsProcessing(true)
      const courseIds = cart.items.map((i) => i.course_id)
      const newOrder = await subscriptionService.createPaymentOrder({
        order_type: 'COURSE',
        course_ids: courseIds,
        amount: cart.total_amount,
        billing_cycle: 'ONCE',
      })
      setOrder(newOrder)
    } catch {
      Alert.alert('Lỗi thanh toán', 'Không thể khởi tạo đơn hàng VietQR. Vui lòng thử lại.')
    } finally {
      setIsProcessing(false)
    }
  }

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
  }

  const items = cart?.items || []
  const totalAmount = cart?.total_amount || 0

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
          <Text className="text-lg font-bold text-[#0f172a]">Giỏ hàng của bạn</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{items.length} khóa học</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <TouchableOpacity
            onPress={() => router.push('/wishlist')}
            className="w-10 h-10 rounded-full items-center justify-center"
            activeOpacity={0.7}
          >
            <Heart size={20} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          {items.length > 0 ? (
            <TouchableOpacity onPress={handleClearCart} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
              <Trash2 size={18} color={theme.colors.error} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải giỏ hàng...</Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <ShoppingCart size={54} color={theme.colors.textTertiary} />
          <Text className="text-lg font-bold text-[#0f172a] mt-4">Giỏ hàng đang trống</Text>
          <Text className="text-sm text-[#64748b] text-center mt-2 leading-5">
            Hãy khám phá các khóa học TOEIC chất lượng cao để bắt đầu hành trình học tập.
          </Text>
          <TouchableOpacity
            className="mt-5 bg-[#059669] px-5 py-3 rounded-xl"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <Text className="text-white text-sm font-bold">Xem danh sách khóa học</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerClassName="p-4 gap-3"
            renderItem={({ item }) => (
              <View className="flex-row items-center bg-white rounded-2xl p-3 border border-[#e2e8f0] gap-3">
                {item.thumbnail_url ? (
                  <Image source={{ uri: item.thumbnail_url }} className="w-20 h-[60px] rounded-lg" />
                ) : (
                  <View className="w-20 h-[60px] rounded-lg bg-[#ecfdf5] items-center justify-center">
                    <ShoppingCart size={24} color={theme.colors.primary} />
                  </View>
                )}

                <View className="flex-1 gap-1">
                  <Text className="text-sm font-bold text-[#0f172a]" numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.instructor_name ? (
                    <Text className="text-xs text-[#94a3b8]">Giảng viên: {item.instructor_name}</Text>
                  ) : null}
                  <Text className="text-sm font-extrabold text-[#059669]">
                    {item.price.toLocaleString('vi-VN')} đ
                  </Text>
                </View>

                <TouchableOpacity
                  className="p-2"
                  onPress={() => handleRemoveItem(item.course_id)}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            )}
          />

          <View className="bg-white border-t border-[#e2e8f0] px-5 py-4 gap-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-sm text-[#64748b] font-semibold">Tổng thanh toán:</Text>
              <Text className="text-xl font-extrabold text-[#059669]">
                {totalAmount.toLocaleString('vi-VN')} đ
              </Text>
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center bg-[#059669] py-3.5 rounded-xl ${isProcessing ? 'opacity-60' : ''}`}
              onPress={handleCheckout}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <QrCode size={18} color="#FFF" className="mr-2" />
                  <Text className="text-white text-base font-bold">Thanh toán VietQR</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {order ? (
        <Modal visible transparent animationType="fade" onRequestClose={closeQrModal}>
          <View className="flex-1 bg-black/60 justify-center items-center p-5">
            <View className="w-full max-w-[420px] bg-white rounded-3xl p-5 border border-[#e2e8f0]">
              <View className="flex-row justify-between items-center mb-3">
                <View className="flex-row items-center gap-2">
                  <QrCode size={20} color={theme.colors.primary} />
                  <Text className="text-base font-bold text-[#0f172a]">Quét mã VietQR 24/7</Text>
                </View>
                <TouchableOpacity onPress={closeQrModal} className="p-1" activeOpacity={0.7}>
                  <X size={20} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              {isPaid ? (
                <View className="items-center py-5 gap-2.5">
                  <CheckCircle2 size={54} color={theme.colors.success} />
                  <Text className="text-lg font-extrabold text-[#16a34a]">Thanh toán thành công!</Text>
                  <Text className="text-[13px] text-[#64748b] text-center">
                    Khóa học đã được kích hoạt tự động vào tài khoản của bạn.
                  </Text>
                  <TouchableOpacity
                    className="mt-5 bg-[#059669] px-5 py-3 rounded-xl"
                    onPress={() => {
                      closeQrModal()
                      router.push('/(tabs)/courses')
                    }}
                    activeOpacity={0.8}
                  >
                    <Text className="text-white text-sm font-bold">Vào học ngay</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="items-center gap-3">
                  <Text className="text-xs text-[#64748b] text-center">
                    Mở ứng dụng Ngân hàng bất kỳ và quét mã bên dưới để thanh toán tự động:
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
                      <Text className="text-xs text-[#94a3b8]">Nội dung CK:</Text>
                      <Text className="text-[13px] font-extrabold text-[#ea580c] font-mono">{order.order_code}</Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-2 mt-1.5">
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text className="text-[11px] text-[#94a3b8] flex-1">
                      Hệ thống tự động kích hoạt sau khi nhận được chuyển khoản...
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
