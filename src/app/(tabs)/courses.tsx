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
import { useTranslation } from 'react-i18next'
import { Search, X, BookOpen, Star, Users, Award, AlertCircle, Heart, ShoppingCart, ArrowRight } from 'lucide-react-native'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { Course } from '@/types/api.types'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'

export default function CoursesScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const { isInWishlist, toggleWishlist } = useWishlist(Boolean(user))
  const { isEnrolled } = useUserEnrollments(Boolean(user))

  const categories = useMemo(() => [
    { id: 'all', label: t('courses.catAll') },
    { id: 'TOEIC', label: t('courses.catToeic') },
    { id: 'COMMUNICATION', label: t('courses.catComm') },
    { id: 'GRAMMAR', label: t('courses.catGrammar') },
    { id: 'VOCABULARY', label: t('courses.catVocab') },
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
    await refetch()
    setRefreshing(false)
  }

  const renderCourseCard = ({ item }: { item: Course }) => {
    const isFree = !item.price || item.price === 0
    const formattedPrice = item.price ? (i18n.language === 'en' ? `${(item.price / 25000).toFixed(0)} USD` : `${item.price.toLocaleString('vi-VN')} ${t('common.currency')}`) : t('courses.freeCourse')
    const formattedDiscount = item.discount_price ? (i18n.language === 'en' ? `${(item.discount_price / 25000).toFixed(0)} USD` : `${item.discount_price.toLocaleString('vi-VN')} ${t('common.currency')}`) : null
    const courseId = item._id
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
        className="bg-surface rounded-2xl overflow-hidden border border-border/80 mb-3.5 shadow-xs"
        activeOpacity={0.92}
        onPress={handleNavigate}
      >
        <View className="relative w-full bg-surfaceSubtle overflow-hidden" style={{ aspectRatio: 16 / 9 }}>
          {item.thumbnail_url ? (
            <Image
              source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
              style={{ width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : (
            <View className="w-full h-full bg-primarySoft items-center justify-center">
              <BookOpen size={40} color={theme.colors.primary} opacity={0.6} />
            </View>
          )}

          <TouchableOpacity
            onPress={() => {
              if (!user) {
                router.push('/(auth)/login')
                return
              }
              if (courseId) toggleWishlist(courseId)
            }}
            className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/50 items-center justify-center border border-white/20 shadow-xs z-20"
            activeOpacity={0.7}
          >
            <Heart
              size={15}
              color={isWishlisted ? theme.colors.error : '#ffffff'}
              fill={isWishlisted ? theme.colors.error : 'transparent'}
            />
          </TouchableOpacity>
        </View>

        <View className="p-3 pt-2.5">
          <View className="flex-row flex-wrap items-center gap-1.5 mb-1.5">
            <View className="bg-primarySoft px-2 py-0.5 rounded">
              <Text className="text-[10px] font-black text-primary tracking-wider uppercase">
                {item.category || 'TOEIC'}
              </Text>
            </View>
            {item.target_score ? (
              <View className="flex-row items-center gap-1 bg-[#ecfdf5] border border-[#bbf7d0] px-1.5 py-0.5 rounded-full">
                <Award size={10} color="#059669" />
                <Text className="text-[10px] font-black text-[#059669]">{item.target_score}+</Text>
              </View>
            ) : null}
            {item.skills && item.skills.length > 0 ? (
              <View className="bg-surfaceSubtle border border-borderLight px-1.5 py-0.5 rounded">
                <Text className="text-[9px] font-bold text-textSecondary uppercase">
                  {item.skills.join(' • ')}
                </Text>
              </View>
            ) : null}
          </View>

          <Text className="text-[15px] font-bold text-textPrimary leading-5 mb-1" numberOfLines={2}>
            {item.title}
          </Text>
          <Text className="text-xs text-textSecondary leading-4 mb-2" numberOfLines={1}>
            {item.description || t('courses.screenSubtitle')}
          </Text>

          <View className="flex-row items-center gap-2 mb-2.5">
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-0.5 rounded-md">
              <BookOpen size={11} color={theme.colors.textSecondary} />
              <Text className="text-[10px] font-bold text-textSecondary">{t('courses.lessonsCount', { count: item.total_lessons })}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-0.5 rounded-md">
              <Star size={11} color="#f59e0b" fill="#f59e0b" />
              <Text className="text-[10px] font-black text-textPrimary">{item.rating_avg || 5}</Text>
              <Text className="text-[9px] text-textTertiary">({item.rating_count || 0})</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-0.5 rounded-md">
              <Users size={11} color={theme.colors.textSecondary} />
              <Text className="text-[10px] font-medium text-textSecondary">{t('courses.studentsCount', { count: item.students_count || 0 })}</Text>
            </View>
          </View>

          <View className="flex-row justify-between items-center pt-2.5 border-t border-surfaceSubtle">
            {isOwned ? (
              <View className="bg-successSoft px-3 py-1 rounded-full border border-success/20">
                <Text className="text-xs font-black text-success">{t('courses.enrolled')}</Text>
              </View>
            ) : (
              <View className="flex-row items-baseline gap-1">
                <Text className={`text-sm font-black ${isFree ? 'text-success' : 'text-primary'}`}>
                  {formattedDiscount || formattedPrice}
                </Text>
                {formattedDiscount && (
                  <Text className="text-[11px] text-textTertiary line-through">{formattedPrice}</Text>
                )}
              </View>
            )}

            <TouchableOpacity
              className={`${isOwned ? 'bg-success' : 'bg-primary'} px-3.5 py-1.5 rounded-xl flex-row items-center gap-1 shadow-xs`}
              activeOpacity={0.88}
              onPress={handleNavigate}
            >
              <Text className="text-xs font-bold text-white">
                {isOwned ? t('courses.studyNow') : isFree ? t('courses.enrollNow') : t('courses.details')}
              </Text>
              <ArrowRight size={12} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <View className="px-5 pt-3 pb-3 bg-surface border-b border-border shadow-xs">
        <View className="flex-row items-center justify-between mb-1">
          <View>
            <Text className="text-2xl font-black text-textPrimary tracking-tight">{t('courses.screenTitle')}</Text>
            <Text className="text-xs text-textTertiary mt-0.5">{t('courses.screenSubtitle')}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push(user ? '/wishlist' : '/(auth)/login')}
              className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border shadow-xs"
              activeOpacity={0.7}
            >
              <Heart size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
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
            placeholder={t('courses.searchPlaceholder')}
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
          {categories.map((cat) => {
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
          contentContainerClassName="p-5 pb-28"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-16 bg-surface rounded-3xl border border-border p-6 mt-4">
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
