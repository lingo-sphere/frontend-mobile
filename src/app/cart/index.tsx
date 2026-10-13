// Màn hình Giỏ hàng khóa học và thanh toán chuyển khoản ngân hàng qua mã VietQR tự động
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  Clipboard,
  useWindowDimensions,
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
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function CartScreen() {
  const { t, i18n } = useTranslation()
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
      const newOrder = await subscriptionService.createPaymentOrder({
        order_type: 'COURSE',
        course_ids: courseIds,
        amount: cart.total_amount,
        billing_cycle: 'ONCE',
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
          <Text className="text-base font-black text-textPrimary">{t('cart.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('cart.coursesCount', { count: items.length })}
          </Text>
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
          <Text className="text-xs text-textSecondary font-semibold">{t('cart.loading')}</Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <ShoppingCart size={32} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">{t('cart.emptyTitle')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            {t('cart.emptyDesc')}
          </Text>
          <TouchableOpacity
            className="mt-5 bg-primary px-6 py-3 rounded-2xl shadow-sm"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.85}
          >
            <Text className="text-primaryForeground text-xs font-bold">{t('cart.exploreCourses')}</Text>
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
                    <Text className="text-[10px] text-textTertiary font-medium">
                      {t('cart.instructor')}: {item.instructor_name}
                    </Text>
                  ) : null}
                  <Text className="text-xs font-black text-primary">
                    {item.price.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {i18n.language === 'en' ? 'VND' : 'đ'}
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
              <Text className="text-xs text-textSecondary font-semibold">{t('cart.totalPayment')}</Text>
              <Text className="text-lg font-black text-primary">
                {totalAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {i18n.language === 'en' ? 'VND' : 'đ'}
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
                <ActivityIndicator size="small" color={theme.colors.white} />
              ) : (
                <>
                  <QrCode size={16} color={theme.colors.white} className="mr-2" />
                  <Text className="text-primaryForeground text-xs font-extrabold">{t('cart.checkoutButton')}</Text>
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
          icon={<QrCode size={16} color={theme.colors.primary} />}
        >
          {isPaid ? (
            <View className="items-center py-5 gap-2">
              <View className="w-14 h-14 rounded-full bg-successSoft items-center justify-center mb-0.5 border border-success/30">
                <CheckCircle2 size={36} color={theme.colors.success} />
              </View>
              <Text className="text-base font-black text-success">{t('cart.paymentSuccessTitle')}</Text>
              <Text className="text-xs text-textSecondary text-center leading-5 max-w-[260px]">
                {t('cart.paymentSuccessDesc')}
              </Text>
              <TouchableOpacity
                className="mt-3 bg-primary px-6 py-2.5 rounded-xl shadow-xs"
                onPress={() => {
                  closeQrModal()
                  router.push('/(tabs)/courses')
                }}
                activeOpacity={0.85}
              >
                <Text className="text-white text-xs font-bold">{t('cart.learnNow')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center gap-3">
              {order.qr_url ? (
                <Image
                  source={{ uri: order.qr_url }}
                  className="w-48 h-48 rounded-2xl bg-white border border-border"
                  resizeMode="contain"
                />
              ) : (
                <View className="w-48 h-48 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border">
                  <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
              )}

              <View className="w-full bg-surfaceSubtle rounded-2xl p-3 border border-border/80 gap-2">
                <View className="flex-row justify-between items-center">
                  <Text className="text-xs text-textSecondary">Số tiền:</Text>
                  <Text className="text-xs font-bold text-primary">
                    {order.amount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {i18n.language === 'en' ? 'VND' : 'đ'}
                  </Text>
                </View>

                {order.order_code ? (
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-textSecondary">Nội dung CK:</Text>
                    <TouchableOpacity
                      onPress={() => handleCopyText(String(order.order_code), 'code')}
                      className="flex-row items-center gap-1 bg-surface px-2 py-1 rounded-lg border border-border/60"
                    >
                      <Text className="text-xs font-black text-textPrimary">{order.order_code}</Text>
                      {copiedField === 'code' ? (
                        <Check size={12} color={theme.colors.success} />
                      ) : (
                        <Copy size={12} color={theme.colors.textTertiary} />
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
    </SafeAreaView>
  )
}
