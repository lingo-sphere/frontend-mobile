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
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Crown,
  Sparkles,
  Check,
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

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
  }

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
          <Text style={styles.headerTitle}>LingoSphere VIP PRO</Text>
          <Text style={styles.headerSubtitle}>Mở khóa toàn bộ tính năng cao cấp</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.bannerHero}>
          <View style={styles.crownCircle}>
            <Crown size={32} color="#ffffff" />
          </View>
          <Text style={styles.bannerTitle}>Học tiếng Anh bứt phá cùng VIP</Text>
          <Text style={styles.bannerDesc}>
            Trải nghiệm học tập cá nhân hóa với sức mạnh của trí tuệ nhân tạo và lộ trình chuyên sâu.
          </Text>
        </View>

        <View style={styles.perksSection}>
          <Text style={styles.sectionHeaderTitle}>Quyền lợi đặc quyền của gói VIP</Text>
          <View style={styles.perksList}>
            {PERKS.map((perk, idx) => {
              const IconComp = perk.icon
              return (
                <View key={idx} style={styles.perkCard}>
                  <View style={styles.perkIconWrap}>
                    <IconComp size={20} color={theme.colors.primary} />
                  </View>
                  <View style={styles.perkTextWrap}>
                    <Text style={styles.perkTitle}>{perk.title}</Text>
                    <Text style={styles.perkDesc}>{perk.desc}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View style={styles.plansSection}>
          <Text style={styles.sectionHeaderTitle}>Chọn gói đăng ký phù hợp</Text>
          <View style={styles.plansList}>
            {PLANS.map((plan) => {
              const isSelected = selectedPlan.slug === plan.slug

              return (
                <TouchableOpacity
                  key={plan.slug}
                  style={[
                    styles.planCard,
                    isSelected && styles.planCardSelected,
                    plan.isPopular && styles.planCardPopular,
                  ]}
                  onPress={() => setSelectedPlan(plan)}
                  activeOpacity={0.8}
                >
                  {plan.badge ? (
                    <View style={styles.planBadge}>
                      <Text style={styles.planBadgeText}>{plan.badge}</Text>
                    </View>
                  ) : null}

                  <View style={styles.planHeader}>
                    <Text style={styles.planTitle}>{plan.title}</Text>
                    <View style={styles.planRadio}>
                      {isSelected ? <View style={styles.planRadioInner} /> : null}
                    </View>
                  </View>

                  <View style={styles.planPriceRow}>
                    <Text style={styles.planPriceText}>{plan.priceLabel}</Text>
                    <Text style={styles.planPeriodText}> {plan.period}</Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.upgradeBtn, isProcessing && styles.btnDisabled]}
          onPress={handleCreateOrder}
          disabled={isProcessing}
          activeOpacity={0.8}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <QrCode size={18} color="#FFF" style={{ marginRight: 8 }} />
              <Text style={styles.upgradeBtnText}>Nâng cấp qua VietQR ({selectedPlan.priceLabel})</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {order ? (
        <Modal visible transparent animationType="fade" onRequestClose={closeQrModal}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <View style={styles.qrTitleWrap}>
                  <QrCode size={20} color={theme.colors.primary} />
                  <Text style={styles.modalTitle}>Thanh toán VietQR VIP</Text>
                </View>
                <TouchableOpacity onPress={closeQrModal} style={styles.closeBtn} activeOpacity={0.7}>
                  <X size={20} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              {isPaid ? (
                <View style={styles.paidSuccessBox}>
                  <CheckCircle2 size={54} color={theme.colors.success} />
                  <Text style={styles.paidTitle}>Chào mừng bạn đến với VIP!</Text>
                  <Text style={styles.paidSub}>
                    Gói tài khoản VIP PRO đã được kích hoạt thành công trên ứng dụng.
                  </Text>
                  <TouchableOpacity
                    style={styles.exploreBtn}
                    onPress={() => {
                      closeQrModal()
                      router.replace('/(tabs)/profile')
                    }}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.exploreBtnText}>Bắt đầu trải nghiệm</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.qrContent}>
                  <Text style={styles.qrGuideText}>
                    Quét mã VietQR bằng ứng dụng ngân hàng để kích hoạt tài khoản tự động:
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
                      <Text style={styles.bankLabel}>Nội dung:</Text>
                      <Text style={styles.bankValCode}>{order.order_code}</Text>
                    </View>
                  </View>

                  <View style={styles.pollingNotice}>
                    <ActivityIndicator size="small" color={theme.colors.primary} />
                    <Text style={styles.pollingText}>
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
  scrollContent: {
    padding: 16,
    gap: 20,
    paddingBottom: 40,
  },
  bannerHero: {
    backgroundColor: theme.colors.card,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fef08a',
  },
  crownCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#eab308',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  bannerDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  perksSection: {
    gap: 12,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  perksList: {
    gap: 10,
  },
  perkCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  perkIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  perkTextWrap: {
    flex: 1,
  },
  perkTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  perkDesc: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  plansSection: {
    gap: 12,
  },
  plansList: {
    gap: 10,
  },
  planCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 2,
    borderColor: theme.colors.border,
    position: 'relative',
  },
  planCardSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  planCardPopular: {
    borderColor: '#eab308',
  },
  planBadge: {
    position: 'absolute',
    top: -10,
    right: 14,
    backgroundColor: '#eab308',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFF',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  planRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  planPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 8,
  },
  planPriceText: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  planPeriodText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
  },
  upgradeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: 14,
  },
  upgradeBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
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
  exploreBtn: {
    marginTop: 10,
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
})
