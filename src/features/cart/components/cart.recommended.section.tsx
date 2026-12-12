// Khối hiển thị các khóa học gợi ý thêm cho học viên ngay trong trang giỏ hàng đồng bộ với Web.
import { useRef, useState } from 'react'
import { ActivityIndicator, ScrollView, Text, View, type ViewInstance } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { BookOpen, Plus, Sparkles, Star } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { courseEffectivePrice, courseRatingValue } from '@/features/courses/lib/course.display'
import { useAddToCartWithFly } from '@/features/cart/hooks/use.add.to.cart.with.fly'
import { filterRecommendedCourses } from '@/features/cart/lib/cart.display'
import { resolveMediaUrl } from '@/lib/media.utils'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { GradientFill } from '@/components/ui/gradient.fill'
import { showToast } from '@/components/ui/feedback/feedback.service'
import type { Course } from '@/types/api.types'

interface CartRecommendedSectionProps {
  currentCartCourseIds: string[]
  onAdded?: () => void
}

export function CartRecommendedSection({
  currentCartCourseIds,
  onAdded,
}: CartRecommendedSectionProps) {
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { data: courses = [], isLoading } = useAllCoursesQuery()
  const { isEnrolled } = useUserEnrollments(isAuthenticated)
  const { addToCartWithFly } = useAddToCartWithFly()
  const [addingCourseId, setAddingCourseId] = useState<string | null>(null)
  const cardRefs = useRef<Record<string, ViewInstance | null>>({})

  if (isLoading) return null

  const recommended = filterRecommendedCourses(
    courses as Course[],
    currentCartCourseIds,
    isEnrolled,
    3,
  )

  if (recommended.length === 0) return null

  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN'
  const currency = t('common.currency')

  const handleAdd = async (course: Course) => {
    const id = course._id
    if (!id || addingCourseId === id) return
    setAddingCourseId(id)
    try {
      const ok = await addToCartWithFly({
        courseId: id,
        thumbnailUrl: course.thumbnail_url,
        sourceRef: { current: cardRefs.current[id] ?? null },
        onRequireAuth: () => router.push('/(auth)/login'),
        onAlreadyInCart: () =>
          showToast({
            type: 'info',
            message: t('courseDetail.alreadyInCart'),
          }),
        onError: (msg) =>
          showToast({
            type: 'error',
            message: msg || t('courseDetail.cannotAddToCart'),
          }),
      })
      if (ok) {
        showToast({
          type: 'success',
          message: t('courseDetail.addedToCart'),
        })
        onAdded?.()
      }
    } finally {
      setAddingCourseId(null)
    }
  }

  return (
    <View style={{ marginTop: 8, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <GradientFill colors={['#F59E0B', '#F43F5E']} borderRadius={11} />
          <Sparkles size={16} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            {t('cart.recommendedTitle', {
              defaultValue: 'Khóa học đề xuất cho bạn',
            })}
          </Text>
          <Text
            numberOfLines={2}
            style={{
              fontSize: 11.5,
              lineHeight: 16,
              color: colors.textSecondary,
            }}
          >
            {t('cart.recommendedDesc', {
              defaultValue:
                'Học viên khác thường kết hợp các khóa học này để bứt phá điểm số nhanh hơn.',
            })}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 12, paddingRight: 4 }}
      >
        {recommended.map((course) => {
          const pricing = courseEffectivePrice(course)
          const rating = courseRatingValue(course)
          const isAdding = addingCourseId === course._id

          return (
            <View
              key={course._id}
              ref={(el) => {
                cardRefs.current[course._id] = el
              }}
              style={{
                width: 220,
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 10,
                justifyContent: 'space-between',
                gap: 10,
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.2 : 0.05,
                shadowRadius: 10,
                elevation: 1,
              }}
            >
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={course.title}
                onPress={() => router.push(`/course/${course._id}`)}
                style={{ gap: 8 }}
              >
                <View
                  style={{
                    height: 112,
                    borderRadius: 16,
                    overflow: 'hidden',
                    backgroundColor: colors.surfaceSubtle,
                  }}
                >
                  {course.thumbnail_url ? (
                    <ExpoImage
                      source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={{
                        flex: 1,
                        backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <BookOpen size={26} color={colors.primary} />
                    </View>
                  )}
                  {course.category ? (
                    <View
                      style={{
                        position: 'absolute',
                        top: 6,
                        left: 6,
                        paddingHorizontal: 7,
                        paddingVertical: 2,
                        borderRadius: 6,
                        backgroundColor: 'rgba(15, 23, 42, 0.6)',
                        borderWidth: 1,
                        borderColor: 'rgba(255, 255, 255, 0.25)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 9.5,
                          fontWeight: '800',
                          color: '#FFFFFF',
                        }}
                      >
                        {course.category.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  numberOfLines={2}
                  style={{
                    fontSize: 12.5,
                    fontWeight: '800',
                    lineHeight: 17,
                    color: colors.textPrimary,
                  }}
                >
                  {course.title}
                </Text>

                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 6,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      fontSize: 10.5,
                      color: colors.textTertiary,
                    }}
                  >
                    {course.instructor_name || course.author_name || 'LingoSphere'}
                  </Text>
                  {rating > 0 ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 3,
                      }}
                    >
                      <Star size={11} color="#F59E0B" fill="#F59E0B" />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: '#D97706',
                        }}
                      >
                        {rating}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </AnimatedPressable>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                }}
              >
                <View>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '900',
                      color: colors.textPrimary,
                      letterSpacing: -0.2,
                    }}
                  >
                    {pricing.isFree
                      ? t('courses.freeCourse')
                      : `${pricing.price.toLocaleString(locale)} ${currency}`}
                  </Text>
                  {pricing.discounted ? (
                    <Text
                      style={{
                        fontSize: 10,
                        color: colors.textTertiary,
                        textDecorationLine: 'line-through',
                      }}
                    >
                      {pricing.original.toLocaleString(locale)} {currency}
                    </Text>
                  ) : null}
                </View>

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={t('courseDetail.addToCart')}
                  disabled={isAdding}
                  onPress={() => void handleAdd(course)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                    height: 32,
                    borderRadius: 16,
                    overflow: 'hidden',
                    opacity: isAdding ? 0.6 : 1,
                  }}
                >
                  <GradientFill
                    colors={['#4F46E5', '#7C3AED']}
                    direction="horizontal"
                    borderRadius={16}
                  />
                  {isAdding ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Plus size={13} color="#FFFFFF" strokeWidth={2.8} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: '#FFFFFF',
                        }}
                      >
                        {t('cart.addShort', { defaultValue: 'Thêm giỏ' })}
                      </Text>
                    </>
                  )}
                </AnimatedPressable>
              </View>
            </View>
          )
        })}
      </ScrollView>
    </View>
  )
}
