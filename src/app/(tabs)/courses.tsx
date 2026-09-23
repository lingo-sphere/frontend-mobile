// Màn hình danh mục khóa học hỗ trợ tìm kiếm và lọc theo danh mục cho ứng dụng di động
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  FlatList,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Search, X, BookOpen, Star, Users, Award, AlertCircle } from 'lucide-react-native'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import type { Course } from '@/types/api.types'
import { theme } from '@/styles/theme'

const CATEGORIES = [
  { id: 'all', label: 'Tất cả' },
  { id: 'TOEIC', label: 'Luyện thi TOEIC' },
  { id: 'COMMUNICATION', label: 'Giao tiếp' },
  { id: 'GRAMMAR', label: 'Ngữ pháp' },
  { id: 'VOCABULARY', label: 'Từ vựng' },
]

export default function CoursesScreen() {
  const router = useRouter()
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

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
    await refetch()
    setRefreshing(false)
  }

  const renderCourseCard = ({ item }: { item: Course }) => {
    const isFree = !item.price || item.price === 0
    const formattedPrice = item.price ? item.price.toLocaleString('vi-VN') + ' đ' : 'Miễn phí'
    const formattedDiscount = item.discount_price ? item.discount_price.toLocaleString('vi-VN') + ' đ' : null
    const courseId = item._id || item.id

    const handleNavigate = () => {
      if (courseId) {
        router.push({
          pathname: '/course/[courseId]',
          params: { courseId },
        })
      }
    }

    return (
      <TouchableOpacity
        style={styles.cardContainer}
        activeOpacity={0.85}
        onPress={handleNavigate}
      >
        <View style={styles.cardHeader}>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>{item.category || 'TOEIC'}</Text>
          </View>
          {item.target_score ? (
            <View style={styles.scoreBadge}>
              <Award size={12} color={theme.colors.primary} />
              <Text style={styles.scoreBadgeText}>Mục tiêu {item.target_score}+</Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardDesc} numberOfLines={2}>
          {item.description || 'Chương trình học bám sát cấu trúc đề thi thực tế'}
        </Text>

        <View style={styles.cardMetaRow}>
          <View style={styles.metaItem}>
            <BookOpen size={14} color={theme.colors.textTertiary} />
            <Text style={styles.metaText}>{item.total_lessons} bài học</Text>
          </View>
          <View style={styles.metaItem}>
            <Star size={14} color="#f59e0b" />
            <Text style={styles.metaText}>{item.rating_avg || 5} ({item.rating_count || 0})</Text>
          </View>
          <View style={styles.metaItem}>
            <Users size={14} color={theme.colors.textTertiary} />
            <Text style={styles.metaText}>{item.students_count || 0}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.priceContainer}>
            <Text style={[styles.priceText, isFree && styles.freePriceText]}>
              {formattedDiscount || formattedPrice}
            </Text>
            {formattedDiscount && (
              <Text style={styles.originalPriceText}>{formattedPrice}</Text>
            )}
          </View>
          <TouchableOpacity
            style={styles.enrollButton}
            activeOpacity={0.8}
            onPress={handleNavigate}
          >
            <Text style={styles.enrollButtonText}>{isFree ? 'Học ngay' : 'Xem chi tiết'}</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Khóa học LingoSphere</Text>
        <Text style={styles.pageSubtitle}>Lộ trình bài giảng chuẩn hóa từ cơ bản đến 900+ TOEIC</Text>

        <View style={styles.searchWrapper}>
          <Search size={18} color={theme.colors.textTertiary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm tên khóa học, kỹ năng..."
            placeholderTextColor={theme.colors.textDisabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryPill, isSelected && styles.categoryPillActive]}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text style={[styles.categoryPillText, isSelected && styles.categoryPillTextActive]}>
                  {cat.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải danh sách khóa học...</Text>
        </View>
      ) : isError ? (
        <View style={styles.centerContainer}>
          <AlertCircle size={36} color={theme.colors.error} />
          <Text style={styles.errorTitle}>Không thể tải khóa học</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <BookOpen size={48} color={theme.colors.border} />
              <Text style={styles.emptyTitle}>Không tìm thấy khóa học phù hợp</Text>
              <Text style={styles.emptySubtitle}>Hãy thử tìm kiếm với từ khóa khác hoặc danh mục khác</Text>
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
    backgroundColor: theme.colors.background,
  },
  header: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
    marginBottom: theme.spacing.md,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    height: 44,
    marginBottom: theme.spacing.sm,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  categoryScroll: {
    paddingVertical: theme.spacing.xs,
    gap: 8,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  categoryPillTextActive: {
    color: theme.colors.primaryForeground,
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  cardContainer: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    lineHeight: 22,
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: theme.colors.surfaceSubtle,
    paddingTop: 10,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  priceText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  freePriceText: {
    color: theme.colors.success,
  },
  originalPriceText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    textDecorationLine: 'line-through',
  },
  enrollButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.md,
  },
  enrollButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primaryForeground,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 10,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.error,
    marginTop: 8,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primaryForeground,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginTop: 4,
  },
})
