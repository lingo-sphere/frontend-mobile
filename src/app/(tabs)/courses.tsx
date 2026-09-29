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
  Image,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Search, X, BookOpen, Star, Users, Award, AlertCircle, Heart, ShoppingCart, ArrowRight, Sparkles } from 'lucide-react-native'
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
        className="bg-surface rounded-3xl overflow-hidden border border-border/80 mb-5 shadow-xs"
        activeOpacity={0.92}
        onPress={handleNavigate}
      >
        <View className="relative w-full h-36 bg-[#0f4e48] justify-between p-3.5">
          {item.thumbnail_url ? (
            <Image
              source={{ uri: item.thumbnail_url }}
              className="absolute inset-0 w-full h-full"
              resizeMode="cover"
            />
          ) : (
            <View className="absolute inset-0 bg-[#0f4e48] items-center justify-center opacity-90">
              <BookOpen size={48} color="#22a094" opacity={0.3} />
            </View>
          )}

          <View className="flex-row justify-between items-center w-full z-10">
            <View className="flex-row items-center gap-1.5">
              <View className="bg-black/60 px-3 py-1 rounded-full border border-white/20">
                <Text className="text-[10px] font-black text-white tracking-wider uppercase">
                  {item.category || 'TOEIC'}
                </Text>
              </View>
              {item.target_score ? (
                <View className="flex-row items-center gap-1 bg-[#10b981] px-2.5 py-1 rounded-full shadow-xs">
                  <Award size={11} color="#ffffff" />
                  <Text className="text-[10px] font-black text-white">{item.target_score}+</Text>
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
              className="w-9 h-9 rounded-full bg-black/50 items-center justify-center border border-white/20 shadow-xs"
              activeOpacity={0.7}
            >
              <Heart
                size={16}
                color={isWishlisted ? theme.colors.error : '#ffffff'}
                fill={isWishlisted ? theme.colors.error : 'transparent'}
              />
            </TouchableOpacity>
          </View>

          <View className="z-10 flex-row items-center gap-2">
            {item.skills && item.skills.length > 0 ? (
              <View className="bg-black/50 px-2.5 py-0.5 rounded-md border border-white/10">
                <Text className="text-[9px] font-bold text-white/90">
                  {item.skills.join(' • ')}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View className="p-4 pt-3.5">
          <Text className="text-base font-black text-textPrimary leading-6 mb-1.5" numberOfLines={2}>
            {item.title}
          </Text>
          <Text className="text-xs text-textSecondary leading-5 mb-3.5" numberOfLines={2}>
            {item.description || 'Chương trình học bám sát cấu trúc đề thi thực tế chuẩn ETS'}
          </Text>

          <View className="flex-row items-center gap-3 mb-4">
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-lg">
              <BookOpen size={12} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textSecondary">{item.total_lessons} bài học</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-lg">
              <Star size={12} color="#f59e0b" fill="#f59e0b" />
              <Text className="text-[11px] font-black text-textPrimary">{item.rating_avg || 5}</Text>
              <Text className="text-[10px] text-textTertiary">({item.rating_count || 0})</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-lg">
              <Users size={12} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-medium text-textSecondary">{item.students_count || 0} học viên</Text>
            </View>
          </View>

          <View className="flex-row justify-between items-center pt-3 border-t border-surfaceSubtle">
            {isOwned ? (
              <View className="bg-successSoft px-3.5 py-1.5 rounded-full border border-success/20">
                <Text className="text-xs font-black text-success">Đã sở hữu</Text>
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
              className={`${isOwned ? 'bg-success' : 'bg-primary'} px-4 py-2.5 rounded-2xl flex-row items-center gap-1.5 shadow-xs`}
              activeOpacity={0.88}
              onPress={handleNavigate}
            >
              <Text className="text-xs font-bold text-white">
                {isOwned ? 'Vào học' : isFree ? 'Học ngay' : 'Chi tiết'}
              </Text>
              <ArrowRight size={13} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-3 pb-3 bg-surface border-b border-border shadow-xs">
        <View className="flex-row items-center justify-between mb-1">
          <View>
            <Text className="text-2xl font-black text-textPrimary tracking-tight">Khóa học LingoSphere</Text>
            <Text className="text-xs text-textTertiary mt-0.5">Lộ trình bài giảng chuẩn hóa từ cơ bản đến 900+ TOEIC</Text>
          </View>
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

        <View className="flex-row items-center bg-surfaceSubtle rounded-2xl border border-border px-3.5 h-11 mt-3 mb-2.5">
          <Search size={18} color={theme.colors.textTertiary} className="mr-2" />
          <TextInput
            className="flex-1 text-xs text-textPrimary font-semibold"
            placeholder="Tìm tên khóa học, kỹ năng, mục tiêu điểm..."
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
                  isSelected ? 'bg-primary border-primary shadow-xs' : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => setSelectedCategory(cat.id)}
              >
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
          <Text className="text-xs font-semibold text-textSecondary mt-3">Đang đồng bộ danh mục khóa học...</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertCircle size={44} color={theme.colors.error} />
          <Text className="text-sm font-bold text-error mt-3 mb-3">Không thể tải danh mục khóa học</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-2xl shadow-xs" onPress={() => refetch()}>
            <Text className="text-xs font-bold text-white">Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={renderCourseCard}
          keyExtractor={(item) => item._id || item.id || Math.random().toString()}
          contentContainerClassName="p-5 pb-16"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-16 bg-surface rounded-3xl border border-border p-6 mt-4">
              <BookOpen size={48} color={theme.colors.border} />
              <Text className="text-sm font-extrabold text-textSecondary mt-3">Không tìm thấy khóa học phù hợp</Text>
              <Text className="text-xs text-textTertiary text-center mt-1">Hãy thử tìm kiếm với từ khóa khác hoặc chuyển danh mục khác</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
