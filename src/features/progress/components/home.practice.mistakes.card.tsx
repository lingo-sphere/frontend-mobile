// Component gọn nhẹ trên Home Mobile: chỉ hiển thị Top 3 điểm yếu cần ôn ngay (kỹ năng & chủ đề) kèm lối mở báo cáo chi tiết trên Web.
import { useState, useMemo } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router } from 'expo-router'
import { ArrowRight, CheckCircle2, ChevronRight } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
import {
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
  WeaknessAnalysis,
  ContextPerformanceItem,
} from '@/features/progress/types/progress.types'

interface HomePracticeMistakesCardProps {
  weaknesses: WeaknessAnalysis[]
  contextPerformance: ContextPerformanceItem[]
}

export function HomePracticeMistakesCard({
  weaknesses,
  contextPerformance,
}: HomePracticeMistakesCardProps) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language === 'vi'
  const [mode, setMode] = useState<'skill' | 'topic'>('skill')

  // Chọn tối đa 3 lỗi sai ưu tiên đa dạng kỹ năng để người dùng bấm ôn ngay trên điện thoại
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
      if (picked.length >= 3) break
    }
    for (let i = 0; i < sorted.length; i += 1) {
      if (picked.length >= 3) break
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
      .filter((c) => !isUnclassifiedContext(c) && c.total_questions > 0 && c.accuracy < 80)
      .sort((a, b) => {
        const wrongA = Math.max(0, a.total_questions - a.correct_count)
        const wrongB = Math.max(0, b.total_questions - b.correct_count)
        return wrongB !== wrongA ? wrongB - wrongA : a.accuracy - b.accuracy
      })
      .slice(0, 3)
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
    <View style={cardStyle}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>
          {isVi ? 'Điểm yếu cần ôn ngay' : 'Weaknesses to Drill'}
        </Text>
        <TouchableOpacity
          onPress={showProgressWebNotice}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
            {isVi ? 'Phân tích trên Web' : 'Web Analytics'}
          </Text>
          <ArrowRight size={12} color={colors.primary} />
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
            {isVi ? 'Theo kỹ năng' : 'By Skill'}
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
                const isRubric = Boolean(item.is_rubric) || rawSkill === 'writing' || rawSkill === 'speaking'
                const isDictation = Boolean(item.is_dictation)
                const skillName = formatSkillLabel(rawSkill, isVi)
                const title = getWeaknessTitle(item, isVi)
                const subtitle = isRubric
                  ? total > 0
                    ? (isVi ? `${total} bài đã chấm` : `${total} graded`)
                    : `${acc}/100`
                  : total > 0
                    ? isDictation
                      ? (isVi ? `Sai ${wrongCount}/${total} từ` : `${wrongCount}/${total} words wrong`)
                      : (isVi ? `Sai ${wrongCount}/${total} câu` : `${wrongCount}/${total} wrong`)
                    : `${acc}%`
                const scoreText = isRubric ? `${acc}/100` : `${acc}%`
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
                          {subtitle}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }} numberOfLines={1}>
                        {title}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={{ fontSize: 12, fontWeight: '900', color: acc < 60 ? '#E11D48' : colors.textPrimary }}>
                        {scoreText}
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
                  key={topic.context_id}
                  onPress={handleOpenTopic}
                  activeOpacity={0.8}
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
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Text style={{ fontSize: 12, fontWeight: '900', color: topic.accuracy < 60 ? '#E11D48' : colors.textPrimary }}>
                      {Math.round(topic.accuracy)}%
                    </Text>
                    <ChevronRight size={14} color={colors.textDisabled} />
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
      )}
    </View>
  )
}
