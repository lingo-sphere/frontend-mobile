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
import { ActivityIndicator, Animated, RefreshControl, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Heart,
  Infinity as InfinityIcon,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Zap,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { cartService } from '@/features/cart/services/cart.service'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { getCartItemEffectivePrice } from '@/features/cart/lib/cart.display'
import type { Cart, CartItem } from '@/features/cart/types/cart.types'
import { CartCourseCard, CartSkeletonList } from '@/features/cart/components/cart.course.card'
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
import { GradientFill } from '@/components/ui/gradient.fill'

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

  const fetchCart = useCallback(
    async (_showSpinner = true) => {
      try {
        const res = await refetchCartQuery()
        if (res.data) syncSelectionWithCart(res.data)
      } catch {
        showToast({ type: 'error', message: t('errors.networkError') })
      }
    },
    [refetchCartQuery, syncSelectionWithCart, t],
  )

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
    () =>
      selectedItems.reduce((sum, item) => sum + (item.price || getCartItemEffectivePrice(item)), 0),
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
        await Promise.all(
          courseIds.map((courseId) => cartService.removeFromCart(courseId).catch(() => null)),
        )
        await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        void queryClient.invalidateQueries({ queryKey: courseKeys.all })
        refreshAfterActivity(queryClient)
        await fetchCart(false)
        showToast({
          type: 'success',
          title: t('cart.paymentSuccessTitle'),
          message: t('cart.freeEnrollSuccess', {
            defaultValue: 'Đã ghi danh khóa học miễn phí thành công!',
          }),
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

  const trustItems = [
    { key: 'secure', icon: ShieldCheck, label: t('cart.trustSecure') },
    { key: 'instant', icon: Zap, label: t('cart.trustInstant') },
    { key: 'lifetime', icon: InfinityIcon, label: t('cart.trustLifetime') },
  ]

  const headerIconButton = {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  } as const

  const topBarHeight = insets.top + 56
  const [scrollY] = useState(() => new Animated.Value(0))
  const barBgOpacity = scrollY.interpolate({
    inputRange: [40, 110],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  const barTitleOpacity = scrollY.interpolate({
    inputRange: [70, 120],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  // Khi chưa có danh sách cuộn (đang tải / giỏ trống) thanh trên luôn hiện nền
  const hasScrollableList = !isLoading && items.length > 0

  const heroHeader = (
    <View
      style={{
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        overflow: 'hidden',
        shadowColor: '#312E81',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 18,
        elevation: 8,
        backgroundColor: '#4338CA',
      }}
    >
      <GradientFill colors={['#312E81', '#4F46E5', '#7C3AED']} />
      {/* Vòng sáng trang trí */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: -60,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: 90,
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: -70,
          left: -30,
          width: 150,
          height: 150,
          borderRadius: 75,
          backgroundColor: 'rgba(255, 255, 255, 0.06)',
        }}
      />

      <View
        style={{
          paddingHorizontal: 18,
          paddingTop: topBarHeight + 4,
          paddingBottom: 18,
          gap: 16,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View style={{ flex: 1, gap: 4 }}>
            <Text
              accessibilityRole="header"
              style={{
                fontSize: 26,
                fontWeight: '900',
                color: '#FFFFFF',
                letterSpacing: -0.6,
              }}
            >
              {t('cart.title')}
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '600',
                color: 'rgba(255, 255, 255, 0.78)',
              }}
            >
              {items.length > 0
                ? t('cart.selectedCount', {
                    selected: selectedItems.length,
                    total: items.length,
                  })
                : t('cart.coursesCount', { count: 0 })}
            </Text>
          </View>
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 18,
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.24)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShoppingBag size={24} color="#FFFFFF" />
            {items.length > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  top: -6,
                  right: -6,
                  minWidth: 22,
                  height: 22,
                  paddingHorizontal: 5,
                  borderRadius: 11,
                  backgroundColor: '#F43F5E',
                  borderWidth: 2,
                  borderColor: '#5B3FE0',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '900',
                    color: '#FFFFFF',
                  }}
                >
                  {items.length}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {items.length > 0 ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {trustItems.map(({ key, icon: Icon, label }) => (
              <View
                key={key}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  paddingVertical: 8,
                  paddingHorizontal: 6,
                  borderRadius: 12,
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                }}
              >
                <Icon size={13} color="#A7F3D0" />
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: '#FFFFFF',
                    flexShrink: 1,
                  }}
                >
                  {label}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  )

  const topBar = (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: topBarHeight, zIndex: 20 }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: hasScrollableList ? barBgOpacity : 0,
          shadowColor: '#312E81',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.25,
          shadowRadius: 12,
          elevation: 8,
          backgroundColor: '#4338CA',
        }}
      >
        <GradientFill colors={['#312E81', '#4F46E5', '#7C3AED']} direction="horizontal" />
      </Animated.View>
      <View
        style={{
          flex: 1,
          paddingTop: insets.top,
          paddingHorizontal: 18,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          style={headerIconButton}
        >
          <ChevronLeft size={22} color="#FFFFFF" />
        </AnimatedPressable>

        <Animated.View style={{ flex: 1, opacity: hasScrollableList ? barTitleOpacity : 0 }}>
          <Text numberOfLines={1} style={{ fontSize: 16, fontWeight: '900', color: '#FFFFFF' }}>
            {t('cart.title')}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 11.5, fontWeight: '600', color: 'rgba(255, 255, 255, 0.8)' }}
          >
            {t('cart.selectedCount', { selected: selectedItems.length, total: items.length })}
          </Text>
        </Animated.View>

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('wishlist.title')}
          onPress={() => router.push('/wishlist')}
          style={headerIconButton}
        >
          <Heart size={17} color="#FDA4AF" fill="#FDA4AF" />
        </AnimatedPressable>

        {items.length > 0 ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('cart.clearCartTitle')}
            onPress={handleClearCart}
            style={headerIconButton}
          >
            <Trash2 size={17} color="#FFFFFF" />
          </AnimatedPressable>
        ) : null}
      </View>
    </View>
  )

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {topBar}
      {!hasScrollableList ? heroHeader : null}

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
              marginBottom: 8,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: 150,
                height: 150,
                borderRadius: 75,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#EEF2FF',
              }}
            />
            <View
              style={{
                width: 96,
                height: 96,
                borderRadius: 32,
                overflow: 'hidden',
                alignItems: 'center',
                justifyContent: 'center',
                transform: [{ rotate: '-8deg' }],
              }}
            >
              <GradientFill colors={['#4F46E5', '#7C3AED']} borderRadius={32} />
              <ShoppingCart size={42} color="#FFFFFF" />
            </View>
          </View>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '900',
              color: colors.textPrimary,
              textAlign: 'center',
              letterSpacing: -0.3,
            }}
          >
            {t('cart.emptyTitle')}
          </Text>
          <Text
            style={{
              fontSize: 13.5,
              lineHeight: 20,
              color: colors.textSecondary,
              textAlign: 'center',
              maxWidth: 290,
            }}
          >
            {t('cart.emptyDesc')}
          </Text>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('cart.exploreCourses')}
            onPress={() => router.push('/(tabs)/courses')}
            style={{
              marginTop: 10,
              minHeight: 50,
              paddingHorizontal: 26,
              borderRadius: 25,
              overflow: 'hidden',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <GradientFill
              colors={['#4F46E5', '#7C3AED']}
              direction="horizontal"
              borderRadius={25}
            />
            <Sparkles size={16} color="#FFFFFF" />
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
              {t('cart.exploreCourses')}
            </Text>
          </AnimatedPressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <Animated.FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            style={{ flex: 1 }}
            onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
              useNativeDriver: true,
            })}
            scrollEventThrottle={16}
            contentContainerStyle={{
              paddingHorizontal: 16,
              paddingTop: 0,
              paddingBottom: 24,
              gap: 12,
            }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void onRefresh()}
                tintColor={colors.primary}
                colors={[colors.primary]}
                progressViewOffset={topBarHeight}
              />
            }
            ListHeaderComponent={
              <View style={{ gap: 16 }}>
                <View style={{ marginHorizontal: -16 }}>{heroHeader}</View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 2,
                  }}
                >
                  <AnimatedPressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: isAllSelected }}
                    accessibilityLabel={t('cart.selectAll')}
                    onPress={handleToggleSelectAll}
                    hitSlop={8}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 2,
                        borderColor: isAllSelected ? colors.primary : colors.border,
                        backgroundColor: isAllSelected ? colors.primary : colors.surface,
                      }}
                    >
                      {isAllSelected ? <Check size={13} color="#FFFFFF" strokeWidth={3.2} /> : null}
                    </View>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '800',
                        color: colors.textPrimary,
                      }}
                    >
                      {t('cart.selectAll')}
                    </Text>
                  </AnimatedPressable>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '900',
                        color: colors.primary,
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {selectedItems.length}/{items.length}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11.5,
                        fontWeight: '700',
                        color: colors.primary,
                      }}
                    >
                      {t('cart.selectedShort')}
                    </Text>
                  </View>
                </View>
              </View>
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
              <View style={{ gap: 16, marginTop: 4 }}>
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
                    coursesCount: t('cart.coursesCount', {
                      count: selectedItems.length,
                    }),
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
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: 18,
              paddingTop: 14,
              paddingBottom: Math.max(insets.bottom, 14),
              gap: 12,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: -6 },
              shadowOpacity: isDark ? 0.35 : 0.1,
              shadowRadius: 18,
              elevation: 12,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <View style={{ gap: 2, flexShrink: 1 }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: colors.textSecondary,
                  }}
                >
                  {t('cart.totalPayment')}
                </Text>
                <Text
                  style={{
                    fontSize: 24,
                    fontWeight: '900',
                    color: colors.textPrimary,
                    fontVariant: ['tabular-nums'],
                    letterSpacing: -0.6,
                  }}
                >
                  {selectedSubtotal.toLocaleString(locale)} {currencyLabel}
                </Text>
              </View>
              {totalSavings > 0 ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
                  }}
                >
                  <Tag size={12} color="#059669" />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '800',
                      color: '#059669',
                    }}
                  >
                    {t('cart.saveAmount', {
                      amount: `${totalSavings.toLocaleString(locale)} ${currencyLabel}`,
                    })}
                  </Text>
                </View>
              ) : null}
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={t('cart.checkoutButton')}
              disabled={isProcessing || selectedItems.length === 0}
              onPress={handleCheckout}
              style={{
                minHeight: 56,
                borderRadius: 28,
                overflow: 'hidden',
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 8,
                gap: 10,
                opacity: isProcessing || selectedItems.length === 0 ? 0.5 : 1,
              }}
            >
              <GradientFill
                colors={['#4F46E5', '#7C3AED']}
                direction="horizontal"
                borderRadius={28}
              />
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {isProcessing ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <QrCode size={19} color="#FFFFFF" />
                )}
              </View>
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontSize: 15,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  letterSpacing: -0.2,
                }}
              >
                {t('cart.checkoutButton')}
              </Text>
              {selectedItems.length > 0 ? (
                <View
                  style={{
                    minWidth: 40,
                    height: 40,
                    paddingHorizontal: 10,
                    borderRadius: 20,
                    backgroundColor: '#FFFFFF',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 2,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '900',
                      color: '#4F46E5',
                    }}
                  >
                    {selectedItems.length}
                  </Text>
                  <ArrowRight size={15} color="#4F46E5" strokeWidth={2.8} />
                </View>
              ) : null}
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
