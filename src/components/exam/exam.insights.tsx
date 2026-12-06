// Thống kê theo Part và khóa học gợi ý trên màn chi tiết lần thi (đồng bộ với Web).
import { Text, TouchableOpacity, View } from 'react-native'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { courseService } from '@/features/courses/services/course.service'
import type { PartBreakdownRow } from '@/features/toeic/lib/exam.breakdown'

export function ExamPartBreakdown({ rows }: { rows: PartBreakdownRow[] }) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  if (!rows.length) return null
  return (
    <View style={{ gap: 8, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>{t('examUi.partBreakdown')}</Text>
      {rows.map((row) => (
        <View key={row.part} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>{t('examUi.partN', { n: row.part })}</Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>
              {row.correct}/{row.total} · {row.accuracy}%
            </Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceSubtle, overflow: 'hidden' }}>
            <View
              style={{
                width: `${Math.max(0, Math.min(100, row.accuracy))}%`,
                height: 6,
                backgroundColor: row.accuracy >= 60 ? colors.success : colors.warning,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  )
}

export function ExamCourseRecommendations({
  scores,
  weakSkills,
  enabled,
}: {
  scores: { total?: number | null; listening?: number | null; reading?: number | null; speaking?: number | null }
  weakSkills: string[]
  enabled: boolean
}) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const query = useQuery({
    queryKey: ['exam-course-recommendations', scores, weakSkills],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: () =>
      courseService.getRecommendedCourses({
        total_score: scores.total ?? undefined,
        listening_score: scores.listening ?? undefined,
        reading_score: scores.reading ?? undefined,
        speaking_score: scores.speaking ?? undefined,
        weak_skills: weakSkills,
      }),
  })
  const courses = (query.data?.recommendations || []).slice(0, 3)
  if (!enabled || query.isLoading || query.isError || courses.length === 0) return null
  return (
    <View style={{ gap: 8, padding: 14, borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}>
      <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>
        {t('examUi.recommendedCourses', { count: courses.length })}
      </Text>
      {courses.map((course) => (
        <TouchableOpacity
          key={course._id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/course/[courseId]', params: { courseId: course._id } })}
          style={{ gap: 2, padding: 10, borderRadius: 14, backgroundColor: colors.surfaceSubtle }}
        >
          <Text numberOfLines={2} style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
            {course.title}
          </Text>
          {course.recommendation_reason ? (
            <Text numberOfLines={2} style={{ fontSize: 11, color: colors.textSecondary }}>
              {course.recommendation_reason}
            </Text>
          ) : null}
        </TouchableOpacity>
      ))}
    </View>
  )
}
