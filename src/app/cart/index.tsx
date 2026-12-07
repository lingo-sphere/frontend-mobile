// Màn hình Giỏ hàng phong cách Checkout hiện đại cho phép chọn khóa học và thanh toán VietQR tự động
import { courseKeys } from '@/features/courses/keys/course.keys'
import { courseService } from '@/features/courses/services/course.service'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import {
  checkPaymentOrderOnce,
  isFreeCourseCheckout,
  mergePaymentOrderStatus,
} from '@/features/upgrade/lib/payment.order'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  Heart,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Trash2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { cartService } from '@/features/cart/services/cart.service'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { getCartItemEffectivePrice } from '@/features/cart/lib/cart.display'
import type { Cart, CartItem } from '@/features/cart/types/cart.types'
import {
  CartCourseCard,
  CartSkeletonList,
} from '@/features/cart/components/cart.course.card'
import { CartOrderSummary } from '@/features/cart/components/cart.order.summary'
import { CartRecommendedSection } from '@/features/cart/components/cart.recommended.section'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { VietQrPaymentContent } from '@/features/upgrade/components/vietqr.payment.content'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

export default function CartScreen() {
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const {
    data: cart = null,
    isLoading,
    isError: isCartError,
    refetch: refetchCartQuery,
  } = useCartQuery(isAuthenticated)
  const { isInWishlist, toggleWishlist } = useWishlist(isAuthenticated)

  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [isOrderExpired, setIsOrderExpired] = useState(false)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasInitializedSelectionRef = useRef(false)
  const purchasedCourseIdsRef = useRef<string[]>([])

  const syncSelectionWithCart = useCallback((nextCart: Cart | null | undefined) => {
    if (!nextCart) return
    const validIds = (nextCart.items || []).map((item) => item.course_id)
    if (!hasInitializedSelectionRef.current) {
      hasInitializedSelectionRef.current = true
      setSelectedCourseIds(validIds)
      return
    }
    const validSet = new Set(validIds)
    setSelectedCourseIds((prev) => prev.filter((id) => validSet.has(id)))
  }, [])

  useEffect(() => {
    syncSelectionWithCart(cart)
  }, [cart, syncSelectionWithCart])

  useEffect(() => {
    if (isCartError) {
      showToast({ type: 'error', message: t('errors.networkError') })
    }
  }, [isCartError, t])

  const fetchCart = useCallback(async (_showSpinner = true) => {
    try {
      const res = await refetchCartQuery()
      if (res.data) syncSelectionWithCart(res.data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    }
  }, [refetchCartQuery, syncSelectionWithCart, t])

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      const res = await refetchCartQuery()
      if (res.data) syncSelectionWithCart(res.data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    } finally {
      setRefreshing(false)
    }
  }

  const finalizePaidCourses = useCallback(async () => {
    setIsPaid(true)
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    const boughtIds = purchasedCourseIdsRef.current
    if (boughtIds.length > 0) {
      await Promise.all(
        boughtIds.map((courseId) => cartService.removeFromCart(courseId).catch(() => null)),
      )
    }
    await queryClient.invalidateQueries({ queryKey: cartKeys.all })
    // Mua xong phải làm mới danh sách khóa học đã ghi danh (staleTime 2 phút) như Web.
    void queryClient.invalidateQueries({ queryKey: courseKeys.all })
    refreshAfterActivity(queryClient)
    void fetchCart()
  }, [fetchCart, queryClient])

  useEffect(() => {
    if (order && !isPaid && !isOrderExpired) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(order.order_code)
          if (statusRes.status === 'PAID') {
            await finalizePaidCourses()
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
  }, [order, isPaid, isOrderExpired, finalizePaidCourses])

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
        onPaid: finalizePaidCourses,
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

  const items = useMemo(() => cart?.items || [], [cart])
  const selectedIdSet = useMemo(() => new Set(selectedCourseIds), [selectedCourseIds])

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIdSet.has(item.course_id)),
    [items, selectedIdSet],
  )

  const isAllSelected = items.length > 0 && selectedItems.length === items.length

  const originalTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + (item.price || getCartItemEffectivePrice(item)), 0),
    [selectedItems],
  )

  const selectedSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + getCartItemEffectivePrice(item), 0),
    [selectedItems],
  )

  const totalSavings = Math.max(0, originalTotal - selectedSubtotal)

  const handleToggleSelectItem = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    )
  }

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedCourseIds([])
    } else {
      setSelectedCourseIds(items.map((item) => item.course_id))
    }
  }

  const handleRemoveItem = async (courseId: string) => {
    try {
      const updated = await cartService.removeFromCart(courseId)
      queryClient.setQueryData(cartKeys.mine(), updated)
      setSelectedCourseIds((prev) => prev.filter((id) => id !== courseId))
      await queryClient.invalidateQueries({ queryKey: cartKeys.all })
    } catch {
      showToast({ type: 'error', message: t('cart.removeItemError') })
    }
  }

  const handleToggleWishlistItem = async (courseId: string) => {
    const currentlyFavorite = isInWishlist(courseId)
    try {
      await toggleWishlist(courseId)
      showToast({
        type: 'success',
        message: currentlyFavorite ? t('cart.wishlistRemoved') : t('cart.wishlistAdded'),
      })
    } catch {
      showToast({ type: 'error', message: t('cart.wishlistError') })
    }
  }

  const handleClearCart = () => {
    showConfirm({
      title: t('cart.clearCartTitle'),
      message: t('cart.clearCartMessage'),
      confirmText: t('cart.clearCartConfirm'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const updated = await cartService.clearCart()
          queryClient.setQueryData(cartKeys.mine(), updated)
          setSelectedCourseIds([])
          await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        } catch {
          showToast({ type: 'error', message: t('cart.clearCartError') })
        }
      },
    })
  }

  const proceedToCheckout = async () => {
    if (selectedItems.length === 0) {
      showToast({ type: 'info', message: t('cart.selectCoursePrompt') })
      return
    }

    try {
      setIsProcessing(true)
      setIsOrderExpired(false)
      const courseIds = selectedItems.map((i) => i.course_id)
      purchasedCourseIdsRef.current = courseIds

      if (isFreeCourseCheckout(selectedSubtotal)) {
        // Khóa học 0đ: ghi danh trực tiếp như Web vì Backend từ chối tạo đơn VietQR với tổng <= 0.
        await Promise.all(courseIds.map((courseId) => courseService.enrollCourse(courseId)))
        await Promise.all(courseIds.map((courseId) => cartService.removeFromCart(courseId).catch(() => null)))
        await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        void queryClient.invalidateQueries({ queryKey: courseKeys.all })
        refreshAfterActivity(queryClient)
        await fetchCart(false)
        showToast({
          type: 'success',
          title: t('cart.paymentSuccessTitle'),
          message: t('cart.freeEnrollSuccess', { defaultValue: 'Đã ghi danh khóa học miễn phí thành công!' }),
        })
        router.push('/(tabs)/courses')
        return
      }

      const newOrder = await subscriptionService.createPaymentOrder({
        plan_slug: 'course',
        order_type: 'COURSE',
        course_ids: courseIds,
        amount: selectedSubtotal,
        billing_cycle: 'ONCE',
      })
      setOrder(newOrder)
    } catch {
      showToast({
        type: 'error',
        title: t('common.error'),
        message: t('errors.serverErrorDesc'),
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleCheckout = () => {
    if (selectedItems.length === 0) {
      showToast({ type: 'info', message: t('cart.selectCoursePrompt') })
      return
    }

    const hasPlacementScore = Boolean(
      (user?.placement_test_score && Number(user.placement_test_score) > 0) ||
        (user?.current_estimated_score && Number(user.current_estimated_score) > 0) ||
        (user?.target_toeic_score && Number(user.target_toeic_score) > 0) ||
        user?.placement_tested_at,
    )

    if (!hasPlacementScore) {
      setShowPlacementPromptModal(true)
      return
    }

    void proceedToCheckout()
  }

  const closeQrModal = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
    setOrder(null)
    setIsPaid(false)
    setIsOrderExpired(false)
  }

  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const locale = isVi ? 'vi-VN' : 'en-US'
  const currencyLabel = t('common.currency')

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: '#2B35CE',
          borderBottomLeftRadius: 28,
          borderBottomRightRadius: 28,
          shadowColor: '#1E2594',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.22,
          shadowRadius: 16,
          elevation: 6,
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 15, gap: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              onPress={() => router.back()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={22} color="#FFFFFF" />
            </AnimatedPressable>

            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <Text
                accessibilityRole="header"
                style={{
                  fontSize: 18,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  letterSpacing: -0.3,
                }}
              >
                {t('cart.title')}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {t('cart.coursesCount', { count: items.length })}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={t('wishlist.title')}
                onPress={() => router.push('/wishlist')}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 13,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.22)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Heart size={17} color="#FDA4AF" fill="#FDA4AF" />
              </AnimatedPressable>

              {items.length > 0 ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('cart.clearCartTitle')}
                  onPress={handleClearCart}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 13,
                    backgroundColor: 'rgba(244, 63, 94, 0.24)',
                    borderWidth: 1,
                    borderColor: 'rgba(254, 205, 211, 0.35)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trash2 size={16} color="#FFFFFF" />
                </AnimatedPressable>
              ) : null}
            </View>
          </View>

          {items.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.2)',
              }}
            >
              <ShieldCheck size={16} color="#6EE7B7" />
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: '#FFFFFF',
                }}
              >
                {t('cart.securePayment')} · {t('cart.lifetimeAccess')}
              </Text>
            </View>
          ) : null}
        </View>
      </SafeAreaView>

      {isLoading ? (
        <CartSkeletonList />
      ) : items.length === 0 ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 28,
            gap: 12,
          }}
        >
          <View
            style={{
              width: 96,
              height: 96,
              borderRadius: 32,
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(129, 140, 248, 0.3)' : '#C7D2FE',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 4,
            }}
          >
            <ShoppingCart size={40} color={colors.primary} />
          </View>
          <Text
            style={{
              fontSize: 19,
              fontWeight: '800',
              color: colors.textPrimary,
              textAlign: 'center',
            }}
          >
            {t('cart.emptyTitle')}
          </Text>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 20,
              color: colors.textSecondary,
              textAlign: 'center',
              maxWidth: 280,
            }}
          >
            {t('cart.emptyDesc')}
          </Text>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('cart.exploreCourses')}
            onPress={() => router.push('/(tabs)/courses')}
            style={{
              marginTop: 8,
              minHeight: 48,
              paddingHorizontal: 24,
              borderRadius: 16,
              backgroundColor: colors.primary,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.28,
              shadowRadius: 10,
              elevation: 4,
            }}
          >
            <Sparkles size={16} color="#FFFFFF" />
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
              {t('cart.exploreCourses')}
            </Text>
          </AnimatedPressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            style={{ flex: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 14,
              paddingBottom: 20,
              gap: 12,
            }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void onRefresh()}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
            ListHeaderComponent={
              <AnimatedPressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isAllSelected }}
                accessibilityLabel={t('cart.selectAll')}
                onPress={handleToggleSelectAll}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 16,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 7,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderWidth: 1.8,
                      borderColor: isAllSelected ? colors.primary : colors.border,
                      backgroundColor: isAllSelected
                        ? colors.primary
                        : colors.surfaceSubtle,
                    }}
                  >
                    {isAllSelected ? (
                      <Check size={13} color="#FFFFFF" strokeWidth={3} />
                    ) : null}
                  </View>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '800',
                      color: colors.textPrimary,
                    }}
                  >
                    {t('cart.selectAll')}
                  </Text>
                </View>

                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.2)'
                      : '#EEF2FF',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: colors.primary,
                    }}
                  >
                    {t('cart.selectedCount', {
                      selected: selectedItems.length,
                      total: items.length,
                    })}
                  </Text>
                </View>
              </AnimatedPressable>
            }
            renderItem={({ item }) => (
              <CartCourseCard
                item={item}
                isSelected={selectedIdSet.has(item.course_id)}
                isFavorite={isInWishlist(item.course_id)}
                effectivePrice={getCartItemEffectivePrice(item)}
                locale={locale}
                currencyLabel={currencyLabel}
                lifetimeLabel={t('cart.lifetimeBadge')}
                removeLabel={t('cart.removeItemSuccess')}
                wishlistLabel={t('wishlist.title')}
                onToggle={() => handleToggleSelectItem(item.course_id)}
                onOpenCourse={() => router.push(`/course/${item.course_id}`)}
                onToggleWishlist={() => void handleToggleWishlistItem(item.course_id)}
                onRemove={() => void handleRemoveItem(item.course_id)}
              />
            )}
            ListFooterComponent={
              <View style={{ gap: 14 }}>
                <CartOrderSummary
                  selectedCount={selectedItems.length}
                  originalTotal={originalTotal}
                  selectedSubtotal={selectedSubtotal}
                  locale={locale}
                  labels={{
                    orderSummary: t('cart.orderSummary'),
                    subtotal: t('cart.subtotal'),
                    totalPayment: t('cart.totalPayment'),
                    currency: currencyLabel,
                    coursesCount: t('cart.coursesCount', { count: selectedItems.length }),
                    originalPrice: t('cart.originalPrice'),
                    totalSavings: t('cart.totalSavingsLabel'),
                  }}
                />
                <CartRecommendedSection
                  currentCartCourseIds={items.map((item) => item.course_id)}
                />
              </View>
            }
          />

          <View
            style={{
              backgroundColor: colors.surface,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              paddingHorizontal: 16,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 14),
              gap: 10,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: -5 },
              shadowOpacity: isDark ? 0.3 : 0.08,
              shadowRadius: 14,
              elevation: 8,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <View style={{ gap: 2 }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: colors.textSecondary,
                  }}
                >
                  {t('cart.totalPayment')}
                </Text>
                {totalSavings > 0 ? (
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: '#10B981',
                    }}
                  >
                    {t('cart.saveAmount', {
                      amount: `${totalSavings.toLocaleString(locale)} ${currencyLabel}`,
                    })}
                  </Text>
                ) : (
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: colors.textTertiary,
                    }}
                  >
                    {t('cart.selectedCount', {
                      selected: selectedItems.length,
                      total: items.length,
                    })}
                  </Text>
                )}
              </View>

              <Text
                style={{
                  fontSize: 21,
                  fontWeight: '900',
                  color: '#10B981',
                  fontVariant: ['tabular-nums'],
                  letterSpacing: -0.4,
                }}
              >
                {selectedSubtotal.toLocaleString(locale)} {currencyLabel}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={t('cart.checkoutButton')}
              disabled={isProcessing || selectedItems.length === 0}
              onPress={handleCheckout}
              style={{
                minHeight: 52,
                borderRadius: 16,
                backgroundColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 9,
                opacity: isProcessing || selectedItems.length === 0 ? 0.5 : 1,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.28,
                shadowRadius: 10,
                elevation: 4,
              }}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <QrCode size={18} color="#FFFFFF" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
                    {selectedItems.length > 0
                      ? `${t('cart.checkoutButton')} (${selectedItems.length})`
                      : t('cart.checkoutButton')}
                  </Text>
                </>
              )}
            </AnimatedPressable>
          </View>
        </View>
      )}

      {order ? (
        <AppModal
          visible={Boolean(order)}
          onClose={closeQrModal}
          title={t('cart.qrModalTitle')}
          subtitle={t('cart.qrModalSubtitle')}
          icon={<QrCode size={18} color={colors.primary} />}
        >
          {isPaid ? (
            <View style={{ alignItems: 'center', paddingVertical: 20, gap: 10 }}>
              <View
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 34,
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CheckCircle2 size={40} color="#10B981" />
              </View>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#10B981' }}>
                {t('cart.paymentSuccessTitle')}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  lineHeight: 20,
                  color: colors.textSecondary,
                  textAlign: 'center',
                  maxWidth: 260,
                }}
              >
                {t('cart.paymentSuccessDesc')}
              </Text>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={t('cart.learnNow')}
                onPress={() => {
                  closeQrModal()
                  router.push('/(tabs)/courses')
                }}
                style={{
                  marginTop: 8,
                  paddingHorizontal: 28,
                  paddingVertical: 12,
                  borderRadius: 14,
                  backgroundColor: colors.primary,
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                  {t('cart.learnNow')}
                </Text>
              </AnimatedPressable>
            </View>
          ) : (
            <VietQrPaymentContent
              order={order}
              instructionText={t('upgrade.scanQrPrompt')}
              waitingText={t('cart.waitingPayment')}
              isExpiredFromServer={isOrderExpired}
              isRecreating={isProcessing}
              isCheckingStatus={isCheckingStatus}
              onRecreateOrder={proceedToCheckout}
              onCheckStatus={handleCheckOrderStatus}
              onExpired={() => setIsOrderExpired(true)}
            />
          )}
        </AppModal>
      ) : null}

      <CoursePlacementPromptModal
        open={showPlacementPromptModal}
        onClose={() => setShowPlacementPromptModal(false)}
        onProceedPurchase={() => {
          setShowPlacementPromptModal(false)
          void proceedToCheckout()
        }}
        courseTitle={selectedItems[0]?.title || items[0]?.title}
        courseCategory={selectedItems[0]?.category || items[0]?.category}
      />
    </View>
  )
}
