// Màn hình Giỏ hàng cho phép chọn từng khóa học để thanh toán chuyển khoản ngân hàng qua mã VietQR tự động
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  QrCode,
  CheckCircle2,
  Heart,
  Check,
  ShieldCheck,
  Sparkles,
  BookOpen,
  User,
  Ticket,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { cartService } from '@/features/cart/services/cart.service'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { Cart, CartItem } from '@/features/cart/types/cart.types'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { VoucherSelectorModal } from '@/features/vouchers/components/voucher.selector.modal'
import { VietQrPaymentContent } from '@/features/upgrade/components/vietqr.payment.content'
import type { UserVoucher } from '@/features/vouchers/types/voucher'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

function getItemEffectivePrice(item: CartItem): number {
  const rawPrice = item.price || 0
  const rawDiscount = item.discount_price || 0
  return rawDiscount > 0 && rawDiscount < rawPrice ? rawDiscount : rawPrice
}

export default function CartScreen() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const [cart, setCart] = useState<Cart | null>(null)
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [isPaid, setIsPaid] = useState(false)
  const [isOrderExpired, setIsOrderExpired] = useState(false)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)
  const [selectedVoucher, setSelectedVoucher] = useState<UserVoucher | null>(null)
  const [showVoucherModal, setShowVoucherModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasInitializedSelectionRef = useRef(false)
  const purchasedCourseIdsRef = useRef<string[]>([])

  const syncSelectionWithCart = useCallback((nextCart: Cart | null) => {
    const validIds = (nextCart?.items || []).map((item) => item.course_id)
    if (!hasInitializedSelectionRef.current) {
      hasInitializedSelectionRef.current = true
      setSelectedCourseIds(validIds)
      return
    }
    const validSet = new Set(validIds)
    setSelectedCourseIds((prev) => prev.filter((id) => validSet.has(id)))
  }, [])

  const fetchCart = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await cartService.getCart()
      setCart(data)
      syncSelectionWithCart(data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    } finally {
      setIsLoading(false)
    }
  }, [syncSelectionWithCart, t])

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      const data = await cartService.getCart()
      setCart(data)
      syncSelectionWithCart(data)
    } catch {
      showToast({ type: 'error', message: t('errors.networkError') })
    } finally {
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void fetchCart()
  }, [fetchCart])

  useEffect(() => {
    if (order && !isPaid && !isOrderExpired) {
      pollIntervalRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(order.order_code)
          if (statusRes.status === 'PAID') {
            setIsPaid(true)
            if (pollIntervalRef.current) clearInterval(pollIntervalRef.current)
            const boughtIds = purchasedCourseIdsRef.current
            if (boughtIds.length > 0) {
              await Promise.all(
                boughtIds.map((courseId) => cartService.removeFromCart(courseId).catch(() => null)),
              )
            }
            await queryClient.invalidateQueries({ queryKey: cartKeys.all })
            setSelectedVoucher(null)
            void fetchCart()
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
  }, [order, isPaid, isOrderExpired, fetchCart, queryClient])

  const items = useMemo(() => cart?.items || [], [cart])
  const selectedIdSet = useMemo(() => new Set(selectedCourseIds), [selectedCourseIds])

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIdSet.has(item.course_id)),
    [items, selectedIdSet],
  )

  const isAllSelected = items.length > 0 && selectedItems.length === items.length

  const selectedSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + getItemEffectivePrice(item), 0),
    [selectedItems],
  )

  const discountAmount = useMemo(() => {
    if (!selectedVoucher || selectedSubtotal <= 0) return 0
    return Math.round(selectedSubtotal * (selectedVoucher.discount_percent / 100))
  }, [selectedVoucher, selectedSubtotal])

  const finalAmount = useMemo(() => {
    if (selectedSubtotal <= 0) return 0
    if (!selectedVoucher) return selectedSubtotal
    return Math.max(1000, selectedSubtotal - discountAmount)
  }, [selectedSubtotal, selectedVoucher, discountAmount])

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
      setCart(updated)
      setSelectedCourseIds((prev) => prev.filter((id) => id !== courseId))
      await queryClient.invalidateQueries({ queryKey: cartKeys.all })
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
          setSelectedCourseIds([])
          setSelectedVoucher(null)
          await queryClient.invalidateQueries({ queryKey: cartKeys.all })
          showToast({ type: 'success', message: t('cart.clearCartSuccess') })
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

  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN'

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
            contentContainerClassName="p-4 gap-3.5 pb-40"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
              />
            }
            ListHeaderComponent={
              <View className="gap-3 mb-1">
                <View className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-3 flex-row items-center gap-2.5">
                  <ShieldCheck size={20} color="#059669" />
                  <View className="flex-1">
                    <Text className="text-xs font-black text-emerald-900">{t('cart.securePayment')}</Text>
                    <Text className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                      {t('cart.lifetimeAccess')}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleToggleSelectAll}
                  activeOpacity={0.75}
                  className="bg-surface rounded-2xl px-4 py-3 border border-slate-200/80 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-3">
                    <View
                      className={`w-5 h-5 rounded-md items-center justify-center border-[1.8px] ${
                        isAllSelected
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-slate-300'
                      }`}
                    >
                      {isAllSelected ? <Check size={13} color="#ffffff" strokeWidth={3} /> : null}
                    </View>
                    <Text className="text-xs font-black text-slate-800">{t('cart.selectAll')}</Text>
                  </View>
                  <Text className="text-[11px] font-bold text-primary">
                    {t('cart.selectedCount', {
                      selected: selectedItems.length,
                      total: items.length,
                    })}
                  </Text>
                </TouchableOpacity>
              </View>
            }
            renderItem={({ item }) => {
              const isSelected = selectedIdSet.has(item.course_id)
              const effectivePrice = getItemEffectivePrice(item)
              const hasDiscount = Boolean(
                item.discount_price && item.price && item.discount_price < item.price,
              )

              return (
                <TouchableOpacity
                  onPress={() => handleToggleSelectItem(item.course_id)}
                  activeOpacity={0.85}
                  className={`bg-surface rounded-3xl p-4 border shadow-xs flex-row items-start gap-3 ${
                    isSelected ? 'border-primary/50 bg-indigo-50/20' : 'border-slate-200/80'
                  }`}
                >
                  <View className="pt-7">
                    <View
                      className={`w-5 h-5 rounded-md items-center justify-center border-[1.8px] ${
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-slate-300'
                      }`}
                    >
                      {isSelected ? <Check size={13} color="#ffffff" strokeWidth={3} /> : null}
                    </View>
                  </View>

                  <View className="w-20 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60 relative">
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

                    <View className="flex-row items-baseline gap-1.5 mt-1.5 flex-wrap">
                      <Text className="text-sm font-black text-emerald-600">
                        {effectivePrice.toLocaleString(locale)} {t('common.currency')}
                      </Text>
                      {hasDiscount ? (
                        <Text className="text-[11px] font-semibold text-slate-400 line-through">
                          {item.price.toLocaleString(locale)} {t('common.currency')}
                        </Text>
                      ) : null}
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
                </TouchableOpacity>
              )
            }}
            ListFooterComponent={
              <View className="bg-surface rounded-3xl p-4 border border-slate-200/80 shadow-xs gap-2.5 mt-1">
                <Text className="text-xs font-black text-slate-900 tracking-tight mb-1">
                  {t('cart.orderSummary')}
                </Text>

                <TouchableOpacity
                  onPress={() => {
                    if (selectedItems.length === 0) {
                      showToast({ type: 'info', message: t('cart.selectCoursePrompt') })
                      return
                    }
                    setShowVoucherModal(true)
                  }}
                  activeOpacity={0.7}
                  className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-dashed border-primary/50 mb-1"
                >
                  <View className="flex-row items-center gap-2 flex-1 mr-2">
                    <Ticket size={16} color={theme.colors.primary} />
                    <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                      {selectedVoucher
                        ? t('cart.voucherApplied', {
                            code: selectedVoucher.code,
                            percent: selectedVoucher.discount_percent,
                          })
                        : t('cart.voucherPlaceholder')}
                    </Text>
                  </View>
                  <Text className="text-xs font-bold text-primary">
                    {selectedVoucher ? t('cart.changeVoucher') : t('cart.selectVoucher')}
                  </Text>
                </TouchableOpacity>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs font-semibold text-slate-500">{t('cart.subtotal')}</Text>
                  <Text className="text-xs font-black text-slate-800">
                    {selectedSubtotal.toLocaleString(locale)} {t('common.currency')}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-xs font-semibold text-slate-500">{t('cart.discount')}</Text>
                  <Text className={`text-xs font-bold ${discountAmount > 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                    {discountAmount > 0
                      ? `-${discountAmount.toLocaleString(locale)} ${t('common.currency')}`
                      : `0 ${t('common.currency')}`}
                  </Text>
                </View>

                <View className="h-px bg-slate-100 my-1" />

                <View className="flex-row justify-between items-center">
                  <Text className="text-sm font-black text-slate-900">{t('cart.totalPayment')}</Text>
                  <Text className="text-base font-black text-emerald-600">
                    {finalAmount.toLocaleString(locale)} {t('common.currency')}
                  </Text>
                </View>
              </View>
            }
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface/95 border-t border-slate-200/80 px-5 py-3.5 pb-6 shadow-lg backdrop-blur-md">
            <View className="flex-row items-center justify-between mb-2.5">
              <View>
                <Text className="text-xs font-bold text-slate-500">{t('cart.totalPayment')}</Text>
                <Text className="text-[10.5px] font-semibold text-slate-400">
                  {t('cart.selectedCount', {
                    selected: selectedItems.length,
                    total: items.length,
                  })}
                </Text>
              </View>
              <Text className="text-lg font-black text-emerald-600">
                {finalAmount.toLocaleString(locale)} {t('common.currency')}
              </Text>
            </View>

            <TouchableOpacity
              className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                isProcessing || selectedItems.length === 0 ? 'opacity-50' : ''
              }`}
              onPress={handleCheckout}
              disabled={isProcessing || selectedItems.length === 0}
              activeOpacity={0.85}
            >
              {isProcessing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <QrCode size={17} color="#ffffff" />
                  <Text className="text-white text-xs font-black">
                    {selectedItems.length > 0
                      ? `${t('cart.checkoutButton')} (${selectedItems.length})`
                      : t('cart.checkoutButton')}
                  </Text>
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
            <VietQrPaymentContent
              order={order}
              instructionText={t('upgrade.scanQrPrompt')}
              waitingText={t('cart.waitingPayment')}
              isExpiredFromServer={isOrderExpired}
              isRecreating={isProcessing}
              onRecreateOrder={proceedToCheckout}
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
      />

      <VoucherSelectorModal
        open={showVoucherModal}
        onClose={() => setShowVoucherModal(false)}
        orderType="COURSE"
        totalAmount={selectedSubtotal}
        selectedVoucher={selectedVoucher}
        onApplyVoucher={(voucher) => {
          setSelectedVoucher(voucher)
        }}
      />
    </SafeAreaView>
  )
}
