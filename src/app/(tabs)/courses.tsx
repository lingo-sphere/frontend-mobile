// Màn hình danh mục khóa học: header nền gradient nhẹ, tab gradient và chip danh mục có icon
import { type RefObject, useState, useMemo } from 'react'
import {
  View,
  type ViewInstance,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  FlatList,
  StyleSheet,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import {
  Search,
  X,
  BookOpen,
  AlertCircle,
  Compass,
  GraduationCap,
  LayoutGrid,
  Headphones,
  Layers,
  type LucideIcon,
} from 'lucide-react-native'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useQueryClient } from '@tanstack/react-query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { useAddToCartWithFly } from '@/features/cart/hooks/use.add.to.cart.with.fly'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { hasCourseAccessPrivileges } from '@/features/auth/lib/premium.status'
import { CourseCatalogCard } from '@/features/courses/components/course.catalog.card'
import { AnimatedHeaderCartButton } from '@/components/ui/animated.header.cart.button'
import { AnimatedHeaderWishlistButton } from '@/components/ui/animated.header.wishlist.button'
import type { Course } from '@/types/api.types'
import { useTheme } from '@/contexts/theme.context'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

export default function CoursesScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const user = useAuthStore((s) => s.user)

  // ?tab=my-courses (kèm at=timestamp) để màn khác mở thẳng tab "Khóa học của tôi"
  const params = useLocalSearchParams<{ tab?: string; at?: string }>()
  const requestedTab = params.tab === 'my-courses' ? 'my-courses' : params.tab === 'all' ? 'all' : null
  const [activeTab, setActiveTab] = useState<'all' | 'my-courses'>(requestedTab ?? 'all')
  const [handledTabRequest, setHandledTabRequest] = useState(params.at ?? null)
  if (requestedTab && params.at && params.at !== handledTabRequest) {
    setHandledTabRequest(params.at)
    setActiveTab(requestedTab)
  }
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [isSearchFocused, setIsSearchFocused] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const queryClient = useQueryClient()
  const { totalItems: wishlistCount, isInWishlist, toggleWishlist } = useWishlist(Boolean(user))
  const { isEnrolled } = useUserEnrollments(Boolean(user))
  const { data: cartData } = useCartQuery(Boolean(user))
  const { addToCartWithFly } = useAddToCartWithFly()

  const cartCourseIds = useMemo(
    () => new Set((cartData?.items || []).map((item) => item.course_id)),
    [cartData],
  )

  const categories = useMemo<Array<{ id: string; label: string; Icon: LucideIcon }>>(
    () => [
      { id: 'all', label: t('courses.catAll'), Icon: LayoutGrid },
      { id: 'TOEIC_2_SKILLS', label: isVi ? 'TOEIC 2 kỹ năng' : '2 Skills', Icon: Headphones },
      { id: 'TOEIC_4_SKILLS', label: isVi ? 'TOEIC 4 kỹ năng' : '4 Skills', Icon: Layers },
    ],
    [t, isVi],
  )

  const gradFrom = colors.primary
  const gradTo = isDark ? '#7C3AED' : '#8B5CF6'

  const queryParams = useMemo(
    () => ({
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      search: searchQuery.trim() || undefined,
    }),
    [selectedCategory, searchQuery],
  )

  const { data: courses = [], isLoading, isError, refetch } = useAllCoursesQuery(queryParams)

  const isOwnedCourse = useMemo(
    () => (c: { _id: string; slug?: string }) =>
      isEnrolled(c._id) || (c.slug ? isEnrolled(c.slug) : false),
    [isEnrolled],
  )

  // Số khóa đã mua bị ẩn khỏi tab Khám phá (đã chuyển sang tab Khóa học của tôi)
  const hiddenOwnedCount = useMemo(
    () => (user ? courses.filter((c) => isOwnedCourse(c)).length : 0),
    [courses, user, isOwnedCourse],
  )

  const displayedCourses = useMemo(() => {
    if (activeTab !== 'my-courses') {
      // Khám phá chỉ hiện khóa chưa mua; khóa đã mua nằm ở tab Khóa học của tôi
      return user ? courses.filter((c) => !isOwnedCourse(c)) : courses
    }
    if (!user) return []
    const hasVip = hasCourseAccessPrivileges(user)
    return courses.filter(
      (c) =>
        hasVip ||
        isEnrolled(c._id) ||
        (c.slug ? isEnrolled(c.slug) : false),
    )
  }, [activeTab, courses, user, isEnrolled, isOwnedCourse])

  const onRefresh = async () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    await Promise.all([refetch(), queryClient.invalidateQueries({ queryKey: cartKeys.all })])
    setRefreshing(false)
  }

  const handleQuickAddToCart = async (
    course: Course,
    sourceRef: RefObject<ViewInstance | null>,
  ): Promise<boolean> => {
    const courseId = course._id
    if (!courseId) return false

    return addToCartWithFly({
      courseId,
      thumbnailUrl: course.thumbnail_url,
      sourceRef,
      isInCart: cartCourseIds.has(courseId),
      onRequireAuth: () => router.push('/(auth)/login'),
      onAlreadyInCart: () => {
        showToast({
          type: 'info',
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
          message: msg || t('courses.addCartError'),
        })
      },
    })
  }

  const renderCourseCard = ({ item }: { item: Course }) => {
    const courseId = item._id
    const isWishlisted = courseId ? isInWishlist(courseId) : false
    const isOwned =
      Boolean(courseId && isEnrolled(courseId)) || Boolean(item.slug && isEnrolled(item.slug))
    const isInCart = Boolean(courseId && cartCourseIds.has(courseId))

    return (
      <CourseCatalogCard
        course={item}
        isWishlisted={isWishlisted}
        isOwned={isOwned}
        isInCart={isInCart}
        enableFlyToWishlist={Boolean(user)}
        onNavigate={() => {
          if (courseId) {
            router.push({
              pathname: '/course/[courseId]',
              params: { courseId },
            })
          }
        }}
        onToggleWishlist={() => {
          if (!user) {
            router.push('/(auth)/login')
            return
          }
          if (courseId) toggleWishlist(courseId)
        }}
        onQuickAddToCart={(sourceRef) => handleQuickAddToCart(item, sourceRef)}
      />
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        {/* Nền gradient rất nhẹ phía sau header */}
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          <Defs>
            <LinearGradient id="coursesHeaderWash" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={gradTo} stopOpacity={isDark ? 0.18 : 0.1} />
              <Stop offset="100%" stopColor={gradFrom} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#coursesHeaderWash)" />
        </Svg>

        <View style={styles.headerTopRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.screenTitle, { color: colors.textPrimary }]} numberOfLines={1}>
              {t('courses.screenTitle')}
            </Text>
            <Text style={[styles.screenSubtitle, { color: colors.textTertiary }]} numberOfLines={1}>
              {isLoading
                ? isVi
                  ? 'Đang tải khóa học...'
                  : 'Loading courses...'
                : isVi
                  ? `${displayedCourses.length} khóa học ${activeTab === 'my-courses' ? 'của bạn' : 'đang chờ bạn khám phá'}`
                  : `${displayedCourses.length} ${activeTab === 'my-courses' ? 'courses you own' : 'courses to explore'}`}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <AnimatedHeaderWishlistButton
              count={wishlistCount}
              onPress={() => router.push(user ? '/wishlist' : '/(auth)/login')}
              iconSize={18}
              accessibilityLabel={t('wishlist.title')}
            />

            <AnimatedHeaderCartButton
              count={cartData?.total_items || 0}
              onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
              variant="elevated"
              iconSize={18}
              iconColor={isDark ? '#A5B4FC' : colors.primary}
              badgeColor={colors.primary}
              accessibilityLabel={t('cart.title')}
            />
          </View>
        </View>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.surface,
              borderColor: isSearchFocused ? colors.primary : isDark ? colors.border : 'transparent',
              shadowOpacity: isDark ? 0 : isSearchFocused ? 0.14 : 0.06,
              shadowColor: isSearchFocused ? colors.primary : '#1E293B',
            },
          ]}
        >
          <View
            style={[
              styles.searchIconTile,
              { backgroundColor: isSearchFocused ? colors.primarySoft : colors.surfaceSubtle },
            ]}
          >
            <Search size={15} color={isSearchFocused ? colors.primary : colors.textTertiary} strokeWidth={2.4} />
          </View>
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder={t('courses.searchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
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
              style={[styles.clearBtn, { backgroundColor: colors.surfaceSubtle }]}
              hitSlop={10}
            >
              <X size={13} color={colors.textSecondary} strokeWidth={2.4} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View
          style={[
            styles.segmentBar,
            {
              backgroundColor: isDark ? colors.surfaceSubtle : 'rgba(226, 232, 240, 0.7)',
            },
          ]}
        >
          {(['all', 'my-courses'] as const).map((tabKey) => {
            const active = activeTab === tabKey
            const TabIcon = tabKey === 'all' ? Compass : GraduationCap
            return (
              <TouchableOpacity
                key={tabKey}
                onPress={() => setActiveTab(tabKey)}
                activeOpacity={0.85}
                style={[styles.segmentItem, active && [styles.segmentItemActive, { shadowColor: gradFrom }]]}
              >
                {active ? (
                  <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Defs>
                      <LinearGradient id={`seg-${tabKey}`} x1="0%" y1="0%" x2="100%" y2="0%">
                        <Stop offset="0%" stopColor={gradFrom} />
                        <Stop offset="100%" stopColor={gradTo} />
                      </LinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" rx={11} ry={11} fill={`url(#seg-${tabKey})`} />
                  </Svg>
                ) : null}
                <TabIcon size={14} color={active ? '#ffffff' : colors.textTertiary} strokeWidth={2.4} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: active ? '800' : '700',
                    color: active ? '#ffffff' : colors.textSecondary,
                  }}
                  numberOfLines={1}
                >
                  {tabKey === 'all'
                    ? isVi
                      ? 'Khám phá'
                      : 'Explore'
                    : t('courses.myCoursesTab', { defaultValue: 'Khóa học của tôi' })}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {categories.map((cat) => {
            const selected = selectedCategory === cat.id
            const ChipIcon = cat.Icon
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.82}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? colors.primarySoft : colors.surface,
                    borderColor: selected ? colors.primary : isDark ? colors.border : '#E8ECF2',
                  },
                ]}
              >
                <ChipIcon size={13} color={selected ? colors.primary : colors.textTertiary} strokeWidth={2.4} />
                <Text
                  style={[
                    styles.filterChipText,
                    { color: selected ? colors.primary : colors.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {[0, 1, 2].map((skeletonIdx) => (
            <View
              key={`course-skeleton-${skeletonIdx}`}
              style={{
                backgroundColor: colors.surface,
                borderRadius: 24,
                borderCurve: 'continuous',
                borderWidth: 1,
                borderColor: isDark ? colors.border : 'transparent',
                padding: 8,
                gap: 10,
                marginBottom: 16,
              }}
            >
              <AnimatedSkeleton height={176} borderRadius={18} />
              <View style={{ paddingHorizontal: 8, gap: 9 }}>
                <AnimatedSkeleton width="86%" height={17} borderRadius={6} />
                <AnimatedSkeleton width="64%" height={12} borderRadius={6} />
                <View className="flex-row gap-1.5">
                  <AnimatedSkeleton width={58} height={22} borderRadius={8} />
                  <AnimatedSkeleton width={74} height={22} borderRadius={8} />
                  <AnimatedSkeleton width={80} height={22} borderRadius={8} />
                </View>
                <View className="flex-row items-center justify-between pt-2 pb-1">
                  <AnimatedSkeleton width={96} height={22} borderRadius={8} />
                  <AnimatedSkeleton width={128} height={42} borderRadius={14} />
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : isError ? (
        <View style={styles.stateContainer}>
          <AlertCircle size={40} color={colors.error} strokeWidth={1.8} />
          <Text style={[styles.errorText, { color: colors.textPrimary }]}>{t('courses.loadError')}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={() => refetch()}
            activeOpacity={0.85}
          >
            <Text style={styles.retryButtonText}>{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={displayedCourses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <BookOpen size={36} color={colors.textTertiary} strokeWidth={1.6} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {activeTab === 'my-courses'
                  ? isVi
                    ? 'Bạn chưa đăng ký khóa học nào'
                    : 'No enrolled courses yet'
                  : hiddenOwnedCount > 0 && hiddenOwnedCount === courses.length
                    ? isVi
                      ? 'Bạn đã sở hữu tất cả khóa học'
                      : 'You own every course here'
                    : t('common.noResults')}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {activeTab === 'my-courses'
                  ? isVi
                    ? 'Chuyển sang tab Khám phá để chọn khóa học phù hợp với mục tiêu của bạn.'
                    : 'Switch to Explore to find a course matching your goal.'
                  : hiddenOwnedCount > 0 && hiddenOwnedCount === courses.length
                    ? isVi
                      ? 'Các khóa học đã mua nằm trong tab Khóa học của tôi.'
                      : 'Your purchased courses are in the My courses tab.'
                    : t('common.tryAnotherSearch')}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 12,
  },
  headerTopRow: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  screenSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    paddingLeft: 6,
    paddingRight: 12,
    height: 48,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
    elevation: 2,
  },
  searchIconTile: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    paddingVertical: 0,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  segmentBar: {
    flexDirection: 'row',
    borderRadius: 14,
    borderCurve: 'continuous',
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentItemActive: {
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 1,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 28,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 14,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  retryButtonText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 12,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
})
