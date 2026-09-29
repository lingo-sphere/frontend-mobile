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
import { Search, X, BookOpen, Star, Users, Award, AlertCircle, Heart, ShoppingCart, ArrowRight } from 'lucide-react-native'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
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
  const user = useAuthStore((s) => s.user)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const { isInWishlist, toggleWishlist } = useWishlist(Boolean(user))
  const { isEnrolled } = useUserEnrollments(Boolean(user))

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
        className="bg-surface rounded-3xl p-5 border border-border mb-4 shadow-sm"
        activeOpacity={0.88}
        onPress={handleNavigate}
      >
        <View className="flex-row justify-between items-center mb-3">
          <View className="flex-row items-center gap-2">
            <View className="bg-primarySoft px-2.5 py-1 rounded-lg">
              <Text className="text-[11px] font-extrabold text-primary">{item.category || 'TOEIC'}</Text>
            </View>
            {item.target_score ? (
              <View className="flex-row items-center gap-1 bg-[#ecfdf5] border border-[#bbf7d0] px-2 py-0.5 rounded-full">
                <Award size={12} color="#059669" />
                <Text className="text-[10px] font-bold text-[#059669]">Mục tiêu {item.target_score}+</Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => {
              if (!user) {
                router.push('/login')
                return
              }
              if (courseId) toggleWishlist(courseId)
            }}
            className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-borderLight"
            activeOpacity={0.7}
          >
            <Heart
              size={15}
              color={isWishlisted ? theme.colors.error : theme.colors.textTertiary}
              fill={isWishlisted ? theme.colors.error : 'transparent'}
            />
          </TouchableOpacity>
        </View>

        <Text className="text-base font-extrabold text-textPrimary leading-6 mb-1.5" numberOfLines={2}>
          {item.title}
        </Text>
        <Text className="text-xs text-textSecondary leading-5 mb-3.5" numberOfLines={2}>
          {item.description || 'Chương trình học bám sát cấu trúc đề thi thực tế'}
        </Text>

        <View className="flex-row items-center gap-3 mb-4">
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-1 rounded-md">
            <BookOpen size={12} color={theme.colors.textSecondary} />
            <Text className="text-[11px] font-medium text-textSecondary">{item.total_lessons} bài học</Text>
          </View>
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-1 rounded-md">
            <Star size={12} color="#f59e0b" fill="#f59e0b" />
            <Text className="text-[11px] font-bold text-textPrimary">{item.rating_avg || 5}</Text>
            <Text className="text-[10px] text-textTertiary">({item.rating_count || 0})</Text>
          </View>
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-1 rounded-md">
            <Users size={12} color={theme.colors.textSecondary} />
            <Text className="text-[11px] font-medium text-textSecondary">{item.students_count || 0} học viên</Text>
          </View>
        </View>

        <View className="flex-row justify-between items-center border-t border-surfaceSubtle pt-3">
          {isOwned ? (
            <View className="bg-successSoft border border-[#bbf7d0] px-3 py-1.5 rounded-xl">
              <Text className="text-xs font-extrabold text-success">Đã sở hữu</Text>
            </View>
          ) : (
            <View className="flex-row items-baseline gap-1.5">
              <Text className={`text-base font-black ${isFree ? 'text-success' : 'text-primary'}`}>
                {formattedDiscount || formattedPrice}
              </Text>
              {formattedDiscount && (
                <Text className="text-xs text-textTertiary line-through">{formattedPrice}</Text>
              )}
            </View>
          )}

          <TouchableOpacity
            className={`${isOwned ? 'bg-success' : 'bg-primary'} px-4 py-2.5 rounded-xl flex-row items-center gap-1 shadow-xs`}
            activeOpacity={0.85}
            onPress={handleNavigate}
          >
            <Text className="text-xs font-bold text-primaryForeground">
              {isOwned ? 'Vào học' : isFree ? 'Học ngay' : 'Chi tiết'}
            </Text>
            <ArrowRight size={13} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-3 pb-3 bg-surface border-b border-border shadow-xs">
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-xl font-extrabold text-textPrimary">Khóa học LingoSphere</Text>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push(user ? '/wishlist' : '/login')}
              className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border shadow-xs"
              activeOpacity={0.7}
            >
              <Heart size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(user ? '/cart' : '/login')}
              className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border shadow-xs"
              activeOpacity={0.7}
            >
              <ShoppingCart size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
        <Text className="text-xs text-textTertiary mb-3">Lộ trình bài giảng chuẩn hóa từ cơ bản đến 900+ TOEIC</Text>

        <View className="flex-row items-center bg-surfaceSubtle rounded-2xl border border-border px-3.5 h-11 mb-2.5">
          <Search size={18} color={theme.colors.textTertiary} className="mr-2" />
          <TextInput
            className="flex-1 text-xs text-textPrimary font-medium"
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
                className={`px-4 py-2 rounded-full border ${
                  isSelected ? 'bg-primary border-primary shadow-xs' : 'bg-surfaceSubtle border-borderLight'
                }`}
                onPress={() => setSelectedCategory(cat.id)}
              >
                <Text
                  className={`text-xs font-bold ${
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
          <Text className="text-xs font-medium text-textSecondary mt-3">Đang tải danh sách khóa học...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertCircle size={40} color={theme.colors.error} />
          <Text className="text-sm font-bold text-error mt-3 mb-3">Không thể tải danh sách khóa học</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-xl shadow-xs" onPress={() => refetch()}>
            <Text className="text-xs font-bold text-primaryForeground">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          contentContainerClassName="p-5 pb-12"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-12 bg-surface rounded-3xl border border-border p-6 mt-4">
              <BookOpen size={48} color={theme.colors.border} />
              <Text className="text-sm font-bold text-textSecondary mt-3">Không tìm thấy khóa học phù hợp</Text>
              <Text className="text-xs text-textTertiary text-center mt-1">Hãy thử tìm kiếm với từ khóa khác hoặc chuyển danh mục khác</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
