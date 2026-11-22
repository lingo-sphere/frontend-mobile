// Màn hình theo dõi tiến bộ học tập và điểm TOEIC ước tính của khóa học
import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import type { CourseMeasurementReport } from '@/features/courses/types/measurement'

const names: Record<string, string> = {
  LISTENING: 'Listening',
  READING: 'Reading',
  SPEAKING: 'Speaking',
  WRITING: 'Writing',
  LISTENING_READING: 'TOEIC Listening & Reading',
}

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`

export default function CourseProgressScreen() {
  const { t, i18n } = useTranslation()
  const { courseId } = useLocalSearchParams<{ courseId: string }>()
  const client = useQueryClient()
  const query = useQuery({
    queryKey: ['course-measurement', courseId],
    enabled: !!courseId,
    queryFn: () =>
      api.get<{ measurement_report: CourseMeasurementReport; is_baseline_established: boolean }>(
        `/progress/courses/${courseId}/growth-chart`
      ),
    staleTime: 0,
  })

  const [source, setSource] = useState<'PRE_TEST_2K' | 'SELF_DECLARED'>('PRE_TEST_2K')
  const [value, setValue] = useState('')

  const baseline = useMutation({
    mutationFn: () =>
      api.post(
        `/progress/courses/${courseId}/baseline`,
        source === 'PRE_TEST_2K'
          ? { baseline_source: source, attempt_id: value.trim() }
          : { baseline_source: source, baseline_score: Number(value) }
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['course-measurement', courseId] })
    },
  })

  const report = query.data?.measurement_report
  const dateLocale = i18n.language && i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US'

  return (
    <SafeAreaView className="flex-1 bg-surfaceSubtle">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text className="text-primary">{t('courseProgress.backToCourse')}</Text>
        </TouchableOpacity>

        <Text className="text-xl font-bold text-textPrimary">
          {t('courseProgress.title')}
        </Text>

        {query.isPending && <ActivityIndicator />}
        {query.isError && (
          <TouchableOpacity onPress={() => void query.refetch()}>
            <Text className="text-red-600">{t('courseProgress.loadError')}</Text>
          </TouchableOpacity>
        )}

        {report && (
          <>
            <Text className="text-sm text-textSecondary">
              {t('courseProgress.disclaimerInternal')}
            </Text>
            <Text className="text-sm text-textSecondary">
              {t('courseProgress.disclaimerExam')}
            </Text>
            {report.declared_baseline && (
              <Text className="text-sm text-orange-600">
                {t('courseProgress.baselineSelfDeclared', { score: report.declared_baseline.score })}
              </Text>
            )}

            {report.toeic.rows.map((row) => (
              <View key={row.skill} className="gap-2 rounded-2xl border border-border bg-surface p-4">
                <Text className="font-bold text-textPrimary">{names[row.skill]}</Text>
                <Text className="text-lg font-bold text-primary">
                  {row.current ? `${row.current.score}/${row.current.max}` : t('courseProgress.noCalibration')}
                </Text>
                {row.current && (
                  <Text className="text-sm text-textSecondary">
                    {t('courseProgress.referenceRange', {
                      lower: row.current.lower,
                      upper: row.current.upper,
                      version: row.current.profile_version,
                    })}
                  </Text>
                )}
                {row.baseline && (
                  <Text className="text-sm text-textPrimary">
                    {t('courseProgress.referenceBaseline', {
                      score: row.baseline.score,
                      max: row.baseline.max,
                    })}
                  </Text>
                )}
                <Text className="text-sm text-textSecondary">
                  {row.comparable && row.delta !== null
                    ? t('courseProgress.estimatedChange', { delta: signed(row.delta) })
                    : row.reason}
                </Text>
              </View>
            ))}

            <View className="gap-3 rounded-2xl bg-surface p-4">
              <Text className="font-bold text-textPrimary">
                {t('courseProgress.internalMilestones')}
              </Text>
              {report.timeline.map((point) => (
                <View key={point.attempt_id} className="gap-1 border-b border-border pb-3">
                  <Text className="text-textPrimary">
                    {point.stage}: {point.score}/100
                  </Text>
                  <Text className="text-xs text-textSecondary">
                    {new Date(point.assessed_at).toLocaleDateString(dateLocale)}
                  </Text>
                  <View className="h-2 rounded bg-surfaceSubtle">
                    <View className="h-2 rounded bg-primary" style={{ width: `${point.score}%` }} />
                  </View>
                </View>
              ))}
              <Text className="text-sm text-textSecondary">
                {report.internal.delta === null
                  ? report.internal.reason
                  : t('courseProgress.internalDiff', { delta: signed(report.internal.delta) })}
              </Text>
            </View>

            <View className="gap-2 rounded-2xl bg-surface p-4">
              <Text className="font-bold text-textPrimary">
                {t('courseProgress.currentSkills')}
              </Text>
              {report.internal.skills.map((row) => (
                <Text key={row.skill} className="text-sm text-textPrimary">
                  {names[row.skill]}:{' '}
                  {row.current === null
                    ? t('courseProgress.noScore')
                    : `${row.current}/100`}
                  {row.delta !== null ? ` · ${signed(row.delta)} ${t('courseProgress.pointsUnit')}` : ''}
                </Text>
              ))}
              {report.recommendations.map((row) => (
                <Text key={row.skill} className="text-sm text-textSecondary">
                  {row.message}
                </Text>
              ))}
            </View>

            {!query.data?.is_baseline_established && !report.timeline.length && (
              <View className="gap-3 rounded-2xl bg-surface p-4">
                <Text className="font-bold text-textPrimary">
                  {t('courseProgress.entryBaselineTitle')}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setSource(source === 'PRE_TEST_2K' ? 'SELF_DECLARED' : 'PRE_TEST_2K')
                    setValue('')
                  }}
                >
                  <Text className="text-primary">
                    {source === 'PRE_TEST_2K'
                      ? t('courseProgress.sourcePreTest')
                      : t('courseProgress.sourceSelfDeclared')}{' '}
                    · {t('courseProgress.switchSource')}
                  </Text>
                </TouchableOpacity>
                <TextInput
                  accessibilityLabel={t('courseProgress.entryBaselineTitle')}
                  value={value}
                  onChangeText={setValue}
                  placeholder={
                    source === 'PRE_TEST_2K'
                      ? t('courseProgress.inputPlaceholderPreTest')
                      : t('courseProgress.inputPlaceholderSelf')
                  }
                  className="rounded-xl border border-border p-3 text-textPrimary"
                />
                <Text className="text-xs text-textSecondary">
                  {t('courseProgress.baselineNote')}
                </Text>
                {baseline.isError && <Text className="text-red-600">{baseline.error.message}</Text>}
                <TouchableOpacity
                  disabled={baseline.isPending || !value.trim()}
                  onPress={() => baseline.mutate()}
                  className="rounded-xl bg-primary p-3"
                >
                  <Text className="text-center font-bold text-white">
                    {baseline.isPending ? t('courseProgress.saving') : t('courseProgress.saveBaseline')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <Text className="text-xs text-textSecondary">
              {t('courseProgress.courseImpactDisclaimer')}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
