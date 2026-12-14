// Phần bổ sung cho màn hình xem lại bài kiểm tra khóa học: lịch sử các lần làm, ôn tập theo kỹ năng và gợi ý khóa học tiếp theo.
import { useMemo, useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { router, type Href } from 'expo-router'
import { Image as ExpoImage } from 'expo-image'
import { History, Crown, Sparkles, ChevronRight, Target } from 'lucide-react-native'
import { AppModal } from '@/components/ui/modal/app.modal'
import { useTheme } from '@/contexts/theme.context'
import { courseService } from '@/features/courses/services/course.service'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { useCourseDetailQuery } from '@/features/courses/hooks/use.courses.query'
import { resolveMediaUrl } from '@/lib/media.utils'

interface AttemptQuestion {
  questionText: string
  isCorrect: boolean
  audioUrl?: string
}

interface AttemptRecord {
  attempt_id?: string
  test_type?: string
  score?: number
  correct_count?: number
  total_questions?: number
  is_passed?: boolean
  submitted_at?: string
}

interface CourseAttemptExtrasProps {
  courseId: string
  testType: string
  moduleId?: string
  isPassed: boolean
  questions: AttemptQuestion[]
  skillScores: Record<string, number>
}

const SKILL_ROUTES: Record<string, Href> = {
  LISTENING: '/practice/listening',
  READING: '/practice/reading',
  SPEAKING: '/practice/speaking',
  WRITING: '/practice/writing',
  GRAMMAR: '/practice/grammar',
  VOCABULARY: '/vocabulary/decks',
}

// Nhận diện kỹ năng của câu hỏi giống web: theo nhãn đề, số Part hoặc file audio
function questionSkill(q: AttemptQuestion): string {
  const text = q.questionText || ''
  const part = Number(text.match(/^\s*\[\s*Part\s*([1-7])\b/i)?.[1])
  if (part >= 1 && part <= 4) return 'LISTENING'
  if (part >= 5 && part <= 7) return 'READING'
  if (/^\s*\[[^\]]*(\bLISTENING\b|ĐỀ (?:THI|KIỂM TRA) NGHE)[^\]]*\]/i.test(text)) return 'LISTENING'
  if (/^\s*\[[^\]]*(\bREADING\b|ĐỀ (?:THI|KIỂM TRA) ĐỌC)[^\]]*\]/i.test(text)) return 'READING'
  if (q.audioUrl) return 'LISTENING'
  return 'GENERAL'
}

