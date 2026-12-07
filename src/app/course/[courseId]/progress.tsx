import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { progressService } from '@/features/progress/services/progress.service'
import { useGrowthChartQuery } from '@/features/progress/hooks/use.progress.query'
import { useCourseDetailQuery } from '@/features/courses/hooks/use.courses.query'

export default function CourseProgressScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>()
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.startsWith('vi')
  const [refreshing, setRefreshing] = useState(false)

  const courseQuery = useCourseDetailQuery(courseId || '')
  const detailQuery = useQuery({
    queryKey: progressKeys.courseDetail(courseId || ''),
    enabled: Boolean(courseId),
    queryFn: () => progressService.getCourseProgressDetail(courseId || ''),
  })
  const growthQuery = useGrowthChartQuery(courseId || '', Boolean(courseId))

  const handleRefresh = useCallback(async () => {
    if (!courseId) return
    setRefreshing(true)
    try {
      await Promise.all([
        courseQuery.refetch(),
        detailQuery.refetch(),
        growthQuery.refetch(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [courseId, courseQuery, detailQuery, growthQuery])

  const courseProgress = detailQuery.data?.course_progress
  const modulesProgress = detailQuery.data?.modules_progress || []
  const growthPoints =
    growthQuery.data?.growth_chart_data || courseProgress?.growth_chart_data || []
  const pct = Math.min(100, Math.max(0, Math.round(courseProgress?.progress_percentage || 0)))

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-4 py-3 border-b border-border flex-row items-center gap-4">
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-primary font-semibold">← {vi ? 'Quay lại' : 'Back'}</Text>
        </TouchableOpacity>
        <Text className="font-bold text-textPrimary flex-1" numberOfLines={1}>
          {courseQuery.data?.title || (vi ? 'Tiến độ khóa học' : 'Course progress')}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {detailQuery.isPending ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <>
            <View className="rounded-2xl p-4 bg-surface border border-border gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="font-bold text-textPrimary">
                  {vi ? 'Hoàn thành khóa học' : 'Course completion'}
                </Text>
                <Text className="text-xl font-black text-primary">{pct}%</Text>
              </View>
              <View className="h-2.5 rounded-full bg-surfaceSubtle overflow-hidden">
                <View className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
              </View>
              <Text className="text-xs text-textSecondary">
                {vi ? 'Bài học' : 'Lessons'}: {courseProgress?.completed_lessons_count ?? 0}/
                {courseProgress?.total_lessons_count ?? 0} · {vi ? 'Chương' : 'Modules'}:{' '}
                {courseProgress?.completed_modules_count ?? 0}/
                {courseProgress?.total_modules_count ?? 0}
              </Text>
              {courseProgress?.total_score_growth != null ? (
                <Text className="text-xs font-semibold text-primary">
                  {vi ? 'Tăng trưởng điểm' : 'Score growth'}: +
                  {Math.round(courseProgress.total_score_growth)} pts
                </Text>
              ) : null}
            </View>

            <View className="rounded-2xl p-4 bg-surface border border-border gap-2">
              <Text className="font-bold text-textPrimary">
                {vi ? 'Biểu đồ tăng trưởng điểm' : 'Score growth chart'}
              </Text>
              {growthPoints.length === 0 ? (
                <Text className="text-xs text-textSecondary">
                  {vi
                    ? 'Hoàn thành các bài kiểm tra định kỳ để xem biểu đồ tăng trưởng.'
                    : 'Complete course checkpoints to track score growth.'}
                </Text>
              ) : (
                growthPoints.map((point, index) => (
                  <View key={`${point.stage}-${index}`} className="gap-1">
                    <View className="flex-row justify-between">
                      <Text className="text-xs font-semibold text-textPrimary">{point.stage}</Text>
                      <Text className="text-xs font-bold text-primary">
                        {Math.round(Number(point.score || 0))}
                      </Text>
                    </View>
                    <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
                      <View
                        className="h-full bg-primary rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(4, Math.round(Number(point.score || 0))))}%`,
                        }}
                      />
                    </View>
                  </View>
                ))
              )}
            </View>

            {modulesProgress.length > 0 ? (
              <View className="rounded-2xl p-4 bg-surface border border-border gap-2">
                <Text className="font-bold text-textPrimary">
                  {vi ? 'Chi tiết theo chương' : 'Module breakdown'}
                </Text>
                {modulesProgress.map((mod: any, idx) => {
                  const modPct = Math.min(
                    100,
                    Math.max(0, Math.round(Number(mod.progress_percentage || 0))),
                  )
                  return (
                    <View key={String(mod.module_id || idx)} className="gap-1 py-1">
                      <View className="flex-row justify-between">
                        <Text className="text-xs font-semibold text-textPrimary flex-1 pr-2">
                          {mod.title || `${vi ? 'Chương' : 'Module'} ${idx + 1}`}
                        </Text>
                        <Text className="text-xs font-bold text-primary">{modPct}%</Text>
                      </View>
                      <View className="h-1.5 rounded-full bg-surfaceSubtle overflow-hidden">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${modPct}%` }}
                        />
                      </View>
                    </View>
                  )
                })}
              </View>
            ) : null}

            <View className="flex-row gap-2">
              <TouchableOpacity
                onPress={() => router.push(`/course/${courseId}/learn` as never)}
                className="flex-1 bg-primary p-3 rounded-xl items-center"
              >
                <Text className="font-bold text-white">
                  {vi ? 'Tiếp tục học' : 'Continue learning'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/progress', params: { tab: 'OVERVIEW' } })}
                className="flex-1 bg-surface border border-border p-3 rounded-xl items-center"
              >
                <Text className="font-bold text-textPrimary">
                  {vi ? 'Tổng quan tiến độ' : 'All progress'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
