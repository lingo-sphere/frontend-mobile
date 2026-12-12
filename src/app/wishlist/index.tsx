// Màn hình khóa học yêu thích: header gradient có thống kê, thẻ ảnh bìa lớn và thanh thêm tất cả vào giỏ
import { type RefObject, useState, useMemo, useRef } from 'react'
import {
  View,
  type ViewInstance,
  Text,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Image as ExpoImage } from 'expo-image'
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  GraduationCap,
  Heart,
  HeartCrack,
  Play,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  User,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { GradientFill } from '@/components/ui/gradient.fill'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'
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
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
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

  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN'
  const currency = t('common.currency')
  const inCartCount = unownedItems.filter((item) => cartCourseIds.has(item.course_id)).length
  const ownedCount = items.length - unownedItems.length

  const headerIconButton = {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.26)',
    alignItems: 'center',
    justifyContent: 'center',
  } as const

  const statChips = [
    { key: 'saved', icon: Heart, value: items.length, label: t('wishlist.statSaved') },
    { key: 'cart', icon: ShoppingCart, value: inCartCount, label: t('wishlist.statInCart') },
    { key: 'owned', icon: GraduationCap, value: ownedCount, label: t('wishlist.statOwned') },
  ]

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          borderBottomLeftRadius: 32,
          borderBottomRightRadius: 32,
          overflow: 'hidden',
          backgroundColor: '#DB2777',
          shadowColor: '#9D174D',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.25,
          shadowRadius: 18,
          elevation: 8,
        }}
      >
        <GradientFill colors={['#BE185D', '#E11D48', '#7C3AED']} />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -50,
            right: -30,
            width: 170,
            height: 170,
            borderRadius: 85,
            backgroundColor: 'rgba(255, 255, 255, 0.09)',
          }}
        />
        <View
          pointerEvents="none"
          style={{ position: 'absolute', right: 26, bottom: 54, opacity: 0.16 }}
        >
          <Heart size={84} color="#FFFFFF" fill="#FFFFFF" />
        </View>

        <SafeAreaView edges={['top']}>
          <View style={{ paddingHorizontal: 18, paddingTop: 6, paddingBottom: 18, gap: 16 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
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

              <AnimatedHeaderCartButton
                count={cartData?.total_items || 0}
                onPress={() => router.push('/cart')}
                iconSize={18}
                iconColor="#FFFFFF"
                badgeColor="#F59E0B"
                accessibilityLabel={t('cart.title')}
                style={{ ...headerIconButton }}
              />
            </View>

            <View style={{ gap: 4 }}>
              <Text
                accessibilityRole="header"
                style={{ fontSize: 26, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6 }}
              >
                {t('wishlist.title')}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '600', color: 'rgba(255, 255, 255, 0.8)' }}>
                {t('wishlist.savedCount', { count: items.length })}
              </Text>
            </View>

            {items.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {statChips.map(({ key, icon: Icon, value, label }) => (
                  <View
                    key={key}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      paddingHorizontal: 10,
                      borderRadius: 14,
                      backgroundColor: 'rgba(255, 255, 255, 0.14)',
                      gap: 2,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Icon size={13} color="#FFFFFF" />
                      <Text style={{ fontSize: 17, fontWeight: '900', color: '#FFFFFF' }}>
                        {value}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 10.5,
                        fontWeight: '700',
                        color: 'rgba(255, 255, 255, 0.78)',
                      }}
                    >
                      {label}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </SafeAreaView>
      </View>

      {isLoading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1].map((idx) => (
            <View
              key={idx}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 10,
                gap: 10,
              }}
            >
              <AnimatedSkeleton height={150} borderRadius={18} />
              <AnimatedSkeleton width="85%" height={15} borderRadius={6} />
              <AnimatedSkeleton width="50%" height={12} borderRadius={6} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <AnimatedSkeleton width={100} height={20} borderRadius={6} />
                <AnimatedSkeleton width={96} height={36} borderRadius={18} />
              </View>
            </View>
          ))}
        </View>
      ) : isError ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 32,
            gap: 10,
          }}
        >
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 24,
              backgroundColor: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 4,
            }}
          >
            <HeartCrack size={32} color={colors.error} />
          </View>
          <Text style={{ fontSize: 18, fontWeight: '900', color: colors.textPrimary }}>
            {t('wishlist.errorTitle')}
          </Text>
          <Text
            style={{
              fontSize: 13,
              lineHeight: 19,
              color: colors.textSecondary,
              textAlign: 'center',
              maxWidth: 280,
            }}
          >
            {t('wishlist.errorDesc')}
          </Text>
          <AnimatedPressable
            accessibilityRole="button"
            onPress={() => refetch()}
            style={{
              marginTop: 10,
              paddingHorizontal: 24,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
              {t('common.retry')}
            </Text>
          </AnimatedPressable>
        </View>
      ) : items.length === 0 ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 32,
            gap: 12,
          }}
        >
          <View style={{ marginBottom: 8, alignItems: 'center', justifyContent: 'center' }}>
            <View
              style={{
                position: 'absolute',
                width: 150,
                height: 150,
                borderRadius: 75,
                backgroundColor: isDark ? 'rgba(244, 63, 94, 0.1)' : '#FFF1F2',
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
              <GradientFill colors={['#E11D48', '#7C3AED']} borderRadius={32} />
              <Heart size={42} color="#FFFFFF" fill="#FFFFFF" />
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
            {t('wishlist.emptyTitle')}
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
            {t('wishlist.emptyDesc')}
          </Text>
          <AnimatedPressable
            accessibilityRole="button"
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
              colors={['#E11D48', '#7C3AED']}
              direction="horizontal"
              borderRadius={25}
            />
            <Sparkles size={16} color="#FFFFFF" />
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
              {t('wishlist.exploreCourses')}
            </Text>
          </AnimatedPressable>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <FlatList
            data={items}
            keyExtractor={(item) => item.course_id}
            contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
            renderItem={({ item }) => {
              const isOwned = isEnrolled(item.course_id)
              const isInCart = cartCourseIds.has(item.course_id)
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
                hasDiscount && typeof item.discount_price === 'number'
                  ? item.discount_price
                  : item.price
              const openCourse = () =>
                router.push({
                  pathname: '/course/[courseId]',
                  params: { courseId: item.course_id },
                })

              return (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 26,
                    padding: 10,
                    gap: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: isDark ? 0.25 : 0.06,
                    shadowRadius: 14,
                    elevation: 2,
                  }}
                >
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={item.title}
                    onPress={openCourse}
                    scaleTo={0.985}
                    style={{
                      height: 160,
                      borderRadius: 18,
                      overflow: 'hidden',
                      backgroundColor: colors.surfaceSubtle,
                    }}
                  >
                    {item.thumbnail_url ? (
                      <ExpoImage
                        source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                        style={{ width: '100%', height: '100%' }}
                        contentFit="cover"
                        transition={180}
                      />
                    ) : (
                      <View
                        style={{
                          flex: 1,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                        }}
                      >
                        <BookOpen size={34} color={colors.primary} />
                      </View>
                    )}

                    {/* Lớp tối dưới ảnh để chip dễ đọc */}
                    <GradientFill
                      colors={['rgba(15,23,42,0)', 'rgba(15,23,42,0)', 'rgba(15,23,42,0.6)']}
                      direction="vertical"
                    />

                    <View
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        flexDirection: 'row',
                        gap: 6,
                      }}
                    >
                      {isOwned ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 999,
                            backgroundColor: '#10B981',
                          }}
                        >
                          <CheckCircle2 size={11} color="#FFFFFF" />
                          <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#FFFFFF' }}>
                            {t('courses.enrolled')}
                          </Text>
                        </View>
                      ) : discountPercent > 0 ? (
                        <View
                          style={{
                            paddingHorizontal: 8,
                            paddingVertical: 4,
                            borderRadius: 999,
                            backgroundColor: '#EF4444',
                          }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '900', color: '#FFFFFF' }}>
                            -{discountPercent}%
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Bỏ yêu thích */}
                    <AnimatedPressable
                      accessibilityRole="button"
                      accessibilityLabel={t('wishlist.removeSuccess')}
                      onPress={() => void handleRemove(item.course_id)}
                      disabled={isRemoving}
                      hitSlop={6}
                      style={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        backgroundColor: 'rgba(255, 255, 255, 0.95)',
                        alignItems: 'center',
                        justifyContent: 'center',
                        shadowColor: '#000',
                        shadowOffset: { width: 0, height: 2 },
                        shadowOpacity: 0.2,
                        shadowRadius: 5,
                        elevation: 3,
                      }}
                    >
                      <Heart size={17} color="#F43F5E" fill="#F43F5E" />
                    </AnimatedPressable>

                    <View
                      style={{
                        position: 'absolute',
                        left: 12,
                        bottom: 10,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <ShieldCheck size={12} color="#A7F3D0" />
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>
                        {t('cart.lifetimeAccess')}
                      </Text>
                    </View>
                  </AnimatedPressable>

                  <View style={{ paddingHorizontal: 4, gap: 6 }}>
                    <Text
                      numberOfLines={2}
                      onPress={openCourse}
                      style={{
                        fontSize: 15,
                        fontWeight: '800',
                        lineHeight: 20,
                        color: colors.textPrimary,
                        letterSpacing: -0.2,
                      }}
                    >
                      {item.title}
                    </Text>
                    {item.instructor_name ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <User size={11} color={colors.textTertiary} />
                        <Text
                          numberOfLines={1}
                          style={{ fontSize: 11.5, fontWeight: '600', color: colors.textSecondary }}
                        >
                          {item.instructor_name}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      paddingHorizontal: 4,
                      paddingBottom: 2,
                    }}
                  >
                    <View style={{ flexShrink: 1 }}>
                      {isOwned ? (
                        <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#059669' }}>
                          {t('wishlist.ownedHint')}
                        </Text>
                      ) : (
                        <>
                          <Text
                            style={{
                              fontSize: 19,
                              fontWeight: '900',
                              color: colors.textPrimary,
                              fontVariant: ['tabular-nums'],
                              letterSpacing: -0.4,
                            }}
                          >
                            {currentPrice.toLocaleString(locale)} {currency}
                          </Text>
                          {hasDiscount ? (
                            <Text
                              style={{
                                fontSize: 11.5,
                                fontWeight: '600',
                                color: colors.textTertiary,
                                textDecorationLine: 'line-through',
                                fontVariant: ['tabular-nums'],
                              }}
                            >
                              {item.price.toLocaleString(locale)} {currency}
                            </Text>
                          ) : null}
                        </>
                      )}
                    </View>

                    {isOwned ? (
                      <AnimatedPressable
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/course/[courseId]/learn',
                            params: { courseId: item.course_id },
                          })
                        }
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          height: 40,
                          paddingHorizontal: 16,
                          borderRadius: 20,
                          overflow: 'hidden',
                        }}
                      >
                        <GradientFill
                          colors={['#059669', '#10B981']}
                          direction="horizontal"
                          borderRadius={20}
                        />
                        <Play size={12} color="#FFFFFF" fill="#FFFFFF" />
                        <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>
                          {t('courses.studyNow')}
                        </Text>
                      </AnimatedPressable>
                    ) : (
                      <AnimatedCartButton
                        variant="pill"
                        isInCart={isInCart}
                        label={t('cart.addShort')}
                        successLabel={t('wishlist.inCartShort')}
                        onPress={(sourceRef) =>
                          handleAddToCart(item.course_id, item.thumbnail_url, sourceRef)
                        }
                        size={15}
                      />
                    )}
                  </View>
                </View>
              )
            }}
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
              }}
            >
              <View style={{ gap: 2 }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                  {t('wishlist.totalEstimated')}
                </Text>
                <Text
                  style={{
                    fontSize: 22,
                    fontWeight: '900',
                    color: colors.textPrimary,
                    fontVariant: ['tabular-nums'],
                    letterSpacing: -0.5,
                  }}
                >
                  {totalEstimatedAmount.toLocaleString(locale)} {currency}
                </Text>
              </View>
              {unownedItems.length > 0 ? (
                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2',
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#E11D48' }}>
                    {t('wishlist.unownedCount', { count: unownedItems.length })}
                  </Text>
                </View>
              ) : null}
            </View>

            {unownedItems.length === 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                }}
              >
                <CheckCircle2 size={17} color="#059669" />
                <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#059669' }}>
                  {t('wishlist.allEnrolled')}
                </Text>
              </View>
            ) : (
              <View ref={addAllButtonRef} collapsable={false}>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('wishlist.addAllToCart')}
                  onPress={handleAddAllToCart}
                  disabled={isAddingAll}
                  style={{
                    height: 56,
                    borderRadius: 28,
                    overflow: 'hidden',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    opacity: isAddingAll ? 0.6 : 1,
                  }}
                >
                  <GradientFill
                    colors={['#E11D48', '#7C3AED']}
                    direction="horizontal"
                    borderRadius={28}
                  />
                  {isAddingAll ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <ShoppingCart size={18} color="#FFFFFF" />
                      <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                        {t('wishlist.addAllToCart')}
                      </Text>
                    </>
                  )}
                </AnimatedPressable>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  )
}