export function CourseAttemptExtras({ courseId, testType, moduleId, isPassed, questions, skillScores }: CourseAttemptExtrasProps) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const [showHistory, setShowHistory] = useState(false)
  const isFinalTest = testType === 'final-test'
  const locale = (i18n.language || 'vi').toLowerCase().startsWith('en') ? 'en-US' : 'vi-VN'

  const { data: course } = useCourseDetailQuery(courseId, Boolean(courseId))
  const { data: progress } = useQuery({
    queryKey: [...courseKeys.detail(courseId), 'progress-detail'],
    queryFn: () => courseService.getCourseProgressDetail(courseId),
    enabled: Boolean(courseId),
    staleTime: 60 * 1000,
  })

  const { attempts, bestScore } = useMemo(() => {
    if (isFinalTest) {
      const list = (progress?.course_progress?.final_test_attempts || []) as AttemptRecord[]
      return { attempts: list, bestScore: Number(progress?.course_progress?.final_test_score || 0) }
    }
    const moduleProgress = progress?.modules_progress?.find((m) => String(m.module_id) === String(moduleId))
    const list = ((moduleProgress?.attempts || []) as AttemptRecord[]).filter(
      (a) => !a.test_type || a.test_type === testType,
    )
    const best = testType === 'post-mini' ? moduleProgress?.post_mini_score : moduleProgress?.challenge_score
    return { attempts: list, bestScore: Number(best || 0) }
  }, [progress, isFinalTest, moduleId, testType])

  const sortedAttempts = useMemo(
    () => [...attempts].sort((a, b) => (Date.parse(b.submitted_at || '') || 0) - (Date.parse(a.submitted_at || '') || 0)),
    [attempts],
  )

  const passingScore = useMemo(() => {
    if (isFinalTest) return Number(course?.final_test_passing_score || 70)
    const courseModule = course?.modules?.find((m) => String(m._id || m.id) === String(moduleId))
    const value = testType === 'post-mini' ? courseModule?.post_mini_passing_score : courseModule?.challenge_passing_score
    return Number(value || 70)
  }, [course, isFinalTest, moduleId, testType])

  // Gom câu sai theo kỹ năng và kỹ năng có điểm dưới chuẩn để gợi ý ôn đúng chỗ
  const skillGroups = useMemo(() => {
    const groups = new Map<string, { count: number; score?: number }>()
    for (const q of questions) {
      if (q.isCorrect) continue
      const skill = questionSkill(q)
      if (!SKILL_ROUTES[skill]) continue
      groups.set(skill, { ...groups.get(skill), count: (groups.get(skill)?.count || 0) + 1 })
    }
    for (const [skill, score] of Object.entries(skillScores || {})) {
      const key = skill.toUpperCase()
      if (!SKILL_ROUTES[key] || !Number.isFinite(score)) continue
      const group = groups.get(key)
      if (group) group.score = score
      else if (score < passingScore) groups.set(key, { count: 0, score })
    }
    return [...groups].sort((a, b) => (a[1].score ?? 101) - (b[1].score ?? 101) || b[1].count - a[1].count)
  }, [questions, skillScores, passingScore])

  const { data: recommended } = useQuery({
    queryKey: ['course-next-recommendations', courseId, course?.category],
    queryFn: () => courseService.getRecommendedCourses({ current_course_id: courseId, category: course?.category }),
    enabled: Boolean(isFinalTest && isPassed && courseId && course),
    staleTime: 10 * 60 * 1000,
  })
  const nextCourses = (recommended?.recommendations || [])
    .filter((c) => String(c._id || c.id) !== String(courseId))
    .slice(0, 3)

  const skillName = (skill: string) => t(`examHistory.skill${skill.charAt(0)}${skill.slice(1).toLowerCase()}`)

  return (
    <View className="gap-3 mb-3">
      <View className="bg-surface rounded-3xl p-4 border border-border/80 flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-2xl bg-warningSoft items-center justify-center">
          <History size={19} color={colors.warning} />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-black text-textPrimary">{t('examHistory.attemptHistoryTitle')}</Text>
          <Text className="text-[11px] text-textSecondary mt-0.5">
            {t('examHistory.attemptHistorySummary', {
              count: attempts.length,
              best: bestScore > 0 ? `${bestScore}%` : '--',
              passing: `${passingScore}%`,
            })}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setShowHistory(true)}
          accessibilityRole="button"
          activeOpacity={0.75}
          className="px-3 py-2 rounded-xl bg-surfaceSubtle border border-border"
        >
          <Text className="text-xs font-bold text-textPrimary">{t('examHistory.viewHistory')}</Text>
        </TouchableOpacity>
      </View>

      {nextCourses.length > 0 ? (
        <View className="bg-surface rounded-3xl p-4 border border-primary/25 gap-3">
          <View className="flex-row items-center gap-2">
            <Sparkles size={17} color={colors.primary} />
            <View className="flex-1">
              <Text className="text-sm font-black text-textPrimary">{t('examHistory.nextCoursesTitle')}</Text>
              <Text className="text-[11px] text-textSecondary mt-0.5">{t('examHistory.nextCoursesDesc')}</Text>
            </View>
          </View>
          {nextCourses.map((c) => {
            const id = String(c._id || c.id || '')
            return (
              <TouchableOpacity
                key={id}
                onPress={() => router.push({ pathname: '/course/[courseId]', params: { courseId: id } })}
                activeOpacity={0.8}
                accessibilityRole="button"
                className="flex-row items-center gap-3 p-2.5 rounded-2xl bg-surfaceSubtle border border-border/70"
              >
                {c.thumbnail_url ? (
                  <ExpoImage
                    source={{ uri: resolveMediaUrl(c.thumbnail_url) }}
                    style={{ width: 56, height: 40, borderRadius: 10 }}
                    contentFit="cover"
                  />
                ) : null}
                <View className="flex-1">
                  <Text className="text-xs font-bold text-textPrimary" numberOfLines={2}>{c.title}</Text>
                  {c.recommendation_reason ? (
                    <Text className="text-[10.5px] text-textSecondary mt-0.5" numberOfLines={2}>{c.recommendation_reason}</Text>
                  ) : null}
                </View>
                <ChevronRight size={16} color={colors.textTertiary} />
              </TouchableOpacity>
            )
          })}
        </View>
      ) : null}

      {skillGroups.length > 0 ? (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 gap-2.5">
          <View className="flex-row items-center gap-2">
            <Target size={17} color={colors.primary} />
            <Text className="text-sm font-black text-textPrimary flex-1">{t('examHistory.skillReviewTitle')}</Text>
          </View>
          <Text className="text-[11px] text-textSecondary leading-relaxed">{t('examHistory.skillReviewDesc')}</Text>
          {skillGroups.map(([skill, group]) => (
            <View key={skill} className="flex-row items-center justify-between gap-3 p-3 rounded-2xl bg-surfaceSubtle">
              <View className="flex-1">
                <Text className="text-xs font-bold text-textPrimary">{skillName(skill)}</Text>
                <Text className="text-[11px] text-textSecondary mt-0.5">
                  {[
                    group.score !== undefined ? t('examHistory.skillScoreLine', { score: group.score }) : '',
                    group.count > 0 ? t('examHistory.skillWrongLine', { count: group.count }) : '',
                  ].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => router.push(SKILL_ROUTES[skill])}
                accessibilityRole="button"
                activeOpacity={0.75}
                className="px-3 py-2 rounded-xl bg-primarySoft border border-primary/25"
              >
                <Text className="text-xs font-bold text-primary">{t('examHistory.practiceSkill', { skill: skillName(skill) })}</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      ) : null}

      <AppModal
        visible={showHistory}
        onClose={() => setShowHistory(false)}
        title={t('examHistory.attemptHistoryTitle')}
        icon={<History size={20} color={colors.warning} />}
      >
        <View className="gap-2">
          {sortedAttempts.length === 0 ? (
            <Text className="text-xs text-textSecondary text-center py-6">{t('examHistory.noAttemptsYet')}</Text>
          ) : (
            sortedAttempts.map((a, idx) => {
              const score = Number(a.score || 0)
              const passed = typeof a.is_passed === 'boolean' ? a.is_passed : score >= passingScore
              const isRecord = bestScore > 0 && score === bestScore
              const date = a.submitted_at ? new Date(a.submitted_at) : null
              return (
                <View
                  key={a.attempt_id || String(idx)}
                  className={`flex-row items-center gap-3 p-3 rounded-2xl border ${isRecord ? 'bg-warningSoft border-warning/40' : 'bg-surfaceSubtle border-border/70'}`}
                >
                  <View className={`w-9 h-9 rounded-xl items-center justify-center ${isRecord ? 'bg-warning' : 'bg-surface border border-border'}`}>
                    {isRecord ? (
                      <Crown size={16} color="#FFFFFF" />
                    ) : (
                      <Text className="text-[11px] font-black text-textSecondary">#{sortedAttempts.length - idx}</Text>
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-textPrimary">
                      {date && !Number.isNaN(date.getTime())
                        ? date.toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                        : '--'}
                    </Text>
                    {typeof a.correct_count === 'number' && typeof a.total_questions === 'number' ? (
                      <Text className="text-[11px] text-textSecondary mt-0.5">
                        {t('examHistory.attemptCorrectLine', { correct: a.correct_count, total: a.total_questions })}
                      </Text>
                    ) : null}
                  </View>
                  <View className="items-end">
                    <Text className={`text-sm font-black ${passed ? 'text-success' : 'text-error'}`}>{score}%</Text>
                    <Text className={`text-[10px] font-bold ${passed ? 'text-success' : 'text-error'}`}>
                      {passed ? t('examHistory.attemptPassed') : t('examHistory.attemptFailed')}
                    </Text>
                  </View>
                </View>
              )
            })
          )}
        </View>
      </AppModal>
    </View>
  )
}
