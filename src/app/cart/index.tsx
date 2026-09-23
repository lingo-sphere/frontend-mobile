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
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  QrCode,
  CheckCircle2,
  Clock,
  Copy,
  X,
  ShieldCheck,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { cartService } from '@/features/cart/services/cart.service'
import type { Cart, CartItem } from '@/features/cart/types/cart.types'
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Giỏ hàng của bạn</Text>
          <Text style={styles.headerSubtitle}>{items.length} khóa học</Text>
        </View>
        {items.length > 0 ? (
          <TouchableOpacity onPress={handleClearCart} style={styles.clearBtn} activeOpacity={0.7}>
            <Trash2 size={18} color={theme.colors.error} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.centerText}>Đang tải giỏ hàng...</Text>
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyBox}>
          <ShoppingCart size={54} color={theme.colors.textTertiary} />
          <Text style={styles.emptyTitle}>Giỏ hàng đang trống</Text>
          <Text style={styles.emptyDesc}>
            Hãy khám phá các khóa học TOEIC chất lượng cao để bắt đầu hành trình học tập.
          </Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <Text style={styles.exploreBtnText}>Xem danh sách khóa học</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.mainLayout}>
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <View style={styles.cartCard}>
                {item.thumbnail_url ? (
                  <Image source={{ uri: item.thumbnail_url }} style={styles.thumbnail} />
                ) : (
                  <View style={styles.thumbPlaceholder}>
                    <ShoppingCart size={24} color={theme.colors.primary} />
                  </View>
                )}

                <View style={styles.cardInfo}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  {item.instructor_name ? (
                    <Text style={styles.instructorText}>Giảng viên: {item.instructor_name}</Text>
                  ) : null}
                  <Text style={styles.priceText}>
                    {item.price.toLocaleString('vi-VN')} đ
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.removeBtn}
                  onPress={() => handleRemoveItem(item.course_id)}
                  activeOpacity={0.7}
                >
                  <Trash2 size={16} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            )}
          />

          <View style={styles.summaryBar}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tổng thanh toán:</Text>
              <Text style={styles.totalValue}>
                {totalAmount.toLocaleString('vi-VN')} đ
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.checkoutBtn, isProcessing && styles.btnDisabled]}
              onPress={handleCheckout}
              disabled={isProcessing}
              activeOpacity={0.8}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <QrCode size={18} color="#FFF" style={{ marginRight: 8 }} />
                  <Text style={styles.checkoutBtnText}>Thanh toán VietQR</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}

      {order ? (
        <Modal visible transparent animationType="fade" onRequestClose={closeQrModal}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.qrTitleWrap}>
                  <QrCode size={20} color={theme.colors.primary} />
                  <Text style={styles.modalTitle}>Quét mã VietQR 24/7</Text>
                </View>
                <TouchableOpacity onPress={closeQrModal} style={styles.closeBtn} activeOpacity={0.7}>
                  <X size={20} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              {isPaid ? (
                <View style={styles.paidSuccessBox}>
                  <CheckCircle2 size={54} color={theme.colors.success} />
                  <Text style={styles.paidTitle}>Thanh toán thành công!</Text>
                  <Text style={styles.paidSub}>
                    Khóa học đã được kích hoạt tự động vào tài khoản của bạn.
                  </Text>
                  <TouchableOpacity
                    style={styles.exploreBtn}
                    onPress={() => {
                      closeQrModal()
                      router.push('/(tabs)/courses')
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.exploreBtnText}>Vào học ngay</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.qrContent}>
                  <Text style={styles.qrGuideText}>
                    Mở ứng dụng Ngân hàng bất kỳ và quét mã bên dưới để thanh toán tự động:
                  </Text>

                  {order.qr_url ? (
                    <Image source={{ uri: order.qr_url }} style={styles.qrImage} />
                  ) : (
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                  )}

                  <View style={styles.bankInfoBox}>
                    <View style={styles.bankInfoRow}>
                      <Text style={styles.bankLabel}>Ngân hàng:</Text>
                      <Text style={styles.bankVal}>{order.bank_info?.bank_name}</Text>
                    </View>
                    <View style={styles.bankInfoRow}>
                      <Text style={styles.bankLabel}>Số tài khoản:</Text>
                      <Text style={styles.bankValBold}>{order.bank_info?.account_number}</Text>
                    </View>
                    <View style={styles.bankInfoRow}>
                      <Text style={styles.bankLabel}>Chủ tài khoản:</Text>
                      <Text style={styles.bankVal}>{order.bank_info?.account_name}</Text>
                    </View>
                    <View style={styles.bankInfoRow}>
                      <Text style={styles.bankLabel}>Số tiền:</Text>
                      <Text style={styles.bankValPrice}>
                        {order.amount?.toLocaleString('vi-VN')} đ
                      </Text>
                    </View>
                    <View style={styles.bankInfoRow}>
                      <Text style={styles.bankLabel}>Nội dung CK:</Text>
                      <Text style={styles.bankValCode}>{order.order_code}</Text>
                    </View>
                  </View>

                  <View style={styles.pollingNotice}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text style={styles.pollingText}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  clearBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainLayout: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  cartCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  thumbnail: {
    width: 80,
    height: 60,
    borderRadius: 8,
  },
  thumbPlaceholder: {
    width: 80,
    height: 60,
    borderRadius: 8,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  instructorText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  removeBtn: {
    padding: 8,
  },
  summaryBar: {
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  checkoutBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  exploreBtn: {
    marginTop: 20,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exploreBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: theme.colors.card,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  qrTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  qrContent: {
    alignItems: 'center',
    gap: 12,
  },
  qrGuideText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  qrImage: {
    width: 220,
    height: 220,
    borderRadius: 12,
  },
  bankInfoBox: {
    width: '100%',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    padding: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  bankInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bankLabel: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  bankVal: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  bankValBold: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    fontFamily: 'monospace',
  },
  bankValPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  bankValCode: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.streak,
    fontFamily: 'monospace',
  },
  pollingNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  pollingText: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    flex: 1,
  },
  paidSuccessBox: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 10,
  },
  paidTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.success,
  },
  paidSub: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
})
