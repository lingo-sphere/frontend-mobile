// Màn hình danh mục khóa học hỗ trợ tìm kiếm và lọc theo danh mục cho ứng dụng di động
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
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Search, X, BookOpen, Star, Users, Award, AlertCircle, Heart, ShoppingCart } from 'lucide-react-native'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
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
  const { isInWishlist, toggleWishlist } = useWishlist()
  const { isEnrolled } = useUserEnrollments()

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
    const isWishlisted = courseId ? isInWishlist(courseId) : false
    const isOwned = Boolean(courseId && isEnrolled(courseId)) || Boolean(item.slug && isEnrolled(item.slug))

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
        className="bg-surface rounded-xl p-4 border border-border mb-4"
        activeOpacity={0.85}
        onPress={handleNavigate}
      >
        <View className="flex-row justify-between items-center mb-2">
          <View className="bg-primarySoft px-2 py-0.5 rounded-sm">
            <Text className="text-[11px] font-bold text-primary">{item.category || 'TOEIC'}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            {item.target_score ? (
              <View className="flex-row items-center gap-1">
                <Award size={12} color={theme.colors.primary} />
                <Text className="text-[11px] font-semibold text-primary">Mục tiêu {item.target_score}+</Text>
              </View>
            ) : null}
            <TouchableOpacity
              onPress={() => {
                if (courseId) toggleWishlist(courseId)
              }}
              className="p-1"
              activeOpacity={0.7}
            >
              <Heart
                size={16}
                color={isWishlisted ? theme.colors.error : theme.colors.textTertiary}
                fill={isWishlisted ? theme.colors.error : 'transparent'}
              />
            </TouchableOpacity>
          </View>
        </View>

        <Text className="text-base font-bold text-textPrimary leading-[22px] mb-1" numberOfLines={2}>
          {item.title}
        </Text>
        <Text className="text-[13px] text-textSecondary leading-[18px] mb-2.5" numberOfLines={2}>
          {item.description || 'Chương trình học bám sát cấu trúc đề thi thực tế'}
        </Text>

        <View className="flex-row items-center gap-4 mb-3">
          <View className="flex-row items-center gap-1">
            <BookOpen size={14} color={theme.colors.textTertiary} />
            <Text className="text-xs text-textTertiary">{item.total_lessons} bài học</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Star size={14} color="#f59e0b" />
            <Text className="text-xs text-textTertiary">{item.rating_avg || 5} ({item.rating_count || 0})</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Users size={14} color={theme.colors.textTertiary} />
            <Text className="text-xs text-textTertiary">{item.students_count || 0}</Text>
          </View>
        </View>

        <View className="flex-row justify-between items-center border-t border-surfaceSubtle pt-2.5">
          {isOwned ? (
            <View className="bg-successSoft px-2.5 py-1 rounded-md">
              <Text className="text-xs font-bold text-success">Đã sở hữu</Text>
            </View>
          ) : (
            <View className="flex-row items-baseline gap-1.5">
              <Text className={`text-base font-bold ${isFree ? 'text-success' : 'text-primary'}`}>
                {formattedDiscount || formattedPrice}
              </Text>
              {formattedDiscount && (
                <Text className="text-xs text-textTertiary line-through">{formattedPrice}</Text>
              )}
            </View>
          )}
          <TouchableOpacity
            className={`${isOwned ? 'bg-success' : 'bg-primary'} px-3.5 py-1.5 rounded-lg`}
            activeOpacity={0.8}
            onPress={handleNavigate}
          >
            <Text className="text-[13px] font-semibold text-primaryForeground">
              {isOwned ? 'Vào học' : isFree ? 'Học ngay' : 'Xem chi tiết'}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-6 pt-4 bg-surface border-b border-border">
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-[22px] font-bold text-textPrimary">Khóa học LingoSphere</Text>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/wishlist')}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
              activeOpacity={0.7}
            >
              <Heart size={18} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/cart')}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
              activeOpacity={0.7}
            >
              <ShoppingCart size={18} color={theme.colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>
        <Text className="text-[13px] text-textSecondary mb-4">Lộ trình bài giảng chuẩn hóa từ cơ bản đến 900+ TOEIC</Text>

        <View className="flex-row items-center bg-surfaceSubtle rounded-lg border border-border px-4 h-11 mb-2">
          <Search size={18} color={theme.colors.textTertiary} className="mr-2" />
          <TextInput
            className="flex-1 text-sm text-textPrimary"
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

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="py-1 gap-2">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id
            return (
              <TouchableOpacity
                key={cat.id}
                className={`px-3.5 py-1.5 rounded-full border ${
                  isSelected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  className={`text-[13px] font-semibold ${
                    isSelected ? 'text-primaryForeground' : 'text-textSecondary'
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
          <Text className="text-sm text-textSecondary mt-2.5">Đang tải danh sách khóa học...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertCircle size={36} color={theme.colors.error} />
          <Text className="text-base font-semibold text-error mt-2 mb-3">Không thể tải khóa học</Text>
          <TouchableOpacity className="bg-primary px-4 py-2 rounded-lg" onPress={() => refetch()}>
            <Text className="text-[13px] font-semibold text-primaryForeground">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          contentContainerClassName="p-6 pb-12"
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-10">
              <BookOpen size={48} color={theme.colors.border} />
              <Text className="text-base font-semibold text-textSecondary mt-3">Không tìm thấy khóa học phù hợp</Text>
              <Text className="text-[13px] text-textTertiary text-center mt-1">Hãy thử tìm kiếm với từ khóa khác hoặc danh mục khác</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
