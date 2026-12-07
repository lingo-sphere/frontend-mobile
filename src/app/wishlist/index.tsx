// Màn hình quản lý danh sách khóa học yêu thích với giao diện cao cấp và hiệu ứng tương tác mượt mà
import { type RefObject, useState, useMemo, useRef } from 'react'
import {
  View,
  type ViewInstance,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Heart,
  ShoppingCart,
  Trash2,
  BookOpen,
  Sparkles,
  ShieldCheck,
  User,
  Play,
  CheckCircle2,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { useAddToCartWithFly } from '@/features/cart/hooks/use.add.to.cart.with.fly'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useQueryClient } from '@tanstack/react-query'
import { useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cartService } from '@/features/cart/services/cart.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { AnimatedHeaderCartButton } from '@/components/ui/animated.header.cart.button'
import { measureViewCenter, triggerCartFlyAnimation } from '@/stores/cart.fly.store'

export default function WishlistScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const user = useAuthStore((s) => s.user)
  const { isEnrolled } = useUserEnrollments(Boolean(user))
  const { items, isLoading, isError, refetch, removeFromWishlist, isRemoving } = useWishlist()
  const { data: cartData } = useCartQuery(Boolean(user))
  const { addToCartWithFly } = useAddToCartWithFly()
  const addAllButtonRef = useRef<ViewInstance>(null)

  const cartCourseIds = useMemo(
    () => new Set((cartData?.items || []).map((item) => item.course_id)),
    [cartData],
  )
  const [isAddingAll, setIsAddingAll] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    try {
      await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: cartKeys.all })])
    } finally {
      setRefreshing(false)
    }
  }

  const unownedItems = items.filter((item) => !isEnrolled(item.course_id))

  const totalEstimatedAmount = unownedItems.reduce((sum, item) => {
    const effective =
      typeof item.discount_price === 'number' &&
      typeof item.price === 'number' &&
      item.discount_price < item.price
        ? item.discount_price
        : item.price || 0
    return sum + effective
  }, 0)

  const handleAddToCart = async (
    courseId: string,
    thumbnailUrl: string | undefined,
    sourceRef: RefObject<ViewInstance | null>,
  ): Promise<boolean> => {
    return addToCartWithFly({
      courseId,
      thumbnailUrl,
      sourceRef,
      isInCart: cartCourseIds.has(courseId),
      onRequireAuth: () => router.push('/(auth)/login'),
      onAlreadyInCart: () => {
        showToast({
          type: 'info',
          title: t('courseDetail.inCartTitle', {
            defaultValue: isVi ? 'Khóa học đã có trong giỏ' : 'Course already in cart',
          }),
          message: t('courses.alreadyInCart', {
            defaultValue: isVi
              ? 'Khóa học này đã có trong giỏ hàng của bạn.'
              : 'This course is already in your cart.',
          }),
        })
      },
      onError: (msg) => {
        showToast({
          type: 'error',
          message: msg || t('wishlist.addToCartError'),
        })
      },
    })
  }

  const handleAddAllToCart = async () => {
    if (unownedItems.length === 0 || isAddingAll) return

    const pendingItems = unownedItems.filter((item) => !cartCourseIds.has(item.course_id))
    if (pendingItems.length === 0) {
      showToast({
        type: 'info',
        title: t('courseDetail.inCartTitle', {
          defaultValue: isVi ? 'Khóa học đã có trong giỏ' : 'Course already in cart',
        }),
        message: t('courses.alreadyInCart', {
          defaultValue: isVi
            ? 'Khóa học này đã có trong giỏ hàng của bạn.'
            : 'This course is already in your cart.',
        }),
      })
      return
    }

    try {
      setIsAddingAll(true)
      const sourcePoint = await measureViewCenter(addAllButtonRef)
      const addedItems: typeof pendingItems = []
      for (const item of pendingItems) {
        try {
          await cartService.addToCart(item.course_id)
          addedItems.push(item)
        } catch {}
      }

      if (addedItems.length === 0) {
        await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        showToast({
          type: 'info',
          title: t('courseDetail.inCartTitle', {
            defaultValue: isVi ? 'Khóa học đã có trong giỏ' : 'Course already in cart',
          }),
          message: t('courses.alreadyInCart', {
            defaultValue: isVi
              ? 'Khóa học này đã có trong giỏ hàng của bạn.'
              : 'This course is already in your cart.',
          }),
        })
        return
      }

      const flyTargets = addedItems.slice(0, 5)
      if (sourcePoint) {
        flyTargets.forEach((item, index) => {
          setTimeout(() => {
            void triggerCartFlyAnimation({
              sourcePoint,
              thumbnailUrl: item.thumbnail_url ? resolveMediaUrl(item.thumbnail_url) : undefined,
            })
          }, index * 100)
        })
      }

      const totalDelayMs = sourcePoint ? (flyTargets.length - 1) * 100 + 560 : 0
      setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: cartKeys.all })
      }, totalDelayMs)
    } catch {
      showToast({
        type: 'error',
        message: t('wishlist.addToCartError'),
      })
    } finally {
      setIsAddingAll(false)
    }
  }

  const handleRemove = async (courseId: string) => {
    try {
      await removeFromWishlist(courseId)
    } catch {
      showToast({
        type: 'error',
        message: t('wishlist.removeError'),
      })
    }
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-3.5 border-b border-slate-100 bg-surface shadow-xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl items-center justify-center bg-surfaceSubtle border border-slate-200/70"
          activeOpacity={0.7}
        >
          <ArrowLeft size={19} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 ml-3.5">
          <Text className="text-lg font-black text-slate-900 tracking-tight">{t('wishlist.title')}</Text>
          <View className="flex-row items-center gap-1.5 mt-0.5">
            <Heart size={11} color="#ef4444" fill="#ef4444" />
            <Text className="text-xs font-bold text-slate-500">
              {t('wishlist.savedCount', { count: items.length })}
            </Text>
          </View>
        </View>

        <AnimatedHeaderCartButton
          count={cartData?.total_items || 0}
          onPress={() => router.push('/cart')}
          iconSize={18}
          iconColor={theme.colors.textPrimary}
          badgeColor={theme.colors.primary}
          accessibilityLabel={t('cart.title')}
          style={{
            width: 40,
            height: 40,
            borderRadius: 16,
            backgroundColor: theme.colors.surfaceSubtle,
            borderColor: '#e2e8f0',
          }}
        />
      </View>

      <View className="flex-1 bg-background">
        {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-bold text-slate-500">{t('wishlist.loading')}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-rose-50 border border-rose-200 items-center justify-center mb-4 shadow-xs">
            <Heart size={30} color={theme.colors.error} />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('wishlist.errorTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('wishlist.errorDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-2.5 rounded-2xl shadow-xs"
            onPress={() => refetch()}
            activeOpacity={0.8}
          >
            <Text className="text-white text-xs font-black">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-3xl bg-rose-50 border border-rose-200 items-center justify-center mb-4 shadow-xs">
            <Heart size={38} color="#ef4444" />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('wishlist.emptyTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('wishlist.emptyDesc')}
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-6 py-3 rounded-2xl shadow-xs flex-row items-center gap-2"
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.85}
          >
            <Sparkles size={16} color="#ffffff" />
            <Text className="text-white text-xs font-black">{t('wishlist.exploreCourses')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="flex-1">
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerClassName="p-4 gap-3.5 pb-32"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
              />
            }
            renderItem={({ item }) => {
              const isOwned = isEnrolled(item.course_id)
              const hasDiscount = Boolean(
                typeof item.discount_price === 'number' &&
                  typeof item.price === 'number' &&
                  item.discount_price < item.price,
              )
              const discountPercent =
                hasDiscount && item.price > 0 && typeof item.discount_price === 'number'
                  ? Math.round(((item.price - item.discount_price) / item.price) * 100)
                  : 0
              const currentPrice =
                hasDiscount && typeof item.discount_price === 'number' ? item.discount_price : item.price

              const formattedCurrentPrice = `${currentPrice.toLocaleString(
                i18n.language === 'en' ? 'en-US' : 'vi-VN',
              )} ${t('common.currency')}`
              const formattedOriginalPrice = `${item.price.toLocaleString(
                i18n.language === 'en' ? 'en-US' : 'vi-VN',
              )} ${t('common.currency')}`

              return (
                <View className="bg-surface rounded-3xl p-4 border border-slate-200/80 shadow-xs gap-3">
                  <TouchableOpacity
                    className="flex-row items-start gap-3.5"
                    onPress={() =>
                      router.push({
                        pathname: '/course/[courseId]',
                        params: { courseId: item.course_id },
                      })
                    }
                    activeOpacity={0.85}
                  >
                    <View className="w-28 h-20 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/60 relative">
                      {item.thumbnail_url ? (
                        <Image
                          source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="w-full h-full bg-emerald-50 items-center justify-center">
                          <BookOpen size={28} color={theme.colors.primary} />
                        </View>
                      )}

                      {hasDiscount && discountPercent > 0 ? (
                        <View className="absolute top-1.5 left-1.5 bg-rose-500 px-1.5 py-0.5 rounded-md shadow-xs">
                          <Text className="text-[9.5px] font-black text-white">
                            -{discountPercent}%
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <View className="flex-1 justify-between py-0.5">
                      <Text className="text-sm font-black text-slate-900 leading-snug" numberOfLines={2}>
                        {item.title}
                      </Text>

                      {item.instructor_name ? (
                        <View className="flex-row items-center gap-1 mt-1">
                          <User size={11} color="#64748b" />
                          <Text className="text-xs text-slate-500 font-medium" numberOfLines={1}>
                            {item.instructor_name}
                          </Text>
                        </View>
                      ) : null}

                      <View className="mt-1.5">
                        {hasDiscount ? (
                          <View className="flex-row items-center gap-1.5 mb-0.5">
                            <Text className="text-[11px] text-slate-400 line-through font-semibold">
                              {formattedOriginalPrice}
                            </Text>
                            {discountPercent > 0 ? (
                              <View className="bg-rose-50 border border-rose-200/80 px-1.5 py-0.5 rounded">
                                <Text className="text-[9.5px] font-black text-rose-600">
                                  -{discountPercent}%
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        ) : null}
                        <View className="flex-row items-baseline gap-1">
                          <Text className="text-base font-black text-emerald-600">
                            {formattedCurrentPrice}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>

                  <View className="flex-row items-center justify-between pt-3 border-t border-slate-100">
                    <View className="flex-row items-center gap-1">
                      {isOwned ? (
                        <View className="flex-row items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                          <CheckCircle2 size={12} color="#059669" />
                          <Text className="text-[10.5px] font-black text-emerald-700 uppercase tracking-wider">
                            {t('courses.enrolled')}
                          </Text>
                        </View>
                      ) : (
                        <>
                          <ShieldCheck size={13} color="#059669" />
                          <Text className="text-[11px] font-bold text-slate-500">
                            {t('cart.lifetimeAccess')}
                          </Text>
                        </>
                      )}
                    </View>

                    <View className="flex-row items-center gap-2">
                      {isOwned ? (
                        <TouchableOpacity
                          className="flex-row items-center gap-1.5 bg-emerald-600 px-3 py-2 rounded-xl shadow-xs active:bg-emerald-700"
                          onPress={() =>
                            router.push({
                              pathname: '/course/[courseId]/learn',
                              params: { courseId: item.course_id },
                            })
                          }
                          activeOpacity={0.85}
                        >
                          <Play size={11} color="#ffffff" fill="#ffffff" />
                          <Text className="text-xs font-black text-white">
                            {t('courses.studyNow')}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <AnimatedCartButton
                          isInCart={cartCourseIds.has(item.course_id)}
                          onPress={(sourceRef) => handleAddToCart(item.course_id, item.thumbnail_url, sourceRef)}
                          size={15}
                        />
                      )}

                      <TouchableOpacity
                        className="w-9 h-9 rounded-2xl bg-rose-50 border border-rose-200/70 items-center justify-center shadow-xs"
                        onPress={() => handleRemove(item.course_id)}
                        disabled={isRemoving}
                        activeOpacity={0.7}
                        accessibilityLabel={t('wishlist.removeSuccess')}
                      >
                        <Trash2 size={15} color={theme.colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )
            }}
          />

          <View className="absolute bottom-0 left-0 right-0 bg-surface/95 border-t border-slate-200/80 px-5 py-3.5 pb-6 shadow-lg backdrop-blur-md">
            <View className="flex-row items-center justify-between mb-2.5">
              <Text className="text-xs font-bold text-slate-500">{t('wishlist.totalEstimated')}</Text>
              <Text className="text-lg font-black text-slate-900">
                {totalEstimatedAmount.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
              </Text>
            </View>

            {unownedItems.length === 0 ? (
              <View className="flex-row items-center justify-center bg-slate-100 py-3.5 rounded-2xl border border-slate-200 gap-2">
                <CheckCircle2 size={16} color="#059669" />
                <Text className="text-slate-600 text-xs font-black">
                  {t('wishlist.allEnrolled')}
                </Text>
              </View>
            ) : (
              <View ref={addAllButtonRef} collapsable={false}>
                <TouchableOpacity
                  onPress={handleAddAllToCart}
                  disabled={isAddingAll}
                  activeOpacity={0.85}
                  className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                    isAddingAll ? 'opacity-60' : ''
                  }`}
                >
                  {isAddingAll ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <ShoppingCart size={17} color="#ffffff" />
                      <Text className="text-white text-xs font-black">{t('wishlist.addAllToCart')}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
        )}
      </View>
    </SafeAreaView>
  )
}
