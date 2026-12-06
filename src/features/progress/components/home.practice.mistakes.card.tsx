// Component hiển thị Mốc thời gian, Nhật ký luyện tập hôm nay và Lỗi sai cần ôn tập (6 kỹ năng + theo chủ đề) trên Home mobile.
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
import { useState, useMemo } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router } from 'expo-router'
import { ArrowRight, CheckCircle2, ChevronRight, Clock, Target } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  PERIOD_OPTIONS,
  getVietnamTodayIso,
  formatSkillLabel,
  resolveSkillPracticeRoute,
  resolveWeaknessSkill,
  getWeaknessIdentityKey,
  getWeaknessMetrics,
  getWeaknessTitle,
  deduplicateWeaknesses,
  sortWeaknessesByWrongCount,
} from '@/features/progress/utils/progress.sync.utils'
import type {
  TimePeriod,
  DayActivity,
  WeaknessAnalysis,
  ContextPerformanceItem,
} from '@/features/progress/types/progress.types'

interface HomePracticeMistakesCardProps {
  selectedPeriod: TimePeriod
  onPeriodChange: (period: TimePeriod) => void
  dailyBreakdown: DayActivity[]
  weaknesses: WeaknessAnalysis[]
  contextPerformance: ContextPerformanceItem[]
}

