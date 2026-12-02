// Màn hình danh mục khóa học hỗ trợ tìm kiếm, lọc và giao diện hiện đại cho ứng dụng di động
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
  StyleSheet,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import {
  Search,
  X,
  BookOpen,
  Award,
  AlertCircle,
  Heart,
  ShoppingCart,
  Sparkles,
  Headphones,
} from 'lucide-react-native'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useQueryClient } from '@tanstack/react-query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cartService } from '@/features/cart/services/cart.service'
import { CourseCatalogCard } from '@/features/courses/components/course.catalog.card'
import type { Course } from '@/types/api.types'
import { useTheme } from '@/contexts/theme.context'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function CoursesScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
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

  const categories = useMemo(
    () => [
      { id: 'all', label: t('courses.catAll'), icon: Sparkles },
      { id: 'TOEIC_2_SKILLS', label: t('courses.cat2Skills'), icon: Headphones },
      { id: 'TOEIC_4_SKILLS', label: t('courses.cat4Skills'), icon: Award },
    ],
    [t],
  )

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
    useFloatingActionsStore.getState().restoreAll()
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
        message: t('courses.alreadyInCart', {
          defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn.',
        }),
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
          message: t('courses.alreadyInCart', {
            defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn.',
          }),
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
        onQuickAddToCart={() => handleQuickAddToCart(courseId)}
      />
    )
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.surface,
            borderBottomColor: isDark ? colors.border : '#EDF2F7',
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.titleBlock}>
            <View style={styles.titleLine}>
              <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>
                {t('courses.screenTitle')}
              </Text>
              <View style={styles.proPill}>
                <Text style={styles.proPillText}>PRO</Text>
              </View>
            </View>
            <Text style={[styles.screenSubtitle, { color: colors.textTertiary }]}>
              {t('courses.screenSubtitle')}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => router.push(user ? '/wishlist' : '/(auth)/login')}
              style={[
                styles.headerIconBtn,
                {
                  backgroundColor: isDark ? colors.surfaceSubtle : '#F8FAFC',
                  borderColor: isDark ? colors.border : '#E2E8F0',
                },
              ]}
              activeOpacity={0.75}
            >
              <Heart size={18} color={colors.textSecondary} strokeWidth={2.1} />
              {wishlistCount > 0 ? (
                <View style={[styles.badge, styles.wishlistBadge]}>
                  <Text style={styles.badgeText}>{wishlistCount}</Text>
                </View>
              ) : null}
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
              style={[
                styles.headerIconBtn,
                {
                  backgroundColor: isDark ? colors.surfaceSubtle : '#EEF2FF',
                  borderColor: isDark ? colors.border : '#C7D2FE',
                },
              ]}
              activeOpacity={0.75}
            >
              <ShoppingCart size={18} color={colors.primary} strokeWidth={2.2} />
              {(cartData?.total_items || 0) > 0 ? (
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.badgeText}>{cartData?.total_items}</Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: isSearchFocused
                ? colors.surface
                : isDark
                  ? colors.surfaceSubtle
                  : '#F1F5F9',
              borderColor: isSearchFocused
                ? colors.primary
                : isDark
                  ? colors.border
                  : '#E2E8F0',
              borderWidth: isSearchFocused ? 1.8 : 1,
            },
          ]}
        >
          <Search
            size={18}
            color={isSearchFocused ? colors.primary : '#94A3B8'}
            strokeWidth={isSearchFocused ? 2.4 : 2}
            style={styles.searchIcon}
          />
          <TextInput
            style={[styles.searchInput, { color: colors.textPrimary }]}
            placeholder={t('courses.searchPlaceholder')}
            placeholderTextColor="#94A3B8"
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
              style={styles.clearBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <X size={13} color="#475569" strokeWidth={2.5} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id
            const IconComp = cat.icon
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.filterChip,
                  isSelected
                    ? {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                        shadowColor: colors.primary,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: 0.24,
                        shadowRadius: 6,
                        elevation: 3,
                      }
                    : {
                        backgroundColor: isDark ? colors.surfaceSubtle : '#F8FAFC',
                        borderColor: isDark ? colors.border : '#E2E8F0',
                      },
                ]}
                onPress={() => setSelectedCategory(cat.id)}
                activeOpacity={0.82}
              >
                <IconComp
                  size={13}
                  color={isSelected ? '#ffffff' : colors.textSecondary}
                  strokeWidth={isSelected ? 2.5 : 2}
                />
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? '#ffffff' : colors.textSecondary },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.stateContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {t('courses.loadingCourses')}
          </Text>
        </View>
      ) : isError ? (
        <View style={styles.stateContainer}>
          <AlertCircle size={44} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{t('courses.loadError')}</Text>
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
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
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
                  borderColor: isDark ? colors.border : '#EDF2F7',
                },
              ]}
            >
              <BookOpen size={46} color={colors.border} />
              <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
                {t('common.noResults')}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textTertiary }]}>
                {t('common.tryAnotherSearch')}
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
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  proPill: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  proPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#2B35CE',
    letterSpacing: 0.6,
  },
  screenSubtitle: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1.2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  wishlistBadge: {
    backgroundColor: '#F43F5E',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#ffffff',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    marginTop: 14,
    marginBottom: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    paddingVertical: 0,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  filterScroll: {
    paddingVertical: 3,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 112,
  },
  stateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  loadingText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 14,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 14,
  },
  retryButtonText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
  },
})
