// Màn hình kết quả bài kiểm tra khóa học: hero vòng điểm gradient, chỉ số, điểm kỹ năng, Gia sư AI và xem lại từng câu
import { useMemo, useState, type ReactNode } from 'react'
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Target,
  Sparkles,
  History,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  BookmarkCheck,
  Headphones,
  BookOpen,
  Bot,
  ArrowRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { skillFloorRows, skillLabel } from '@/features/courses/lib/assessment.lifecycle'
import { parseExamQuestionText } from '@/features/courses/lib/exam.question.text'

type ReviewFilter = 'all' | 'wrong' | 'correct'

export interface CourseExamResultViewProps {
  result: { score: number | undefined; passed: boolean; correctCount: number; totalQuestions: number }
  title: string
  subtitle: string
  passingScore: number | null
  skillScores: Record<string, number>
  minimumScores: Record<string, number>
  attempts: Array<Record<string, unknown>>
  gradedQuestions: Array<Record<string, unknown>>
  fallbackQuestionText: (index: number) => string
  skillFeedback?: ReactNode
  isLoadingAi: boolean
  onExplainMistakes: () => void
  onOpenMistakeVault: () => void
  onRetry: () => void
  onBack: () => void
  isRetryDisabled?: boolean
}

export function CourseExamResultView({
  result,
  title,
  subtitle,
  passingScore,
  skillScores,
  minimumScores,
  attempts,
  gradedQuestions,
  fallbackQuestionText,
  skillFeedback,
  isLoadingAi,
  onExplainMistakes,
  onOpenMistakeVault,
  onRetry,
  onBack,
  isRetryDisabled,
}: CourseExamResultViewProps) {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const [showHistory, setShowHistory] = useState(false)
  const [filter, setFilter] = useState<ReviewFilter>('all')
  const [expanded, setExpanded] = useState<Record<number, boolean>>({})

  const score = Math.max(0, Math.min(100, Number(result.score ?? 0)))
  const wrongCount = Math.max(0, result.totalQuestions - result.correctCount)
  const passed = result.passed

  const heroFrom = passed ? '#059669' : '#E11D48'
  const heroTo = passed ? '#10B981' : '#F97316'

  const skillRows = useMemo(() => {
    const floors = skillFloorRows(skillScores, minimumScores)
    const keys = new Set([...Object.keys(skillScores).map((k) => k.toUpperCase()), ...floors.map((f) => f.skill.toUpperCase())])
    return [...keys].map((key) => {
      const found = Object.entries(skillScores).find(([k]) => k.toUpperCase() === key)
      const floor = floors.find((f) => f.skill.toUpperCase() === key)
      const value = found ? Number(found[1]) : null
      return { key, score: value, floor: floor?.floor ?? null, met: floor ? floor.met : null }
    })
  }, [skillScores, minimumScores])

  const reviewItems = useMemo(
    () =>
      gradedQuestions
        .map((gq, idx) => {
          const qIndex = Number(gq.question_index ?? idx)
          const { body, skill } = parseExamQuestionText(gq.question_text || fallbackQuestionText(idx))
          return {
            key: idx,
            number: qIndex + 1,
            ok: Boolean(gq.is_correct),
            body,
            skill,
            selected: String(gq.selected_option || '—'),
            correct: String(gq.correct_answer || '—'),
            explanation: typeof gq.explanation === 'string' ? gq.explanation : '',
          }
        })
        .filter((item) => (filter === 'all' ? true : filter === 'wrong' ? !item.ok : item.ok)),
    [gradedQuestions, filter, fallbackQuestionText],
  )

  const sortedAttempts = useMemo(
    () =>
      [...attempts].sort((a, b) => {
        const ta = Date.parse(String(a.submitted_at || ''))
        const tb = Date.parse(String(b.submitted_at || ''))
        return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0)
      }),
    [attempts],
  )

  // Vòng tròn điểm
  const ringSize = 132
  const stroke = 11
  const radius = (ringSize - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (score / 100) * circumference

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        {/* HERO */}
        <View className="mx-4 mt-2 rounded-[28px] overflow-hidden">
          <Svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
            <Defs>
              <LinearGradient id="resultHero" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor={heroFrom} />
                <Stop offset="100%" stopColor={heroTo} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#resultHero)" />
            <Circle cx="92%" cy="8%" r="80" fill="#ffffff" fillOpacity={0.08} />
            <Circle cx="4%" cy="96%" r="60" fill="#ffffff" fillOpacity={0.07} />
          </Svg>

          <View className="flex-row items-center px-4 pt-3.5">
            <TouchableOpacity
              onPress={onBack}
              className="w-9 h-9 rounded-full bg-white/20 items-center justify-center"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <ArrowLeft size={18} color="#ffffff" strokeWidth={2.4} />
            </TouchableOpacity>
            <Text className="flex-1 text-center text-white/85 text-[12px] font-bold mr-9" numberOfLines={1}>
              {subtitle}
            </Text>
          </View>

          <View className="items-center pt-3 pb-6 px-5">
            <View style={{ width: ringSize, height: ringSize }} className="items-center justify-center">
              <Svg width={ringSize} height={ringSize} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
                <Circle cx={ringSize / 2} cy={ringSize / 2} r={radius} stroke="#ffffff" strokeOpacity={0.22} strokeWidth={stroke} fill="none" />
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke="#ffffff"
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={`${dash} ${circumference}`}
                  fill="none"
                />
              </Svg>
              <Text className="text-white text-[38px] font-black" style={{ fontVariant: ['tabular-nums'], letterSpacing: -1 }}>
                {score}
                <Text className="text-[18px]">%</Text>
              </Text>
              <Text className="text-white/80 text-[10.5px] font-bold -mt-1">{t('courseExam.scoreLabel')}</Text>
            </View>

            <View className="flex-row items-center gap-1.5 mt-4">
              {passed ? <CheckCircle2 size={18} color="#ffffff" strokeWidth={2.6} /> : <XCircle size={18} color="#ffffff" strokeWidth={2.6} />}
              <Text className="text-white text-[19px] font-black">{title}</Text>
            </View>
            {passingScore != null ? (
              <View className="flex-row items-center gap-1 mt-2 px-3 py-1 rounded-full bg-white/20">
                <Target size={12} color="#ffffff" strokeWidth={2.6} />
                <Text className="text-white text-[11px] font-extrabold">
                  {t('courseExam.passMarkLabel', { score: passingScore })}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* STATS */}
        <View className="flex-row gap-2.5 mx-4 mt-3.5">
          <StatTile value={result.correctCount} label={isVi ? 'Câu đúng' : 'Correct'} color={colors.success} bg="bg-successSoft" />
          <StatTile value={wrongCount} label={isVi ? 'Câu sai' : 'Wrong'} color={colors.error} bg="bg-errorSoft" />
          <StatTile value={result.totalQuestions} label={isVi ? 'Tổng số câu' : 'Questions'} color={colors.primary} bg="bg-primarySoft" />
        </View>

        {/* SKILL SCORES */}
        {skillRows.length > 0 ? (
          <Section title={isVi ? 'Điểm theo kỹ năng' : 'Skill scores'}>
            <View className="bg-surface rounded-3xl border border-border/70 p-4 gap-3.5">
              {skillRows.map((row) => {
                const pct = row.score == null ? 0 : Math.max(0, Math.min(100, row.score))
                const barColor = row.met === false ? colors.error : row.met ? colors.success : colors.primary
                return (
                  <View key={row.key} className="gap-1.5">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        {row.key === 'LISTENING' ? (
                          <Headphones size={13} color={colors.textSecondary} strokeWidth={2.4} />
                        ) : (
                          <BookOpen size={13} color={colors.textSecondary} strokeWidth={2.4} />
                        )}
                        <Text className="text-[12.5px] font-bold text-textPrimary">{skillLabel(row.key, isVi)}</Text>
                        {row.met !== null ? (
                          row.met ? (
                            <CheckCircle2 size={12} color={colors.success} strokeWidth={2.6} />
                          ) : (
                            <XCircle size={12} color={colors.error} strokeWidth={2.6} />
                          )
                        ) : null}
                      </View>
                      <Text className="text-[12.5px] font-black text-textPrimary" style={{ fontVariant: ['tabular-nums'] }}>
                        {row.score ?? '—'}
                        <Text className="text-textTertiary font-bold">/100</Text>
                      </Text>
                    </View>
                    <View className="h-2.5 rounded-full bg-surfaceSubtle overflow-visible justify-center">
                      <View className="h-2.5 rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
                      {row.floor != null ? (
                        <View
                          className="absolute w-[3px] h-4 rounded-full bg-textPrimary/70"
                          style={{ left: `${Math.max(0, Math.min(100, row.floor))}%`, marginLeft: -1.5 }}
                        />
                      ) : null}
                    </View>
                    {row.floor != null ? (
                      <Text className="text-[10.5px] text-textTertiary font-semibold">
                        {t('courseExam.minimumShort')} {row.floor}/100
                      </Text>
                    ) : null}
                  </View>
                )
              })}
            </View>
          </Section>
        ) : null}

        {skillFeedback ? <View className="mx-4 mt-3 gap-3">{skillFeedback}</View> : null}

        {/* AI TUTOR */}
        {wrongCount > 0 ? (
          <View className="mx-4 mt-4 rounded-3xl overflow-hidden">
            <Svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
              <Defs>
                <LinearGradient id="aiCard" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={isDark ? '#4C1D95' : '#7C3AED'} />
                  <Stop offset="100%" stopColor={isDark ? '#312E81' : colors.primary} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#aiCard)" />
              <Circle cx="95%" cy="0%" r="70" fill="#ffffff" fillOpacity={0.1} />
            </Svg>
            <View className="p-4">
              <View className="flex-row items-center gap-2.5">
                <View className="w-10 h-10 rounded-2xl bg-white/20 items-center justify-center">
                  <Bot size={20} color="#ffffff" strokeWidth={2.2} />
                </View>
                <View className="flex-1">
                  <Text className="text-white text-[14px] font-black">{isVi ? 'Gia sư AI' : 'AI Tutor'}</Text>
                  <Text className="text-white/80 text-[11.5px] font-medium leading-4">
                    {isVi
                      ? `Phân tích vì sao bạn sai ${wrongCount} câu và cách tránh bẫy lần sau`
                      : `Find out why you missed ${wrongCount} questions and how to avoid the traps`}
                  </Text>
                </View>
              </View>
              <View className="flex-row gap-2 mt-3.5">
                <TouchableOpacity
                  onPress={onExplainMistakes}
                  disabled={isLoadingAi}
                  activeOpacity={0.85}
                  className="flex-1 flex-row items-center justify-center gap-1.5 py-3 rounded-2xl bg-white"
                >
                  {isLoadingAi ? (
                    <ActivityIndicator size="small" color="#7C3AED" />
                  ) : (
                    <>
                      <Sparkles size={15} color="#7C3AED" strokeWidth={2.4} />
                      <Text className="text-[12.5px] font-black" style={{ color: '#6D28D9' }}>
                        {isVi ? `Giải thích ${wrongCount} câu sai` : `Explain ${wrongCount} mistakes`}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={onOpenMistakeVault}
                  activeOpacity={0.8}
                  className="flex-row items-center justify-center gap-1.5 px-3.5 py-3 rounded-2xl bg-white/15 border border-white/30"
                >
                  <BookmarkCheck size={15} color="#ffffff" strokeWidth={2.4} />
                  <Text className="text-white text-[12px] font-extrabold">{isVi ? 'Sổ tay' : 'Vault'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : null}

        {/* ATTEMPT HISTORY */}
        {sortedAttempts.length > 0 ? (
          <View className="mx-4 mt-4 bg-surface rounded-3xl border border-border/70 overflow-hidden">
            <TouchableOpacity
              onPress={() => setShowHistory((v) => !v)}
              activeOpacity={0.7}
              className="flex-row items-center gap-2.5 px-4 py-3.5"
            >
              <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center">
                <History size={15} color={colors.primary} strokeWidth={2.4} />
              </View>
              <Text className="flex-1 text-[13px] font-extrabold text-textPrimary">
                {isVi ? 'Lịch sử làm bài' : 'Attempt history'}
              </Text>
              <View className="px-2 py-0.5 rounded-full bg-surfaceSubtle mr-1">
                <Text className="text-[11px] font-black text-textSecondary">{sortedAttempts.length}</Text>
              </View>
              {showHistory ? (
                <ChevronUp size={18} color={colors.textTertiary} />
              ) : (
                <ChevronDown size={18} color={colors.textTertiary} />
              )}
            </TouchableOpacity>
            {showHistory ? (
              <View className="px-4 pb-3">
                {sortedAttempts.map((att, idx) => {
                  const raw = typeof att.submitted_at === 'string' ? att.submitted_at : ''
                  const date = raw ? new Date(raw) : null
                  const dateText =
                    date && !Number.isNaN(date.getTime())
                      ? date.toLocaleString(isVi ? 'vi-VN' : 'en-US', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''
                  const ok = Boolean(att.is_passed)
                  const attSkills =
                    att.skill_scores && typeof att.skill_scores === 'object' && !Array.isArray(att.skill_scores)
                      ? Object.entries(att.skill_scores as Record<string, unknown>).filter(
                          ([, v]) => typeof v === 'number' && Number.isFinite(v),
                        )
                      : []
                  const isLast = idx === sortedAttempts.length - 1
                  return (
                    <View key={String(att.attempt_id || att._id || idx)} className="flex-row gap-3">
                      <View className="items-center w-4">
                        <View className={`w-3 h-3 rounded-full mt-1 ${ok ? 'bg-success' : 'bg-error'}`} />
                        {!isLast ? <View className="flex-1 w-[2px] bg-border my-1" /> : null}
                      </View>
                      <View className={`flex-1 ${isLast ? '' : 'pb-3'}`}>
                        <View className="flex-row items-center justify-between">
                          <Text className="text-[12.5px] font-extrabold text-textPrimary">
                            {isVi ? 'Lần' : 'Attempt'} {sortedAttempts.length - idx} ·{' '}
                            <Text style={{ fontVariant: ['tabular-nums'] }}>{String(att.score ?? 0)}%</Text>
                          </Text>
                          <Text className={`text-[10.5px] font-black ${ok ? 'text-success' : 'text-error'}`}>
                            {ok ? (isVi ? 'ĐẠT' : 'PASSED') : isVi ? 'CHƯA ĐẠT' : 'NOT PASSED'}
                          </Text>
                        </View>
                        {dateText ? <Text className="text-[11px] text-textTertiary mt-0.5">{dateText}</Text> : null}
                        {attSkills.length > 0 ? (
                          <Text className="text-[11px] text-textSecondary mt-0.5">
                            {attSkills.map(([k, v]) => `${skillLabel(k, isVi)} ${String(v)}`).join(' · ')}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  )
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* REVIEW */}
        {gradedQuestions.length > 0 ? (
          <Section title={isVi ? `Xem lại từng câu (${gradedQuestions.length})` : `Review (${gradedQuestions.length})`}>
            <View className="flex-row gap-1.5 mb-3">
              {(
                [
                  { id: 'all', label: isVi ? 'Tất cả' : 'All', count: gradedQuestions.length },
                  { id: 'wrong', label: isVi ? 'Sai' : 'Wrong', count: wrongCount },
                  { id: 'correct', label: isVi ? 'Đúng' : 'Correct', count: result.correctCount },
                ] as const
              ).map((f) => {
                const active = filter === f.id
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setFilter(f.id)}
                    activeOpacity={0.8}
                    className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                      active ? 'bg-textPrimary border-textPrimary' : 'bg-surface border-border'
                    }`}
                  >
                    <Text className={`text-[12px] font-bold ${active ? 'text-background' : 'text-textSecondary'}`}>{f.label}</Text>
                    <Text className={`text-[11px] font-black ${active ? 'text-background/70' : 'text-textTertiary'}`}>{f.count}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            <View className="gap-2">
              {reviewItems.length === 0 ? (
                <Text className="text-[12px] text-textTertiary text-center py-6">
                  {isVi ? 'Không có câu nào ở mục này.' : 'Nothing here.'}
                </Text>
              ) : null}
              {reviewItems.map((item) => {
                const open = Boolean(expanded[item.key])
                const SkillIcon = item.skill === 'LISTENING' ? Headphones : BookOpen
                return (
                  <TouchableOpacity
                    key={item.key}
                    activeOpacity={0.85}
                    onPress={() => setExpanded((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                    className="bg-surface rounded-2xl border border-border/70 overflow-hidden flex-row"
                  >
                    <View className={`w-1 ${item.ok ? 'bg-success' : 'bg-error'}`} />
                    <View className="flex-1 p-3.5">
                      <View className="flex-row items-start gap-2.5">
                        <View className={`w-7 h-7 rounded-lg items-center justify-center ${item.ok ? 'bg-successSoft' : 'bg-errorSoft'}`}>
                          <Text className={`text-[12px] font-black ${item.ok ? 'text-success' : 'text-error'}`}>{item.number}</Text>
                        </View>
                        <View className="flex-1">
                          {item.skill ? (
                            <View className="flex-row items-center gap-1 mb-0.5">
                              <SkillIcon size={10} color={colors.textTertiary} strokeWidth={2.4} />
                              <Text className="text-[9.5px] font-extrabold text-textTertiary uppercase tracking-wide">
                                {item.skill === 'LISTENING' ? 'Listening' : 'Reading'}
                              </Text>
                            </View>
                          ) : null}
                          <Text className="text-[12.5px] font-semibold text-textPrimary leading-[18px]" numberOfLines={open ? undefined : 2}>
                            {item.body}
                          </Text>
                        </View>
                        {open ? (
                          <ChevronUp size={16} color={colors.textTertiary} />
                        ) : (
                          <ChevronDown size={16} color={colors.textTertiary} />
                        )}
                      </View>

                      {!item.ok ? (
                        <View className="flex-row flex-wrap gap-1.5 mt-2.5 ml-[38px]">
                          <View className="flex-row items-center gap-1 px-2 py-1 rounded-lg bg-errorSoft">
                            <XCircle size={11} color={colors.error} strokeWidth={2.6} />
                            <Text className="text-[11px] font-bold text-error" numberOfLines={open ? undefined : 1}>
                              {item.selected}
                            </Text>
                          </View>
                          <View className="flex-row items-center gap-1 px-2 py-1 rounded-lg bg-successSoft">
                            <CheckCircle2 size={11} color={colors.success} strokeWidth={2.6} />
                            <Text className="text-[11px] font-bold text-success" numberOfLines={open ? undefined : 1}>
                              {item.correct}
                            </Text>
                          </View>
                        </View>
                      ) : null}

                      {open && item.explanation ? (
                        <View className="mt-2.5 ml-[38px] p-2.5 rounded-xl bg-surfaceSubtle">
                          <Text className="text-[11.5px] text-textSecondary leading-[17px]">{item.explanation}</Text>
                        </View>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                )
              })}
            </View>
          </Section>
        ) : null}
      </ScrollView>

      {/* STICKY ACTIONS */}
      <SafeAreaView edges={['bottom']} className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border/70">
        <View className="flex-row gap-2.5 px-4 pt-3 pb-2">
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onRetry}
            disabled={isRetryDisabled}
            activeOpacity={0.8}
            className="flex-row items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-surfaceSubtle border border-border"
          >
            <RotateCcw size={15} color={colors.textPrimary} strokeWidth={2.4} />
            <Text className="text-[12.5px] font-extrabold text-textPrimary">{isVi ? 'Làm lại' : 'Retry'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.85}
            className="flex-1 flex-row items-center justify-center gap-1.5 py-3.5 rounded-2xl bg-primary"
          >
            <Text className="text-[12.5px] font-extrabold text-primaryForeground">{t('courseExam.backToLesson')}</Text>
            <ArrowRight size={15} color={colors.primaryForeground} strokeWidth={2.6} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  )
}

function StatTile({ value, label, color, bg }: { value: number; label: string; color: string; bg: string }) {
  return (
    <View className={`flex-1 rounded-2xl py-3 items-center ${bg}`}>
      <Text className="text-[22px] font-black" style={{ color, fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text className="text-[11px] font-bold text-textSecondary mt-0.5">{label}</Text>
    </View>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mx-4 mt-5">
      <Text className="text-[10.5px] font-black text-textTertiary uppercase tracking-[1.2px] mb-2.5 ml-1">{title}</Text>
      {children}
    </View>
  )
}
