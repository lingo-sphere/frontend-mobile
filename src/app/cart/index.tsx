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
  ScrollView,
  Clipboard,
  useWindowDimensions,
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
  Copy,
  Check,
  ArrowRight,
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

export default function CartScreen() {
  const { height: screenHeight } = useWindowDimensions()
  const user = useAuthStore((s) => s.user)
  const [cart, setCart] = useState<Cart | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const modalHeight = Math.min(Math.round(screenHeight * (isPaid ? 0.38 : 0.68)), 530)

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

  const proceedToCheckout = async () => {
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

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">Giỏ hàng của bạn</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{items.length} khóa học</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <TouchableOpacity
            onPress={() => router.push('/wishlist')}
            className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
            activeOpacity={0.7}
          >
            <Heart size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
          {items.length > 0 ? (
            <TouchableOpacity
              onPress={handleClearCart}
              className="w-9 h-9 rounded-xl bg-errorSoft items-center justify-center border border-error/20"
              activeOpacity={0.7}
            >
              <Trash2 size={15} color={theme.colors.error} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center p-6">
          <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
          <Text className="text-xs text-textSecondary font-semibold">Đang tải giỏ hàng...</Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <ShoppingCart size={32} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Giỏ hàng đang trống</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            Hãy khám phá các khóa học TOEIC chất lượng cao để bắt đầu hành trình học tập.
          </Text>
          <TouchableOpacity
            className="mt-5 bg-primary px-6 py-3 rounded-2xl shadow-sm"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-xs font-bold">Xem danh sách khóa học</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerClassName="p-4 gap-3 pb-8"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <View className="flex-row items-center bg-surface rounded-2xl p-3 border border-border/80 shadow-sm gap-3">
                {item.thumbnail_url ? (
                  <Image source={{ uri: resolveMediaUrl(item.thumbnail_url) }} className="w-20 h-16 rounded-xl" />
                ) : (
                  <View className="w-20 h-16 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                    <ShoppingCart size={22} color={theme.colors.primary} />
                  </View>
                )}

                <View className="flex-1 gap-1">
                  <Text className="text-xs font-bold text-textPrimary leading-5" numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.instructor_name ? (
                    <Text className="text-[10px] text-textTertiary font-medium">Giảng viên: {item.instructor_name}</Text>
                  ) : null}
                  <Text className="text-xs font-black text-primary">
                    {item.price.toLocaleString('vi-VN')} đ
                  </Text>
                </View>

                <TouchableOpacity
                  className="w-8 h-8 rounded-xl bg-errorSoft items-center justify-center border border-error/20"
                  onPress={() => handleRemoveItem(item.course_id)}
                  activeOpacity={0.7}
                >
                  <Trash2 size={14} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            )}
          />

          <View className="bg-surface border-t border-border/70 px-4 py-3.5 gap-2.5 shadow-lg">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs text-textSecondary font-semibold">Tổng thanh toán:</Text>
              <Text className="text-lg font-black text-primary">
                {totalAmount.toLocaleString('vi-VN')} đ
              </Text>
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm ${
                isProcessing ? 'opacity-50' : ''
              }`}
              onPress={handleCheckout}
              disabled={isProcessing}
              activeOpacity={0.85}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <QrCode size={16} color="#FFF" className="mr-2" />
                  <Text className="text-primaryForeground text-xs font-extrabold">Thanh toán VietQR tự động</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {order ? (
        <Modal visible transparent animationType="fade" onRequestClose={closeQrModal}>
          <View className="flex-1 bg-black/65 justify-center items-center p-4">
            <View
              className="w-[90%] max-w-[360px] bg-surface rounded-2xl border border-border shadow-2xl overflow-hidden flex-col"
              style={{ height: modalHeight }}
            >
              <View className="flex-row justify-between items-center px-3.5 py-2.5 border-b border-borderLight bg-surface">
                <View className="flex-row items-center gap-2">
                  <View className="w-7 h-7 rounded-lg bg-primarySoft items-center justify-center border border-primary/20">
                    <QrCode size={15} color={theme.colors.primary} />
                  </View>
                  <View>
                    <Text className="text-xs font-black text-textPrimary">Thanh toán VietQR 24/7</Text>
                    <Text className="text-[9px] text-textTertiary font-medium">Quét mã kích hoạt tự động</Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={closeQrModal}
                  className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                  activeOpacity={0.7}
                >
                  <X size={13} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                  paddingHorizontal: 12,
                  paddingTop: 8,
                  paddingBottom: 16,
                  gap: 8,
                  flexGrow: isPaid ? 1 : 0,
                  justifyContent: isPaid ? 'center' : 'flex-start',
                }}
                showsVerticalScrollIndicator={false}
              >
                {isPaid ? (
                  <View className="items-center py-5 gap-2">
                    <View className="w-14 h-14 rounded-full bg-successSoft items-center justify-center mb-0.5 border border-success/30">
                      <CheckCircle2 size={36} color={theme.colors.success} />
                    </View>
                    <Text className="text-base font-black text-success">Thanh toán thành công!</Text>
                    <Text className="text-[11px] text-textSecondary text-center leading-4 max-w-[260px]">
                      Toàn bộ khóa học trong giỏ hàng đã được kích hoạt thành công vào tài khoản của bạn.
                    </Text>
                    <TouchableOpacity
                      className="mt-3 bg-primary px-6 py-2.5 rounded-xl shadow-sm flex-row items-center gap-1.5"
                      onPress={() => {
                        closeQrModal()
                        router.push('/(tabs)/courses')
                      }}
                      activeOpacity={0.85}
                    >
                      <Text className="text-primaryForeground text-xs font-bold">Xem khóa học đã mua</Text>
                      <ArrowRight size={13} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View className="items-center gap-2">
                    <View className="w-full items-center bg-surfaceSubtle/60 rounded-xl p-2 border border-borderLight">
                      <Text className="text-[10px] text-textSecondary font-medium text-center mb-1.5">
                        Quét mã QR bằng App Ngân hàng để thanh toán:
                      </Text>
                      <View className="bg-white p-1.5 rounded-xl shadow-sm border border-border/80 items-center justify-center">
                        {order.qr_url ? (
                          <Image
                            source={{ uri: order.qr_url }}
                            style={{ width: 145, height: 175 }}
                            resizeMode="contain"
                          />
                        ) : (
                          <View style={{ width: 145, height: 175 }} className="items-center justify-center">
                            <ActivityIndicator size="small" color={theme.colors.primary} />
                          </View>
                        )}
                      </View>
                    </View>

                    <View className="w-full bg-surfaceSubtle rounded-xl p-2.5 border border-border/70 gap-1.5">
                      <View className="pb-1.5 border-b border-borderLight/80">
                        <Text className="text-[9px] text-textTertiary font-semibold mb-0.5">Thanh toán đơn hàng:</Text>
                        <Text className="text-[11px] font-bold text-textPrimary leading-4" numberOfLines={2}>
                          {cart?.items?.length ? `${cart.items.length} khóa học trong giỏ hàng` : 'Đơn hàng LingoSphere'}
                        </Text>
                      </View>

                      <View className="flex-row justify-between items-center">
                        <Text className="text-[10px] text-textTertiary">Ngân hàng:</Text>
                        <Text className="text-[10px] font-bold text-textPrimary text-right flex-1 ml-2" numberOfLines={1}>
                          {order.bank_info?.bank_name}
                        </Text>
                      </View>

                      <View className="flex-row justify-between items-center">
                        <Text className="text-[10px] text-textTertiary">Số tài khoản:</Text>
                        <TouchableOpacity
                          className="flex-row items-center gap-1 bg-surface px-2 py-0.5 rounded-md border border-borderLight"
                          onPress={() => handleCopyText(order.bank_info?.account_number || '', 'account')}
                          activeOpacity={0.7}
                        >
                          <Text className="text-[11px] font-black text-textPrimary font-mono">
                            {order.bank_info?.account_number}
                          </Text>
                          {copiedField === 'account' ? (
                            <Check size={11} color={theme.colors.success} />
                          ) : (
                            <Copy size={11} color={theme.colors.textSecondary} />
                          )}
                        </TouchableOpacity>
                      </View>

                      <View className="flex-row justify-between items-center">
                        <Text className="text-[10px] text-textTertiary">Chủ tài khoản:</Text>
                        <Text className="text-[10px] font-bold text-textPrimary uppercase text-right flex-1 ml-2" numberOfLines={1}>
                          {order.bank_info?.account_name}
                        </Text>
                      </View>

                      <View className="flex-row justify-between items-center">
                        <Text className="text-[10px] text-textTertiary">Số tiền:</Text>
                        <TouchableOpacity
                          className="flex-row items-center gap-1 bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20"
                          onPress={() => handleCopyText(String(order.amount || 0), 'amount')}
                          activeOpacity={0.7}
                        >
                          <Text className="text-xs font-black text-primary">
                            {order.amount?.toLocaleString('vi-VN')} đ
                          </Text>
                          {copiedField === 'amount' ? (
                            <Check size={11} color={theme.colors.primary} />
                          ) : (
                            <Copy size={11} color={theme.colors.primary} />
                          )}
                        </TouchableOpacity>
                      </View>

                      <View className="flex-row justify-between items-center pt-1 border-t border-borderLight/80">
                        <View>
                          <Text className="text-[10px] text-textTertiary font-semibold">Nội dung CK:</Text>
                          <Text className="text-[8px] text-error font-medium">Bắt buộc chính xác</Text>
                        </View>
                        <TouchableOpacity
                          className="flex-row items-center gap-1 bg-[#fef3c7] px-2 py-1 rounded-md border border-[#fde68a]"
                          onPress={() => handleCopyText(order.order_code || '', 'code')}
                          activeOpacity={0.7}
                        >
                          <Text className="text-[11px] font-black text-[#b45309] font-mono">
                            {order.order_code}
                          </Text>
                          {copiedField === 'code' ? (
                            <Check size={11} color="#b45309" />
                          ) : (
                            <Copy size={11} color="#b45309" />
                          )}
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View className="w-full flex-row items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-surfaceSubtle/40 border border-borderLight/60">
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                      <Text className="text-[10px] text-textSecondary font-medium text-center">
                        Tự động kích hoạt ngay sau khi chuyển khoản
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}

      <CoursePlacementPromptModal
        open={showPlacementPromptModal}
        onClose={() => setShowPlacementPromptModal(false)}
        onProceedPurchase={() => {
          setShowPlacementPromptModal(false)
          proceedToCheckout()
        }}
        courseTitle={items[0]?.title}
        courseCategory={items[0]?.category}
      />
    </SafeAreaView>
  )
}

