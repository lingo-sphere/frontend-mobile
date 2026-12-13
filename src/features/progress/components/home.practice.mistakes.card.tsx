// Khối Hoạt động hôm nay & Điểm cần ôn tập tối giản trên Trang chủ di động (gộp mục tiêu ngày + lỗi sai thực tế kèm deep-link ôn trực tiếp)
import { useState, useMemo } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router } from 'expo-router'
import { CheckCircle2, ChevronRight } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useSettings } from '@/features/user/store/settings.store'
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
import {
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
  DayActivity,
  WeaknessAnalysis,
  ContextPerformanceItem,
} from '@/features/progress/types/progress.types'

interface HomePracticeMistakesCardProps {
  /** false khi API thống kê chưa trả về / lỗi: hiển thị "—" thay vì số 0 giả */
  isDailyLoaded: boolean
  dailyBreakdown: DayActivity[]
  weaknesses: WeaknessAnalysis[]
  contextPerformance: ContextPerformanceItem[]
}

export function HomePracticeMistakesCard({
  isDailyLoaded,
  dailyBreakdown,
  weaknesses,
  contextPerformance,
}: HomePracticeMistakesCardProps) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const [mode, setMode] = useState<'skill' | 'topic'>('skill')

  const todayStr = getVietnamTodayIso()
  // Chỉ lấy đúng ngày hôm nay (giờ VN); không lấy ngày khác thế vào
  const todayData = useMemo(
    () => dailyBreakdown.find((d) => d.date === todayStr),
    [dailyBreakdown, todayStr],
  )
  // Mục tiêu phút/ngày lấy từ Cài đặt của học viên (study_duration_minutes)
  const { data: settings } = useSettings()
  const dailyGoalMinutes = settings?.dailyGoal && settings.dailyGoal > 0 ? settings.dailyGoal : null

  const timeSpent = !isDailyLoaded
    ? '—'
    : todayData?.time_spent_formatted ||
      (todayData?.time_spent_minutes ? `${todayData.time_spent_minutes}p` : '0m 0s')
  const timeMinutes = todayData?.time_spent_seconds
    ? Math.round(todayData.time_spent_seconds / 60)
    : (todayData?.time_spent_minutes ?? 0)
  const exercises = todayData?.exercises_count ?? 0
  const attempts =
    todayData?.questions_attempted ?? todayData?.attempts ?? todayData?.questions_count ?? 0
  const accuracy =
    todayData?.accuracy !== undefined && attempts > 0 ? Math.round(todayData.accuracy) : null

  // Tiến độ ngày = thời gian luyện / mục tiêu phút học viên tự đặt
  const overallDailyGoal =
    isDailyLoaded && dailyGoalMinutes ? Math.min(100, Math.round((timeMinutes / dailyGoalMinutes) * 100)) : null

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
      if (picked.length >= 5) break
    }
    for (let i = 0; i < sorted.length; i += 1) {
      if (picked.length >= 5) break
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
      .slice(0, 5)
  }, [contextPerformance])

  const cardSurface = {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderCurve: 'continuous' as const,
    borderWidth: 1,
    borderColor: isDark ? colors.border : '#E6EAF2',
  }

  return (
    <View style={{ gap: 22 }}>
      <View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Hôm nay' : 'Today'}
          </Text>
          <TouchableOpacity
            onPress={showProgressWebNotice}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
              {isVi ? 'Phân tích trên Web' : 'Web Analytics'}
            </Text>
            <ChevronRight size={14} color={colors.primary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <View style={[cardSurface, { padding: 16 }]}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
              {!isDailyLoaded
                ? isVi
                  ? 'Chưa tải được thống kê hôm nay'
                  : "Today's stats unavailable"
                : dailyGoalMinutes
                  ? isVi
                    ? `${timeMinutes}/${dailyGoalMinutes} phút mục tiêu hôm nay`
                    : `${timeMinutes}/${dailyGoalMinutes} min of today's goal`
                  : attempts > 0
                    ? isVi
                      ? `Đã luyện ${attempts} câu hỏi hôm nay`
                      : `${attempts} questions practiced today`
                    : isVi
                      ? 'Bắt đầu phiên đầu tiên trong ngày'
                      : 'Start your first session today'}
            </Text>
            <Text
              style={{
                fontSize: 13.5,
                fontWeight: '900',
                color: (overallDailyGoal ?? 0) >= 100 ? '#10B981' : colors.primary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {overallDailyGoal !== null ? `${overallDailyGoal}%` : '—'}
            </Text>
          </View>

          <View
            style={{
              height: 6,
              width: '100%',
              borderRadius: 999,
              backgroundColor: colors.surfaceSubtle,
              overflow: 'hidden',
              marginBottom: 16,
            }}
          >
            <View
              style={{
                height: '100%',
                borderRadius: 999,
                backgroundColor: (overallDailyGoal ?? 0) >= 100 ? '#10B981' : colors.primary,
                width: `${Math.max(overallDailyGoal ?? 0, timeMinutes > 0 ? 6 : 0)}%`,
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '900',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {timeSpent}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 2 }}>
                {isVi ? 'Thời gian' : 'Time'}
              </Text>
            </View>

            <View style={{ width: 1, height: 28, backgroundColor: colors.borderLight }} />

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '900',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {isDailyLoaded ? exercises : '—'}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 2 }}>
                {isVi ? 'Số bài' : 'Sessions'}
              </Text>
            </View>

            <View style={{ width: 1, height: 28, backgroundColor: colors.borderLight }} />

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '900',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {accuracy !== null ? `${accuracy}%` : '—'}
              </Text>
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 2 }}>
                {isVi ? 'Chính xác' : 'Accuracy'}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              gap: 8,
              marginTop: 14,
              paddingTop: 12,
              borderTopWidth: 1,
              borderTopColor: colors.borderLight,
            }}
          >
            {[
              { label: isVi ? 'Ôn từ vựng' : 'Vocab', route: '/(tabs)/vocabulary' },
              { label: isVi ? 'Đề thi đầu vào' : 'Placement Test', route: '/placement-test' },
              { label: isVi ? 'Luyện kỹ năng' : 'Practice', route: '/(tabs)/practice' },
            ].map((action) => (
              <TouchableOpacity
                key={action.route}
                onPress={() => router.push(action.route as never)}
                activeOpacity={0.78}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 11,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surfaceSubtle,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{ fontSize: 11.5, fontWeight: '700', color: colors.textPrimary }}
                  numberOfLines={1}
                >
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Điểm cần ôn tập' : 'Areas to Review'}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/practice/mistakes')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
              {isVi ? 'Sổ lỗi sai' : 'Mistakes'}
            </Text>
            <ChevronRight size={14} color={colors.primary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <View style={[cardSurface, { padding: 14 }]}>
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: isDark ? colors.surfaceSubtle : '#ECEFF4',
              borderRadius: 11,
              borderCurve: 'continuous',
              padding: 3,
              marginBottom: 10,
            }}
          >
            {(['skill', 'topic'] as const).map((tabKey) => {
              const active = mode === tabKey
              return (
                <TouchableOpacity
                  key={tabKey}
                  onPress={() => setMode(tabKey)}
                  activeOpacity={0.82}
                  style={{
                    flex: 1,
                    paddingVertical: 6.5,
                    borderRadius: 8,
                    borderCurve: 'continuous',
                    alignItems: 'center',
                    backgroundColor: active ? colors.surface : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? '800' : '600',
                      color: active ? colors.textPrimary : colors.textSecondary,
                    }}
                    numberOfLines={1}
                  >
                    {tabKey === 'skill'
                      ? isVi
                        ? 'Kỹ năng & Ngữ pháp'
                        : 'Skills & Grammar'
                      : isVi
                        ? 'Theo chủ đề'
                        : 'By Topic'}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          {mode === 'skill' ? (
            pickedWeaknesses.length === 0 ? (
              <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                <CheckCircle2 size={22} color="#10B981" strokeWidth={2} />
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '700',
                    color: colors.textSecondary,
                    marginTop: 6,
                  }}
                >
                  {isVi ? 'Chưa có điểm yếu cần ôn trong 30 ngày qua' : 'No weak points in the last 30 days'}
                </Text>
              </View>
            ) : (
              <View>
                {pickedWeaknesses.map((item, idx) => {
                  const { acc, total, wrongCount } = getWeaknessMetrics(item)
                  const rawSkill = resolveWeaknessSkill(item)
                  const isRubric =
                    Boolean(item.is_rubric) || rawSkill === 'writing' || rawSkill === 'speaking'
                  const isDictation = Boolean(item.is_dictation)
                  const skillName = formatSkillLabel(rawSkill, isVi)
                  const title = getWeaknessTitle(item, isVi)
                  const subtitle = isRubric
                    ? total > 0
                      ? isVi
                        ? `${total} bài đã chấm`
                        : `${total} graded`
                      : `${acc}/100`
                    : total > 0
                      ? isDictation
                        ? isVi
                          ? `Sai ${wrongCount}/${total} từ`
                          : `${wrongCount}/${total} words wrong`
                        : isVi
                          ? `Sai ${wrongCount}/${total} câu`
                          : `${wrongCount}/${total} missed`
                      : `${acc}%`
                  const scoreText = isRubric ? `${acc}/100` : `${acc}%`
                  const isLast = idx === pickedWeaknesses.length - 1

                  const handleOpenWeakSkill = () => {
                    const rawTarget = String(item.target_id || item.dimension_id || '').trim()
                    if (rawSkill === 'grammar' && rawTarget && rawTarget !== 'general') {
                      router.push({ pathname: '/practice/grammar', params: { grammar_knowledge_id: rawTarget } } as never)
                      return
                    }
                    if (rawSkill === 'pronunciation' && rawTarget && rawTarget !== 'general' && rawTarget.length <= 12) {
                      const cleanSym = rawTarget.replace(/^\/+|\/+$/g, '').trim()
                      router.push({ pathname: '/vocabulary/ipa', params: { phoneme: cleanSym, action: 'practice' } } as never)
                      return
                    }
                    if (rawSkill === 'listening' && rawTarget) {
                      const upper = rawTarget.toUpperCase().replace(/[\s-]+/g, '_')
                      const kindParam =
                        upper.includes('DICTATION') || isDictation
                          ? 'dictation'
                          : upper.includes('PART_1') || upper === 'PICTURE_DESCRIPTION'
                            ? 'part1'
                            : upper.includes('PART_2') || upper === 'QUESTION_RESPONSE'
                              ? 'part2'
                              : upper.includes('PART_3') || upper.includes('CONVERSATION')
                                ? 'part3'
                                : upper.includes('PART_4') || upper.includes('TALK')
                                  ? 'part4'
                                  : undefined
                      router.push(
                        (kindParam
                          ? { pathname: '/practice/listening', params: { kind: kindParam } }
                          : '/practice/listening') as never,
                      )
                      return
                    }
                    if (rawSkill === 'reading' && rawTarget && rawTarget !== 'general') {
                      router.push({ pathname: '/practice/reading', params: { exercise_type: rawTarget } } as never)
                      return
                    }
                    if (rawSkill === 'vocabulary') {
                      router.push({
                        pathname: '/vocabulary/srs-review',
                        params: { sourceType: 'WRONG_WORDS', sessionType: 'REVIEW', mode: 'SMART_ADAPTIVE' },
                      } as never)
                      return
                    }
                    router.push(resolveSkillPracticeRoute(rawSkill) as never)
                  }

                  return (
                    <TouchableOpacity
                      key={`${getWeaknessIdentityKey(item)}-${idx}`}
                      onPress={handleOpenWeakSkill}
                      activeOpacity={0.75}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingVertical: 11,
                        borderBottomWidth: isLast ? 0 : 1,
                        borderBottomColor: colors.borderLight,
                        gap: 10,
                      }}
                    >
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text
                          style={{
                            fontSize: 13.5,
                            fontWeight: '700',
                            color: colors.textPrimary,
                          }}
                          numberOfLines={1}
                        >
                          {title}
                        </Text>
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '500',
                            color: colors.textSecondary,
                            marginTop: 2,
                            fontVariant: ['tabular-nums'],
                          }}
                          numberOfLines={1}
                        >
                          {skillName} · {subtitle}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '800',
                            color: acc < 60 ? '#E11D48' : colors.textPrimary,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {scoreText}
                        </Text>
                        <ChevronRight size={15} color={colors.textTertiary} />
                      </View>
                    </TouchableOpacity>
                  )
                })}
              </View>
            )
          ) : weakTopics.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 16 }}>
              <CheckCircle2 size={22} color="#10B981" strokeWidth={2} />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '700',
                  color: colors.textSecondary,
                  marginTop: 6,
                }}
              >
                {isVi ? 'Chưa có chủ đề yếu trong 30 ngày qua' : 'No weak topics in the last 30 days'}
              </Text>
            </View>
          ) : (
            <View>
              {weakTopics.map((topic, idx) => {
                const wrong = Math.max(0, topic.total_questions - topic.correct_count)
                const acc = Math.round(topic.accuracy)
                const isLast = idx === weakTopics.length - 1
                const primaryDomain = String(topic.domains?.[0] || '').trim().toLowerCase()
                const handleOpenTopic = () => {
                  if (primaryDomain === 'reading') {
                    router.push({ pathname: '/practice/reading', params: { context_id: topic.context_id } } as never)
                  } else if (primaryDomain === 'listening') {
                    router.push({ pathname: '/practice/listening', params: { context_id: topic.context_id } } as never)
                  } else if (primaryDomain === 'grammar') {
                    router.push({ pathname: '/practice/grammar', params: { context_id: topic.context_id } } as never)
                  } else if (primaryDomain === 'writing') {
                    router.push({ pathname: '/practice/writing', params: { context_id: topic.context_id } } as never)
                  } else if (primaryDomain === 'speaking') {
                    router.push({ pathname: '/practice/speaking', params: { context_id: topic.context_id } } as never)
                  } else {
                    router.push('/practice/mistakes' as never)
                  }
                }

                return (
                  <TouchableOpacity
                    key={`${topic.context_id}-${idx}`}
                    onPress={handleOpenTopic}
                    activeOpacity={0.75}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 11,
                      borderBottomWidth: isLast ? 0 : 1,
                      borderBottomColor: colors.borderLight,
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text
                        style={{
                          fontSize: 13.5,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                        numberOfLines={1}
                      >
                        {topic.context_name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '500',
                          color: colors.textSecondary,
                          marginTop: 2,
                          fontVariant: ['tabular-nums'],
                        }}
                        numberOfLines={1}
                      >
                        {isVi
                          ? `Sai ${wrong}/${topic.total_questions} câu`
                          : `${wrong}/${topic.total_questions} missed`}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '800',
                          color: acc < 60 ? '#E11D48' : colors.textPrimary,
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {acc}%
                      </Text>
                      <ChevronRight size={15} color={colors.textTertiary} />
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          )}
        </View>
      </View>
    </View>
  )
}