export function HomePracticeMistakesCard({
  selectedPeriod,
  onPeriodChange,
  dailyBreakdown,
  weaknesses,
  contextPerformance,
}: HomePracticeMistakesCardProps) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language === 'vi'
  const [mode, setMode] = useState<'skill' | 'topic'>('skill')

  const todayStr = getVietnamTodayIso()
  const todayData = useMemo(
    () => dailyBreakdown.find((d) => String(d.date || '').slice(0, 10) === todayStr),
    [dailyBreakdown, todayStr],
  )
  const todayMeta = todayData as
    | (Omit<DayActivity, 'skills_practiced'> & {
        has_activity?: boolean
        skills_practiced?: Array<
          | string
          | {
              questions_attempted?: number
              graded_submissions?: number
              dictation_words?: number
              overall_score?: number
              avg_overall_score?: number
              accuracy?: number
            }
        >
      })
    | undefined

  const timeSpent =
    todayData?.time_spent_formatted ||
    (todayData?.time_spent_minutes ? `${todayData.time_spent_minutes}m` : '0m')
  const timeMinutes = todayData?.time_spent_seconds
    ? Math.round(todayData.time_spent_seconds / 60)
    : (todayData?.time_spent_minutes ?? 0)
  const exercises = todayData?.exercises_count ?? 0
  const attempts = todayData?.questions_attempted ?? todayData?.attempts ?? todayData?.questions_count ?? 0
  const hasPracticed =
    attempts > 0 ||
    exercises > 0 ||
    (todayData?.time_spent_seconds ?? 0) > 0 ||
    Boolean(todayMeta?.has_activity) ||
    (todayData?.skills_practiced?.length ?? 0) > 0

  const hasScoredAccuracy =
    todayData?.accuracy !== undefined &&
    todayData?.accuracy !== null &&
    (attempts > 0 ||
      todayData.accuracy > 0 ||
      Boolean(
        todayMeta?.skills_practiced?.some(
          (s) =>
            typeof s === 'object' &&
            s !== null &&
            ((s.questions_attempted ?? 0) > 0 ||
              (s.graded_submissions ?? 0) > 0 ||
              (s.dictation_words ?? 0) > 0 ||
              (s.overall_score ?? 0) > 0 ||
              (s.avg_overall_score ?? 0) > 0 ||
              (s.accuracy ?? 0) > 0),
        ),
      ))
  const accuracy = hasScoredAccuracy ? Math.round(todayData!.accuracy) : null

  const timePct = Math.min(100, Math.round((timeMinutes / 30) * 100))
  const exercisePct = Math.min(100, Math.round((exercises / 3) * 100))
  const accuracyPct = accuracy !== null ? accuracy : 0
  const overallDailyGoal = !hasPracticed
    ? 0
    : accuracy !== null
      ? Math.round(timePct * 0.4 + exercisePct * 0.4 + accuracyPct * 0.2)
      : Math.round(timePct * 0.5 + exercisePct * 0.5)

  // Chọn tối đa 6 lỗi sai ưu tiên đa dạng trên cả 6 kỹ năng, loại bỏ trùng lặp theo khóa định danh chuẩn, target_aliases và nameKey
  const pickedWeaknesses = useMemo(() => {
    const skillWeaknesses = weaknesses.filter((item) => {
      const wt = String(item.weakness_type || '').trim().toLowerCase()
      const sk = resolveWeaknessSkill(item)
      return wt !== 'context' && sk !== 'context'
    })

    const deduplicated = deduplicateWeaknesses(skillWeaknesses)
    const sorted = sortWeaknessesByWrongCount(deduplicated)
    const picked: WeaknessAnalysis[] = []
    const seenSkills = new Set<string>()
    const pickedIndices = new Set<number>()
    for (let i = 0; i < sorted.length; i += 1) {
      const item = sorted[i]
      const sk = resolveWeaknessSkill(item)
      if (sk && !seenSkills.has(sk)) {
        seenSkills.add(sk)
        pickedIndices.add(i)
        picked.push(item)
      }
      if (picked.length >= 6) break
    }
    for (let i = 0; i < sorted.length; i += 1) {
      if (picked.length >= 6) break
      if (!pickedIndices.has(i)) {
        pickedIndices.add(i)
        picked.push(sorted[i])
      }
    }
    return picked
  }, [weaknesses])

  const weakTopics = useMemo(() => {
    const isUnclassifiedContext = (c: ContextPerformanceItem) => {
      const id = String(c.context_id || '').trim().toLowerCase()
      const name = String(c.context_name || '').trim().toLowerCase()
      return (
        !id ||
        id === 'general' ||
        id === 'unknown' ||
        id === 'unclassified' ||
        name.includes('chưa phân loại') ||
        name === 'unclassified' ||
        name === 'unknown'
      )
    }

    return [...contextPerformance]
      .filter((c) => !isUnclassifiedContext(c) && c.total_questions > 0 && c.accuracy < 100)
      .sort((a, b) => {
        const wrongA = Math.max(0, a.total_questions - a.correct_count)
        const wrongB = Math.max(0, b.total_questions - b.correct_count)
        return wrongB !== wrongA ? wrongB - wrongA : a.accuracy - b.accuracy
      })
      .slice(0, 6)
  }, [contextPerformance])

  const cardStyle = {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.04,
    shadowRadius: 6,
  } as const

  return (
    <View>
      {/* Bộ lọc mốc thời gian (đồng bộ với Tiến độ & Web) */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.4 }}>
          {isVi ? 'Thống kê luyện tập' : 'Practice Summary'}
        </Text>
        <TouchableOpacity
          onPress={showProgressWebNotice}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
            {isVi ? 'Tiến độ & Từ vựng' : 'Full Progress'}
          </Text>
          <ArrowRight size={13} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 14 }}>
        {PERIOD_OPTIONS.map((opt) => {
          const active = selectedPeriod === opt.value
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => onPeriodChange(opt.value)}
              style={{
                paddingHorizontal: 14,
                paddingVertical: 7,
                borderRadius: 12,
                backgroundColor: active ? colors.primary : colors.surface,
                borderWidth: 1,
                borderColor: active ? colors.primary : colors.borderLight,
              }}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#ffffff' : colors.textSecondary }}>
                {isVi ? opt.labelVi : opt.labelEn}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {/* Nhật ký luyện tập hôm nay */}
      <View style={cardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View>
            <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>
              {isVi ? 'Nhật ký luyện tập hôm nay' : "Today's Practice Log"}
            </Text>
            <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
              {hasPracticed
                ? attempts > 0
                  ? (isVi ? `Đã hoàn thành ${attempts} câu hỏi hôm nay` : `${attempts} questions completed today`)
                  : exercises > 0
                    ? (isVi
                      ? `Đã hoàn thành ${exercises} bài luyện tập hôm nay`
                      : `${exercises} ${exercises === 1 ? 'exercise' : 'exercises'} completed today`)
                    : (isVi ? 'Đã ghi nhận luyện tập hôm nay' : 'Practice recorded today')
                : (isVi ? 'Chưa có bài luyện tập nào hôm nay' : 'No practice recorded today')}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: overallDailyGoal >= 80 ? 'rgba(16, 185, 129, 0.14)' : colors.primarySoft,
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: 14, fontWeight: '900', color: overallDailyGoal >= 80 ? '#10B981' : colors.primary }}>
              {overallDailyGoal}%
            </Text>
            <Text style={{ fontSize: 9, fontWeight: '700', color: colors.textSecondary }}>
              {isVi ? 'Mục tiêu' : 'Goal'}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1, backgroundColor: colors.background, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: colors.borderLight }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
              <Clock size={12} color={colors.primary} />
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textSecondary }}>{isVi ? 'Thời gian' : 'Time'}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>{timeSpent}</Text>
          </View>

          <View style={{ flex: 1, backgroundColor: colors.background, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: colors.borderLight }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
              <Target size={12} color="#10B981" />
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textSecondary }}>{isVi ? 'Số bài' : 'Tasks'}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>{exercises}/3</Text>
          </View>

          <View style={{ flex: 1, backgroundColor: colors.background, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: colors.borderLight }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 }}>
              <CheckCircle2 size={12} color="#F59E0B" />
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textSecondary }}>{isVi ? 'Chính xác' : 'Accuracy'}</Text>
            </View>
            <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>
              {accuracy !== null ? `${accuracy}%` : '—'}
            </Text>
          </View>
        </View>
      </View>

      {/* Lỗi sai cần ôn tập (Grammar & 6 Kỹ năng / Theo chủ đề) */}
      <View style={cardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>
            {isVi ? 'Lỗi sai cần ôn tập' : 'Mistakes to Review'}
          </Text>
          <TouchableOpacity
            onPress={showProgressWebNotice}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
              {isVi ? 'Xem chi tiết' : 'Details'}
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.background,
            borderRadius: 12,
            padding: 3,
            borderWidth: 1,
            borderColor: colors.borderLight,
            marginBottom: 12,
          }}
        >
          <TouchableOpacity
            onPress={() => setMode('skill')}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: mode === 'skill' ? colors.surface : 'transparent',
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 12, fontWeight: mode === 'skill' ? '800' : '600', color: mode === 'skill' ? colors.textPrimary : colors.textSecondary }}>
              {isVi ? 'Grammar & Kỹ năng' : 'Grammar & Skills'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('topic')}
            style={{
              flex: 1,
              paddingVertical: 7,
              borderRadius: 9,
              alignItems: 'center',
              backgroundColor: mode === 'topic' ? colors.surface : 'transparent',
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: 12, fontWeight: mode === 'topic' ? '800' : '600', color: mode === 'topic' ? colors.textPrimary : colors.textSecondary }}>
              {isVi ? 'Theo chủ đề' : 'By Topic'}
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'skill' ? (
          pickedWeaknesses.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 14 }}>
              <CheckCircle2 size={24} color="#10B981" />
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary, marginTop: 6 }}>
                {isVi ? 'Chưa ghi nhận lỗi sai cần ôn' : 'No mistakes to review'}
              </Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {pickedWeaknesses.map((item, idx) => {
                const { acc, total, wrongCount } = getWeaknessMetrics(item)
                const rawSkill = resolveWeaknessSkill(item)
                const skillName = formatSkillLabel(rawSkill, isVi)
                const title = getWeaknessTitle(item, isVi)
                return (
                  <TouchableOpacity
                    key={`${getWeaknessIdentityKey(item)}-${idx}`}
                    onPress={() => router.push(resolveSkillPracticeRoute(rawSkill) as never)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: colors.background,
                      borderWidth: 1,
                      borderColor: colors.borderLight,
                    }}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1, marginRight: 10 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                        <View style={{ backgroundColor: colors.primarySoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
                          <Text style={{ fontSize: 10, fontWeight: '800', color: colors.primary }}>{skillName}</Text>
                        </View>
                        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                          {total > 0 ? (isVi ? `Sai ${wrongCount}/${total} câu` : `${wrongCount}/${total} wrong`) : `${acc}%`}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                        {title}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: acc < 60 ? '#E11D48' : colors.textPrimary }}>
                        {acc}%
                      </Text>
                      <ChevronRight size={14} color={colors.textDisabled} />
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          )
        ) : weakTopics.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 14 }}>
            <CheckCircle2 size={24} color="#10B981" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary, marginTop: 6 }}>
              {isVi ? 'Chưa có chủ đề yếu cần ôn' : 'No weak topics yet'}
            </Text>
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {weakTopics.map((topic) => {
              const wrongCount = Math.max(0, topic.total_questions - topic.correct_count)
              return (
                <View
                  key={topic.context_id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 12,
                    borderRadius: 14,
                    backgroundColor: colors.background,
                    borderWidth: 1,
                    borderColor: colors.borderLight,
                  }}
                >
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                      {topic.context_name}
                    </Text>
                    <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>
                      {isVi ? `Sai ${wrongCount}/${topic.total_questions} câu (tất cả kỹ năng)` : `${wrongCount}/${topic.total_questions} wrong (all skills)`}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, fontWeight: '900', color: topic.accuracy < 60 ? '#E11D48' : colors.textPrimary }}>
                    {Math.round(topic.accuracy)}%
                  </Text>
                </View>
              )
            })}
          </View>
        )}
      </View>
    </View>
  )
}
