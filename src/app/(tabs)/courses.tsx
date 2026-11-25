// Màn hình danh mục khóa học hỗ trợ tìm kiếm, lọc và giao diện tối ưu chuyển đổi cho ứng dụng di động
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  FlatList,
  Image,
  StyleSheet,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import {
  Search,
  X,
  BookOpen,
  Star,
  Users,
  Award,
  AlertCircle,
  Heart,
  ShoppingCart,
  ArrowRight,
  Sparkles,
  Headphones,
  Flame,
  CheckCircle2,
  Play,
} from 'lucide-react-native'
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useQueryClient } from '@tanstack/react-query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cartService } from '@/features/cart/services/cart.service'
import type { Course } from '@/types/api.types'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { showToast } from '@/components/ui/feedback/feedback.service'

export default function CoursesScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const queryClient = useQueryClient()
  const { totalItems: wishlistCount, isInWishlist, toggleWishlist } = useWishlist(Boolean(user))
  const { isEnrolled } = useUserEnrollments(Boolean(user))
  const { data: cartData } = useCartQuery(Boolean(user))

  const cartCourseIds = useMemo(
    () => new Set((cartData?.items || []).map((item) => item.course_id)),
    [cartData],
  )

  const categories = useMemo(() => [
    { id: 'all', label: t('courses.catAll'), icon: Sparkles },
    { id: 'TOEIC_2_SKILLS', label: t('courses.cat2Skills'), icon: Headphones },
    { id: 'TOEIC_4_SKILLS', label: t('courses.cat4Skills'), icon: Award },
  ], [t])

  const queryParams = useMemo(() => {
    return {
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      search: searchQuery.trim() || undefined,
    }
  }, [selectedCategory, searchQuery])

  const { data: courses = [], isLoading, isError, refetch } = useAllCoursesQuery(queryParams)
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: cartKeys.all })])
    setRefreshing(false)
  }

  const handleQuickAddToCart = async (courseId?: string) => {
    if (!user) {
      router.push('/(auth)/login')
      return
    }
    if (!courseId) return

    if (cartCourseIds.has(courseId)) {
      showToast({
        type: 'info',
        message: t('courses.alreadyInCart', { defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn.' }),
      })
      return
    }

    try {
      await cartService.addToCart(courseId)
      await queryClient.invalidateQueries({ queryKey: cartKeys.all })
      showToast({
        type: 'success',
        message: t('courses.addedToCartMessage'),
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : ''
      const isAlreadyInCart =
        msg.toLowerCase().includes('đã có trong giỏ') ||
        msg.toLowerCase().includes('already in cart') ||
        msg.toLowerCase().includes('conflict')

      if (isAlreadyInCart) {
        await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        showToast({
          type: 'info',
          message: t('courses.alreadyInCart', { defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn.' }),
        })
      } else {
        showToast({
          type: 'error',
          message: msg || t('courses.addCartError'),
        })
      }
    }
  }

  const renderCourseCard = ({ item }: { item: Course }) => {
    const isFree = !item.price || item.price === 0
    const formattedPrice = item.price
      ? i18n.language === 'en'
        ? `${(item.price / 25000).toFixed(0)} USD`
        : `${item.price.toLocaleString('vi-VN')} ${t('common.currency')}`
      : t('courses.freeCourse')
    const formattedDiscount = item.discount_price
      ? i18n.language === 'en'
        ? `${(item.discount_price / 25000).toFixed(0)} USD`
        : `${item.discount_price.toLocaleString('vi-VN')} ${t('common.currency')}`
      : null

    const hasDiscount = Boolean(item.discount_price && item.price && item.discount_price < item.price)
    const discountPercent = hasDiscount && item.price && item.discount_price
      ? Math.round(((item.price - item.discount_price) / item.price) * 100)
      : 0

    const courseId = item._id
    const isWishlisted = courseId ? isInWishlist(courseId) : false
    const isOwned = Boolean(courseId && isEnrolled(courseId)) || Boolean(item.slug && isEnrolled(item.slug))
    const isInCart = Boolean(courseId && cartCourseIds.has(courseId))

    const handleNavigate = () => {
      if (courseId) {
        router.push({
          pathname: '/course/[courseId]',
          params: { courseId },
        })
      }
    }

    return (
      <View className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 mb-4 shadow-sm">
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={handleNavigate}
        >
          <View className="relative w-full bg-slate-900 overflow-hidden" style={{ aspectRatio: 16 / 9 }}>
            {item.thumbnail_url ? (
              <Image
                source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            ) : (
              <View className="w-full h-full bg-emerald-950 items-center justify-center">
                <BookOpen size={42} color="#34d399" opacity={0.7} />
              </View>
            )}

            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={`cardGrad-${item._id}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor="#000000" stopOpacity="0.1" />
                    <Stop offset="50%" stopColor="#000000" stopOpacity="0.05" />
                    <Stop offset="100%" stopColor="#000000" stopOpacity="0.8" />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#cardGrad-${item._id})`} />
              </Svg>
            </View>

            <View className="absolute top-3 left-3 right-3 flex-row items-center justify-between z-20">
              <View className="flex-row items-center gap-1.5">
                {item.is_bestseller ? (
                  <View className="flex-row items-center gap-1 bg-amber-500 px-2.5 py-1 rounded-full shadow-sm border border-amber-300/40">
                    <Flame size={11} color="#ffffff" />
                    <Text className="text-[10px] font-black text-white uppercase tracking-wider">
                      {t('courses.bestsellerBadge')}
                    </Text>
                  </View>
                ) : null}

                {hasDiscount && discountPercent > 0 ? (
                  <View className="bg-rose-500 px-2.5 py-1 rounded-full shadow-sm border border-rose-300/40">
                    <Text className="text-[10px] font-black text-white">
                      -{discountPercent}%
                    </Text>
                  </View>
                ) : null}
              </View>

              <AnimatedHeartButton
                isLiked={isWishlisted}
                onPress={() => {
                  if (!user) {
                    router.push('/(auth)/login')
                    return
                  }
                  if (courseId) toggleWishlist(courseId)
                }}
                size={15}
                activeColor={theme.colors.error}
                inactiveColor="#ffffff"
                className="w-8 h-8 rounded-full bg-black/45 items-center justify-center border border-white/25 shadow-xs z-20"
              />
            </View>

            <View className="absolute bottom-2.5 left-3 right-3 flex-row items-center justify-between z-20">
              {item.target_score ? (
                <View className="flex-row items-center gap-1 bg-black/60 px-2.5 py-1 rounded-xl border border-white/20">
                  <Award size={11} color="#fbbf24" />
                  <Text className="text-[11px] font-black text-white">
                    Target {item.target_score}+ TOEIC
                  </Text>
                </View>
              ) : <View />}

              <View className="bg-emerald-950/85 px-2 py-0.5 rounded-lg border border-emerald-400/30">
                <Text className="text-[9.5px] font-black text-emerald-300 uppercase tracking-wider">
                  {item.category === 'TOEIC_4_SKILLS' ? t('courses.cat4Skills') : t('courses.cat2Skills')}
                </Text>
              </View>
            </View>
          </View>

          <View className="p-3.5 pb-2">
            {item.skills && item.skills.length > 0 ? (
              <View className="flex-row flex-wrap items-center gap-1.5 mb-1.5">
                <View className="bg-slate-100 px-2 py-0.5 rounded">
                  <Text className="text-[9.5px] font-bold text-slate-600 tracking-wider uppercase">
                    {item.skills.join(' • ')}
                  </Text>
                </View>
              </View>
            ) : null}

            <Text className="text-[15.5px] font-black text-slate-900 leading-[21px] mb-1" numberOfLines={2}>
              {item.title}
            </Text>

            <Text className="text-xs text-slate-500 leading-relaxed mb-2.5" numberOfLines={2}>
              {item.description || t('courses.screenSubtitle')}
            </Text>

            <View className="flex-row items-center gap-2 mb-1 flex-wrap">
              <View className="flex-row items-center gap-1 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-lg">
                <Star size={11} color="#f59e0b" fill="#f59e0b" />
                <Text className="text-[10.5px] font-black text-amber-900">{item.rating_avg || 5}</Text>
                <Text className="text-[9.5px] text-amber-700">({item.rating_count || 0})</Text>
              </View>

              <View className="flex-row items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-lg">
                <BookOpen size={11} color="#64748b" />
                <Text className="text-[10px] font-bold text-slate-600">
                  {t('courses.lessonsCount', { count: item.total_lessons })}
                </Text>
              </View>

              <View className="flex-row items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-lg">
                <Users size={11} color="#64748b" />
                <Text className="text-[10px] font-medium text-slate-600">
                  {t('courses.studentsCount', { count: item.students_count || 0 })}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center justify-between px-3.5 py-3 border-t border-slate-100">
          {isOwned ? (
            <View className="flex-row items-center gap-1.5 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
              <CheckCircle2 size={13} color="#059669" />
              <Text className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">
                {t('courses.enrolled')}
              </Text>
            </View>
          ) : (
            <View>
              {formattedDiscount ? (
                <View className="flex-row items-center gap-1 mb-0.5">
                  <Text className="text-[11px] text-slate-400 line-through font-semibold">
                    {formattedPrice}
                  </Text>
                  {discountPercent > 0 ? (
                    <View className="bg-rose-50 border border-rose-200/80 px-1 py-0.2 rounded">
                      <Text className="text-[9px] font-black text-rose-600">
                        -{discountPercent}%
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
              <Text className={`text-[15px] font-black ${isFree ? 'text-emerald-600' : 'text-slate-900'}`}>
                {formattedDiscount || formattedPrice}
              </Text>
            </View>
          )}

          <View className="flex-row items-center gap-1.5">
            {!isOwned && !isFree ? (
              <AnimatedCartButton
                isInCart={isInCart}
                onPress={() => handleQuickAddToCart(courseId)}
                variant="icon"
                size={16}
                className="w-9 h-9 rounded-xl"
              />
            ) : null}

            <TouchableOpacity
              className={`${
                isOwned ? 'bg-emerald-600 active:bg-emerald-700' : 'bg-slate-900 active:bg-slate-800'
              } px-3.5 py-2 rounded-xl flex-row items-center gap-1.5 shadow-xs`}
              activeOpacity={0.88}
              onPress={handleNavigate}
            >
              <Text className="text-xs font-black text-white">
                {isOwned ? t('courses.studyNow') : isFree ? t('courses.enrollNow') : t('courses.exploreNow')}
              </Text>
              {isOwned ? (
                <Play size={11} color="#ffffff" fill="#ffffff" />
              ) : (
                <ArrowRight size={12} color="#ffffff" />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <View className="px-5 pt-3 pb-3 bg-surface border-b border-slate-100 shadow-xs">
        <View className="flex-row items-center justify-between mb-1">
          <View>
            <View className="flex-row items-center gap-1.5">
              <Text className="text-2xl font-black text-textPrimary tracking-tight">
                {t('courses.screenTitle')}
              </Text>
              <View className="bg-emerald-100 px-1.5 py-0.2 rounded-md border border-emerald-200">
                <Text className="text-[9px] font-black text-emerald-800 uppercase tracking-wider">
                  PRO
                </Text>
              </View>
            </View>
            <Text className="text-xs text-textTertiary mt-0.5">
              {t('courses.screenSubtitle')}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push(user ? '/wishlist' : '/(auth)/login')}
              className="w-10 h-10 rounded-2xl bg-surfaceSubtle items-center justify-center border border-slate-100 shadow-xs relative"
              activeOpacity={0.7}
            >
              <Heart size={18} color={theme.colors.textSecondary} />
              {wishlistCount > 0 ? (
                <View className="absolute -top-1 -right-1 bg-rose-500 min-w-[16px] h-4 rounded-full items-center justify-center px-1 shadow-xs">
                  <Text className="text-[9px] font-black text-white">{wishlistCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
              className="w-10 h-10 rounded-2xl bg-surfaceSubtle items-center justify-center border border-slate-100 shadow-xs relative"
              activeOpacity={0.7}
            >
              <ShoppingCart size={18} color={theme.colors.textSecondary} />
              {(cartData?.total_items || 0) > 0 ? (
                <View className="absolute -top-1 -right-1 bg-emerald-600 min-w-[16px] h-4 rounded-full items-center justify-center px-1 shadow-xs">
                  <Text className="text-[9px] font-black text-white">{cartData?.total_items}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <View
          className={`flex-row items-center rounded-2xl px-3.5 h-12 mt-3.5 mb-2.5 ${
            isSearchFocused
              ? 'bg-white border-2 border-primary shadow-sm'
              : 'bg-slate-100/85 border border-slate-200/80 shadow-2xs'
          }`}
        >
          <Search
            size={18}
            color={isSearchFocused ? theme.colors.primary : '#94a3b8'}
            strokeWidth={isSearchFocused ? 2.4 : 2}
            style={{ marginRight: 10 }}
          />
          <TextInput
            className="flex-1 text-[13.5px] text-textPrimary font-semibold py-0"
            placeholder={t('courses.searchPlaceholder')}
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery ? (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              className="w-6 h-6 rounded-full bg-slate-200/90 items-center justify-center active:bg-slate-300 ml-1"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={13} color="#475569" strokeWidth={2.5} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="py-1 gap-2">
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id
            const IconComp = cat.icon
            return (
              <TouchableOpacity
                key={cat.id}
                className={`px-3.5 py-1.5 rounded-2xl border flex-row items-center gap-1.5 ${
                  isSelected
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-slate-200/80'
                }`}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.8}
              >
                <IconComp
                  size={12}
                  color={isSelected ? '#ffffff' : '#64748b'}
                  strokeWidth={isSelected ? 2.5 : 2}
                />
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs font-semibold text-textSecondary mt-3">{t('courses.loadingCourses')}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertCircle size={44} color={theme.colors.error} />
          <Text className="text-sm font-bold text-error mt-3 mb-3">{t('courses.loadError')}</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-2xl shadow-xs" onPress={() => refetch()}>
            <Text className="text-xs font-bold text-white">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-28"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-16 bg-surface rounded-3xl border border-slate-100 p-6 mt-4">
              <BookOpen size={48} color={theme.colors.border} />
              <Text className="text-sm font-extrabold text-textSecondary mt-3">{t('common.noResults')}</Text>
              <Text className="text-xs text-textTertiary text-center mt-1">{t('common.tryAnotherSearch')}</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
