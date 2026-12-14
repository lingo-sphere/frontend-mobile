// Thành phần hiển thị chi tiết kết quả chấm điểm AI và giảng viên cho kỹ năng Nói và Viết trong bài thi khóa học
import { useEffect, useRef, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Lightbulb,
  MessageSquareQuote,
  Mic,
  Pause,
  PenLine,
  Play,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import {
  courseGradingNotice,
  countAssessmentWords,
  skillLabel,
  skillStatusLabel,
} from '@/features/courses/lib/assessment.lifecycle'
import type { CourseSkillSubmission } from '../services/course.service'

const CRITERIA_LABELS: Record<string, { vi: string; en: string }> = {
  task_achievement: { vi: 'Hoàn thành yêu cầu', en: 'Task achievement' },
  task_response: { vi: 'Đáp ứng yêu cầu', en: 'Task response' },
  grammatical_accuracy: { vi: 'Ngữ pháp', en: 'Grammar' },
  grammar: { vi: 'Ngữ pháp', en: 'Grammar' },
  grammar_score: { vi: 'Ngữ pháp', en: 'Grammar' },
  lexical_resource: { vi: 'Từ vựng', en: 'Vocabulary' },
  vocabulary: { vi: 'Từ vựng', en: 'Vocabulary' },
  vocabulary_score: { vi: 'Từ vựng', en: 'Vocabulary' },
  coherence: { vi: 'Mạch lạc', en: 'Coherence' },
  coherence_and_cohesion: { vi: 'Mạch lạc & Liên kết', en: 'Coherence & cohesion' },
  pronunciation: { vi: 'Phát âm', en: 'Pronunciation' },
  pronunciation_score: { vi: 'Phát âm', en: 'Pronunciation' },
  fluency: { vi: 'Lưu loát', en: 'Fluency' },
  fluency_score: { vi: 'Lưu loát', en: 'Fluency' },
  naturalness: { vi: 'Tự nhiên', en: 'Naturalness' },
  register: { vi: 'Văn phong', en: 'Register' },
  content: { vi: 'Nội dung', en: 'Content' },
  organization: { vi: 'Bố cục', en: 'Organization' },
}

const AZURE_METRIC_LABELS: Record<string, { vi: string; en: string }> = {
  accuracy_score: { vi: 'Độ chính xác', en: 'Accuracy' },
  fluency_score: { vi: 'Độ trôi chảy', en: 'Fluency' },
  completeness_score: { vi: 'Độ đầy đủ', en: 'Completeness' },
  prosody_score: { vi: 'Ngữ điệu', en: 'Prosody' },
  pron_score: { vi: 'Phát âm tổng', en: 'Pronunciation' },
  pronunciation_score: { vi: 'Phát âm tổng', en: 'Pronunciation' },
}

function getCriterionLabel(key: string, vi: boolean): string {
  const normalized = key.trim().toLowerCase()
  const entry = CRITERIA_LABELS[normalized]
  if (entry) return vi ? entry.vi : entry.en
  return key.replace(/_/g, ' ')
}

function resolvePlaybackUri(raw?: string | null): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^(file|content|blob|data):/i.test(trimmed)) return trimmed
  return resolveMediaUrl(trimmed)
}

function formatAudioSeconds(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

export function CourseSkillFeedback({ submission }: { submission: CourseSkillSubmission }) {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [showEssay, setShowEssay] = useState(false)
  const [showRequirements, setShowRequirements] = useState(false)

  const player = useAudioPlayer(null, { updateInterval: 200 })
  const playerStatus = useAudioPlayerStatus(player)
  const loadedAudioRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      try {
        player.pause()
      } catch {
        // Ignore cleanup errors when audio instance is already disposed.
      }
    }
  }, [player])

  const upperStatus = String(submission.status || '').toUpperCase()
  const isSpeaking = String(submission.skill || '').toUpperCase() === 'SPEAKING'
  const isWriting = String(submission.skill || '').toUpperCase() === 'WRITING'
  const isFailed = upperStatus === 'FAILED'
  const isGraded = upperStatus === 'AI_GRADED' || upperStatus === 'TEACHER_REVIEWED'
  const isTeacherWaiting = upperStatus === 'TEACHER_GRADING'

  const evaluation = submission.ai_evaluation
  const aiFeedback = submission.ai_feedback
  const teacher = asRecord(submission.teacher_grading)

  const displayScore =
    typeof submission.final_score === 'number'
      ? submission.final_score
      : typeof submission.ai_score === 'number'
        ? submission.ai_score
        : typeof evaluation?.overall_score === 'number'
          ? evaluation.overall_score
          : null

  const resolvedAudioUri = isSpeaking ? resolvePlaybackUri(submission.audio_url) : ''

  const handleToggleAudio = async () => {
    if (!resolvedAudioUri) return
    try {
      if (playerStatus.playing) {
        player.pause()
        return
      }
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
        shouldRouteThroughEarpiece: false,
      })
      if (loadedAudioRef.current !== resolvedAudioUri) {
        player.replace({ uri: resolvedAudioUri })
        loadedAudioRef.current = resolvedAudioUri
      } else if (
        playerStatus.didJustFinish ||
        (playerStatus.duration > 0 && playerStatus.currentTime >= playerStatus.duration - 0.1)
      ) {
        await player.seekTo(0).catch(() => {})
      }
      player.play()
    } catch {
      // Audio playback errors are safely ignored without crashing the feedback view.
    }
  }

  // Merge criteria scores from ai_evaluation or fallback to legacy ai_feedback numeric scores.
  const criteriaEntries: Array<[string, number | null]> = (() => {
    const raw = evaluation?.criteria_scores
    if (raw && Object.keys(raw).length > 0) {
      return Object.entries(raw)
    }
    if (!aiFeedback) return []
    const fallback: Array<[string, number | null]> = []
    if (typeof aiFeedback.pronunciation_score === 'number') {
      fallback.push(['pronunciation', aiFeedback.pronunciation_score])
    }
    if (typeof aiFeedback.fluency_score === 'number') {
      fallback.push(['fluency', aiFeedback.fluency_score])
    }
    if (typeof aiFeedback.grammar_score === 'number') {
      fallback.push(['grammatical_accuracy', aiFeedback.grammar_score])
    }
    if (typeof aiFeedback.vocabulary_score === 'number') {
      fallback.push(['lexical_resource', aiFeedback.vocabulary_score])
    }
    return fallback
  })()

  const detailedFeedback =
    evaluation?.detailed_feedback?.trim() || aiFeedback?.detailed_comment?.trim() || ''
  const scoreReason =
    evaluation?.score_reason?.trim() && evaluation.score_reason.trim() !== detailedFeedback
      ? evaluation.score_reason.trim()
      : ''

  const strengths = asStringArray(evaluation?.strengths)
  const weaknesses = asStringArray(evaluation?.weaknesses)
  const actionableTips = (() => {
    const primary = asStringArray(evaluation?.actionable_tips)
    if (primary.length > 0) return primary
    return asStringArray(aiFeedback?.improvement_tips)
  })()

  const grammarErrors = Array.isArray(evaluation?.grammar_errors)
    ? evaluation.grammar_errors.filter(
        (err) => err && (err.original || err.corrected || err.explanation),
      )
    : []

  const learningIssues = Array.isArray(evaluation?.learning_issues)
    ? evaluation.learning_issues.filter(
        (item) => item && (item.message || item.issue || item.word || item.suggestion),
      )
    : []

  const azureMetrics: Array<{ key: string; label: string; score: number }> = (() => {
    const raw = evaluation?.azure_assessments
    if (!raw) return []
    const source = Array.isArray(raw) ? asRecord(raw[0]) : asRecord(raw)
    if (!source) return []
    return Object.entries(source)
      .filter(
        ([key, val]) =>
          typeof val === 'number' &&
          Number.isFinite(val) &&
          Boolean(AZURE_METRIC_LABELS[key.toLowerCase()]),
      )
      .map(([key, val]) => ({
        key,
        label: vi
          ? AZURE_METRIC_LABELS[key.toLowerCase()].vi
          : AZURE_METRIC_LABELS[key.toLowerCase()].en,
        score: Math.round(val as number),
      }))
  })()

  const taskAssessment = asRecord(evaluation?.task_assessment)
  const taskOutcome = typeof taskAssessment?.outcome === 'string'
    ? taskAssessment.outcome.trim().toUpperCase()
    : ''
  const taskRequirementChecks = Array.isArray(taskAssessment?.requirement_checks)
    ? (taskAssessment.requirement_checks as Array<Record<string, unknown>>).filter(
        (item) => item && typeof item.requirement === 'string' && item.requirement.trim().length > 0,
      )
    : []
  const taskAssessmentNote =
    taskAssessment &&
    [taskAssessment.summary, taskAssessment.reason, taskAssessment.feedback]
      .find((v): v is string => typeof v === 'string' && v.trim().length > 0)
  const taskOutcomeStyle = (() => {
    if (taskOutcome === 'ON_TASK') {
      return {
        label: vi ? 'Đạt yêu cầu' : 'On task',
        badgeClass: 'bg-successSoft border-success/30',
        textClass: 'text-success',
        borderClass: 'border-success/25',
        accent: colors.success,
      }
    }
    if (taskOutcome === 'OFF_TOPIC' || taskOutcome === 'UNGRADABLE') {
      return {
        label: taskOutcome === 'OFF_TOPIC' ? (vi ? 'Lạc đề' : 'Off topic') : (vi ? 'Chưa đủ dữ kiện' : 'Ungradable'),
        badgeClass: 'bg-errorSoft border-error/30',
        textClass: 'text-error',
        borderClass: 'border-error/25',
        accent: colors.error,
      }
    }
    if (taskOutcome === 'PARTIAL') {
      return {
        label: vi ? 'Đáp ứng một phần' : 'Partially met',
        badgeClass: 'bg-warningSoft border-warning/30',
        textClass: 'text-warning',
        borderClass: 'border-warning/25',
        accent: colors.warning,
      }
    }
    return {
      label: vi ? 'Đánh giá đề bài' : 'Task assessment',
      badgeClass: 'bg-primarySoft border-primary/25',
      textClass: 'text-primary',
      borderClass: 'border-primary/20',
      accent: colors.primary,
    }
  })()
  const scorePolicy = asRecord(evaluation?.score_policy)
  const policyCapReasons = Array.isArray(scorePolicy?.cap_reasons)
    ? (scorePolicy.cap_reasons as Array<Record<string, unknown>>)
        .map((r) => (typeof r?.detail === 'string' ? r.detail.trim() : ''))
        .filter(Boolean)
    : []
  const policyAppliedCap =
    typeof scorePolicy?.applied_cap === 'number' && Number.isFinite(scorePolicy.applied_cap)
      ? scorePolicy.applied_cap
      : null

  const teacherComments = (() => {
    const list: string[] = []
    if (submission.teacher_feedback?.trim()) {
      list.push(submission.teacher_feedback.trim())
    }
    if (teacher) {
      for (const field of ['feedback', 'detailed_feedback', 'comment', 'overall_comment', 'reason']) {
        const val = teacher[field]
        if (typeof val === 'string' && val.trim() && !list.includes(val.trim())) {
          list.push(val.trim())
        }
      }
    }
    return list
  })()

  const teacherCriteria = (() => {
    const raw = teacher ? asRecord(teacher.criteria_scores) : null
    if (!raw) return [] as Array<[string, number | null]>
    return Object.entries(raw).filter(
      ([, val]) => val === null || (typeof val === 'number' && Number.isFinite(val)),
    ) as Array<[string, number | null]>
  })()

  const teacherScore = (() => {
    if (!teacher) return null
    for (const field of ['final_score', 'overall_score', 'score']) {
      const val = teacher[field]
      if (typeof val === 'number' && Number.isFinite(val)) return val
    }
    return null
  })()

  const teacherStrengths = teacher ? asStringArray(teacher.strengths) : []
  const teacherWeaknesses = teacher ? asStringArray(teacher.weaknesses) : []
  const teacherTips = teacher ? asStringArray(teacher.actionable_tips) : []

  const hasTeacherSection =
    teacherComments.length > 0 ||
    teacherCriteria.length > 0 ||
    teacherScore !== null ||
    teacherStrengths.length > 0 ||
    teacherWeaknesses.length > 0 ||
    teacherTips.length > 0

  const statusBadgeClass = isGraded
    ? 'bg-successSoft border-success/30'
    : isFailed
      ? 'bg-errorSoft border-error/30'
      : isTeacherWaiting
        ? 'bg-warningSoft border-warning/30'
        : 'bg-infoSoft border-info/30'

  const statusTextClass = isGraded
    ? 'text-success'
    : isFailed
      ? 'text-error'
      : isTeacherWaiting
        ? 'text-warning'
        : 'text-info'

  const scoreBarColor = (score: number) => {
    if (score >= 80) return colors.success
    if (score >= 60) return colors.primary
    if (score >= 40) return colors.warning
    return colors.error
  }

  const scoreToneColor = displayScore === null
    ? colors.primary
    : scoreBarColor(displayScore)

  return (
    <View className="w-full rounded-[24px] border border-border/80 bg-surface p-4 gap-3.5 shadow-xs overflow-hidden">
      <View className="flex-row items-center justify-between gap-2.5 pb-3 border-b border-border/60">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View
            className="w-10 h-10 rounded-2xl items-center justify-center border"
            style={{
              backgroundColor: isWriting ? colors.aiSoft : colors.primarySoft,
              borderColor: isWriting ? `${colors.ai}35` : `${colors.primary}35`,
            }}
          >
            {isWriting ? (
              <PenLine size={18} color={colors.ai} />
            ) : (
              <Mic size={18} color={colors.primary} />
            )}
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-sm font-black text-textPrimary" numberOfLines={1}>
              {skillLabel(submission.skill, vi)}
            </Text>
            <View className="flex-row items-center flex-wrap gap-1.5">
              <View className={`self-start rounded-full border px-2 py-0.5 ${statusBadgeClass}`}>
                <Text className={`text-[10px] font-bold ${statusTextClass}`}>
                  {skillStatusLabel(submission.status, vi)}
                </Text>
              </View>
              {submission.grading_owner ? (
                <View className="self-start rounded-full border border-border bg-surfaceSubtle px-2 py-0.5">
                  <Text className="text-[10px] font-semibold text-textMuted">
                    {submission.grading_owner === 'TEACHER'
                      ? vi
                        ? 'Giảng viên chấm'
                        : 'Teacher graded'
                      : submission.grading_owner}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View
          className="rounded-2xl border px-3.5 py-2 items-center"
          style={{
            backgroundColor: `${scoreToneColor}14`,
            borderColor: `${scoreToneColor}35`,
          }}
        >
          <View className="flex-row items-baseline gap-0.5">
            <Text className="text-lg font-black" style={{ color: scoreToneColor }}>
              {displayScore !== null ? displayScore : '—'}
            </Text>
            <Text className="text-[10px] font-bold text-textTertiary">/100</Text>
          </View>
          <Text className="text-[9.5px] font-bold uppercase tracking-wider text-textSecondary">
            {vi ? 'Điểm AI' : 'Score'}
          </Text>
        </View>
      </View>

      {/* Grading error warning card */}
      {submission.grading_error ? (
        <View
          className={`flex-row items-start gap-2.5 rounded-xl border p-3 ${
            isFailed
              ? 'border-error/30 bg-errorSoft'
              : 'border-warning/30 bg-warningSoft'
          }`}
        >
          <AlertTriangle
            size={16}
            color={isFailed ? colors.error : colors.warning}
            style={{ marginTop: 1 }}
          />
          <View className="flex-1 gap-0.5">
            <Text
              className={`text-xs font-bold ${isFailed ? 'text-error' : 'text-warning'}`}
            >
              {isFailed
                ? vi
                  ? 'Chấm điểm AI không thành công'
                  : 'AI grading failed'
                : vi
                  ? 'Lưu ý chấm điểm'
                  : 'Grading notice'}
            </Text>
            <Text className="text-xs text-textPrimary leading-5">
              {courseGradingNotice(submission, vi)}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Submitted Speaking Content: Audio playback + Whisper transcript */}
      {isSpeaking && (resolvedAudioUri || submission.whisper_transcript) ? (
        <View className="gap-2.5">
          {resolvedAudioUri ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void handleToggleAudio()}
              activeOpacity={0.8}
              className="flex-row items-center justify-between rounded-xl border border-border bg-surface px-3.5 py-2.5"
            >
              <View className="flex-row items-center gap-2.5 flex-1">
                <View className="h-9 w-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20">
                  {playerStatus.playing ? (
                    <Pause size={16} color={colors.primary} />
                  ) : (
                    <Play size={16} color={colors.primary} />
                  )}
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-textPrimary">
                    {playerStatus.playing
                      ? vi
                        ? 'Đang phát bài nói đã nộp'
                        : 'Playing submitted audio'
                      : vi
                        ? 'Nghe lại bài nói đã nộp'
                        : 'Listen to submitted recording'}
                  </Text>
                  <Text className="text-[11px] text-textMuted">
                    {playerStatus.duration > 0
                      ? `${formatAudioSeconds(playerStatus.currentTime)} / ${formatAudioSeconds(playerStatus.duration)}`
                      : vi
                        ? 'Nhấn để phát âm thanh'
                        : 'Tap to play audio'}
                  </Text>
                </View>
              </View>
              <Volume2 size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}

          {submission.whisper_transcript ? (
            <View className="rounded-xl border border-border bg-surface p-3 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <MessageSquareQuote size={14} color={colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">
                  {vi ? 'Nội dung nhận diện giọng nói' : 'Speech transcript'}
                </Text>
              </View>
              <View
                className="pl-3"
                style={{ borderLeftWidth: 2, borderLeftColor: colors.primary }}
              >
                <Text selectable className="text-xs italic text-textSecondary leading-5">
                  {submission.whisper_transcript}
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Submitted Writing Content: Collapsible essay card */}
      {isWriting && submission.essay_text ? (
        <View className="rounded-xl border border-border bg-surface overflow-hidden">
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setShowEssay((prev) => !prev)}
            activeOpacity={0.8}
            className="flex-row items-center justify-between px-3.5 py-3"
          >
            <View className="flex-row items-center gap-2 flex-1">
              <FileText size={15} color={colors.primary} />
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Bài viết đã nộp' : 'Submitted essay'}
              </Text>
              <View className="rounded-full bg-surfaceSubtle border border-border px-2 py-0.5">
                <Text className="text-[10px] font-semibold text-textMuted">
                  {countAssessmentWords(submission.essay_text)} {vi ? 'từ' : 'words'}
                </Text>
              </View>
            </View>
            {showEssay ? (
              <ChevronUp size={16} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
          {showEssay ? (
            <View className="border-t border-border px-3.5 py-3 bg-surfaceSubtle/40">
              <Text selectable className="text-xs text-textPrimary leading-5">
                {submission.essay_text}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {taskAssessmentNote || policyCapReasons.length > 0 || taskRequirementChecks.length > 0 ? (
        <View className={`rounded-2xl border ${taskOutcomeStyle.borderClass} bg-surfaceSubtle/70 p-3.5 gap-2.5`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2 flex-1">
              <View
                className="w-7 h-7 rounded-xl items-center justify-center"
                style={{ backgroundColor: `${taskOutcomeStyle.accent}1A` }}
              >
                <ShieldCheck size={15} color={taskOutcomeStyle.accent} />
              </View>
              <Text className="text-xs font-extrabold text-textPrimary flex-1">
                {vi ? 'Đáp ứng nhiệm vụ đề bài' : 'Task requirement coverage'}
              </Text>
            </View>
            <View className={`rounded-full border px-2.5 py-0.5 ${taskOutcomeStyle.badgeClass}`}>
              <Text className={`text-[10px] font-extrabold ${taskOutcomeStyle.textClass}`}>
                {taskOutcomeStyle.label}
              </Text>
            </View>
          </View>

          {taskAssessmentNote ? (
            <View className="rounded-xl bg-surface border border-border/70 p-3">
              <Text className="text-xs text-textPrimary leading-5">{taskAssessmentNote}</Text>
            </View>
          ) : null}

          {policyAppliedCap !== null || policyCapReasons.length > 0 ? (
            <View className="rounded-xl bg-warningSoft border border-warning/30 p-2.5 gap-1">
              {policyAppliedCap !== null ? (
                <Text className="text-[11px] font-extrabold text-warning">
                  {vi ? `Áp trần điểm: ${policyAppliedCap}/100` : `Applied score cap: ${policyAppliedCap}/100`}
                </Text>
              ) : null}
              {policyCapReasons.map((reason, idx) => (
                <Text key={`cap-${idx}`} className="text-xs text-textSecondary leading-4">
                  • {reason}
                </Text>
              ))}
            </View>
          ) : null}

          {taskRequirementChecks.length > 0 ? (
            <View className="rounded-xl border border-border/70 bg-surface overflow-hidden">
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setShowRequirements((prev) => !prev)}
                className="flex-row items-center justify-between px-3 py-2.5"
              >
                <Text className="text-[11px] font-extrabold uppercase tracking-wider text-textSecondary">
                  {vi
                    ? `Đối chiếu từng yêu cầu (${taskRequirementChecks.length})`
                    : `Requirement checks (${taskRequirementChecks.length})`}
                </Text>
                {showRequirements ? (
                  <ChevronUp size={15} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={15} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
              {showRequirements ? (
                <View className="border-t border-border/60 p-3 gap-2.5">
                  {taskRequirementChecks.map((check, idx) => {
                    const isMet = Boolean(check.met)
                    const checkEvidence = asStringArray(check.evidence)
                    return (
                      <View
                        key={`req-${idx}`}
                        className="rounded-xl border border-border/70 bg-surfaceSubtle/60 p-2.5 gap-1.5"
                      >
                        <View className="flex-row items-start justify-between gap-2">
                          <Text className="text-xs font-bold text-textPrimary flex-1 leading-4">
                            {String(check.requirement)}
                          </Text>
                          <View
                            className={`rounded-full border px-2 py-0.5 ${
                              isMet
                                ? 'bg-successSoft border-success/30'
                                : 'bg-warningSoft border-warning/30'
                            }`}
                          >
                            <Text
                              className={`text-[9.5px] font-extrabold ${
                                isMet ? 'text-success' : 'text-warning'
                              }`}
                            >
                              {isMet
                                ? vi ? 'Đã đáp ứng' : 'Met'
                                : vi ? 'Cần bổ sung' : 'Missing'}
                            </Text>
                          </View>
                        </View>
                        {checkEvidence.map((quote, qIdx) => (
                          <View
                            key={`req-ev-${qIdx}`}
                            className="pl-2.5 py-0.5"
                            style={{ borderLeftWidth: 2, borderLeftColor: colors.primary }}
                          >
                            <Text className="text-[11px] italic text-textSecondary leading-4">
                              “{quote}”
                            </Text>
                          </View>
                        ))}
                      </View>
                    )
                  })}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {detailedFeedback || scoreReason ? (
        <View
          className="rounded-2xl border border-primary/20 bg-primarySoft/40 p-3.5 gap-2"
          style={{ borderLeftWidth: 3.5, borderLeftColor: colors.primary }}
        >
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={colors.primary} />
            <Text className="text-xs font-extrabold text-primary">
              {vi ? 'Nhận xét tổng quan từ AI' : 'AI overall feedback'}
            </Text>
          </View>
          {detailedFeedback ? (
            <Text className="text-xs text-textPrimary leading-5">{detailedFeedback}</Text>
          ) : null}
          {scoreReason ? (
            <Text className="text-xs text-textSecondary leading-5">{scoreReason}</Text>
          ) : null}
        </View>
      ) : null}

      {criteriaEntries.length > 0 ? (
        <View className="gap-2.5">
          <Text className="text-xs font-black uppercase tracking-wider text-textSecondary">
            {vi ? 'Điểm chi tiết theo tiêu chí' : 'Criteria breakdown'}
          </Text>
          <View className="gap-2.5">
            {criteriaEntries.map(([key, score]) => {
              const rawFb = evaluation?.criteria_feedback?.[key]
              const comment =
                typeof rawFb === 'string'
                  ? rawFb.trim()
                  : typeof rawFb?.comment === 'string'
                    ? rawFb.comment.trim()
                    : ''
              const evidence =
                rawFb && typeof rawFb !== 'string' ? asStringArray(rawFb.evidence) : []
              const numericScore =
                typeof score === 'number' && Number.isFinite(score)
                  ? Math.max(0, Math.min(100, Math.round(score)))
                  : null
              const barColor = numericScore !== null ? scoreBarColor(numericScore) : colors.border

              return (
                <View
                  key={key}
                  className="rounded-2xl border border-border/80 bg-surfaceSubtle/60 p-3.5 gap-2"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-xs font-extrabold text-textPrimary flex-1">
                      {getCriterionLabel(key, vi)}
                    </Text>
                    <View
                      className="rounded-full px-2.5 py-0.5 border"
                      style={{
                        backgroundColor: `${barColor}15`,
                        borderColor: `${barColor}35`,
                      }}
                    >
                      <Text className="text-[11px] font-black" style={{ color: barColor }}>
                        {numericScore === null
                          ? vi
                            ? 'Không áp dụng'
                            : 'N/A'
                          : `${numericScore}/100`}
                      </Text>
                    </View>
                  </View>

                  {numericScore !== null ? (
                    <View className="h-2 w-full rounded-full bg-border/50 overflow-hidden">
                      <View
                        style={{
                          width: `${numericScore}%`,
                          height: '100%',
                          backgroundColor: barColor,
                          borderRadius: 999,
                        }}
                      />
                    </View>
                  ) : null}

                  {comment ? (
                    <Text className="text-xs text-textSecondary leading-5">
                      {comment}
                    </Text>
                  ) : null}

                  {evidence.length > 0 ? (
                    <View className="gap-1.5 pt-1">
                      {evidence.map((quote, idx) => (
                        <View
                          key={idx}
                          className="rounded-lg bg-surface px-2.5 py-1.5"
                          style={{ borderLeftWidth: 2.5, borderLeftColor: barColor }}
                        >
                          <Text className="text-[11px] italic text-textSecondary leading-4">
                            “{quote}”
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              )
            })}
          </View>
        </View>
      ) : null}

      {/* Azure acoustic summary if present */}
      {azureMetrics.length > 0 ? (
        <View className="rounded-xl border border-border bg-surface p-3 gap-2">
          <Text className="text-xs font-extrabold text-textPrimary">
            {vi ? 'Chỉ số âm học (Azure Speech)' : 'Acoustic scores'}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {azureMetrics.map((metric) => (
              <View
                key={metric.key}
                className="rounded-lg border border-border bg-surfaceSubtle px-2.5 py-1.5"
              >
                <Text className="text-[10px] font-semibold text-textMuted">
                  {metric.label}
                </Text>
                <Text className="text-xs font-extrabold text-textPrimary">
                  {metric.score}/100
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Learning / Pronunciation issues */}
      {learningIssues.length > 0 ? (
        <View className="rounded-xl border border-warning/30 bg-warningSoft p-3 gap-2">
          <View className="flex-row items-center gap-1.5">
            <AlertCircle size={14} color={colors.warning} />
            <Text className="text-xs font-extrabold text-warning">
              {vi ? 'Lỗi phát âm & điểm cần lưu ý' : 'Pronunciation & speech issues'}
            </Text>
          </View>
          {learningIssues.map((item, idx) => (
            <View
              key={idx}
              className="rounded-lg border border-border bg-surface p-2.5 gap-1"
            >
              <View className="flex-row items-center justify-between gap-2">
                {item.word ? (
                  <Text className="text-xs font-extrabold text-textPrimary">
                    {item.word}
                  </Text>
                ) : (
                  <View />
                )}
                {item.severity ? (
                  <View className="rounded-full bg-warningSoft border border-warning/30 px-2 py-0.5">
                    <Text className="text-[10px] font-bold text-warning">
                      {item.severity}
                    </Text>
                  </View>
                ) : null}
              </View>
              {item.issue || item.message ? (
                <Text className="text-xs text-textSecondary leading-4">
                  {item.issue || item.message}
                </Text>
              ) : null}
              {item.suggestion ? (
                <Text className="text-[11px] font-semibold text-primary leading-4">
                  → {item.suggestion}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {/* Strengths */}
      {strengths.length > 0 ? (
        <View className="rounded-xl border border-success/25 bg-successSoft p-3 gap-1.5">
          <View className="flex-row items-center gap-1.5">
            <CheckCircle2 size={14} color={colors.success} />
            <Text className="text-xs font-extrabold text-success">
              {vi ? 'Điểm mạnh' : 'Strengths'}
            </Text>
          </View>
          {strengths.map((item, idx) => (
            <Text key={idx} className="text-xs text-textPrimary leading-5">
              • {item}
            </Text>
          ))}
        </View>
      ) : null}

      {/* Weaknesses */}
      {weaknesses.length > 0 ? (
        <View className="rounded-xl border border-warning/25 bg-warningSoft p-3 gap-1.5">
          <View className="flex-row items-center gap-1.5">
            <AlertCircle size={14} color={colors.warning} />
            <Text className="text-xs font-extrabold text-warning">
              {vi ? 'Điểm cần cải thiện' : 'Areas to improve'}
            </Text>
          </View>
          {weaknesses.map((item, idx) => (
            <Text key={idx} className="text-xs text-textPrimary leading-5">
              • {item}
            </Text>
          ))}
        </View>
      ) : null}

      {/* Actionable Tips */}
      {actionableTips.length > 0 ? (
        <View className="rounded-xl border border-primary/25 bg-primarySoft p-3 gap-1.5">
          <View className="flex-row items-center gap-1.5">
            <Lightbulb size={14} color={colors.primary} />
            <Text className="text-xs font-extrabold text-primary">
              {vi ? 'Gợi ý cải thiện' : 'Actionable tips'}
            </Text>
          </View>
          {actionableTips.map((tip, idx) => (
            <Text key={idx} className="text-xs text-textPrimary leading-5">
              • {tip}
            </Text>
          ))}
        </View>
      ) : null}

      {/* Grammar Errors */}
      {grammarErrors.length > 0 ? (
        <View className="gap-2">
          <Text className="text-xs font-extrabold text-textPrimary">
            {vi ? 'Sửa lỗi ngữ pháp' : 'Grammar corrections'}
          </Text>
          {grammarErrors.map((err, idx) => (
            <View
              key={idx}
              className="rounded-xl border border-border bg-surface p-3 gap-1.5"
            >
              {err.type ? (
                <View className="self-start rounded-full bg-surfaceSubtle border border-border px-2 py-0.5">
                  <Text className="text-[10px] font-bold text-textMuted">{err.type}</Text>
                </View>
              ) : null}
              <Text className="text-xs leading-5 text-textPrimary">
                {err.original ? (
                  <Text className="line-through text-error">{err.original}</Text>
                ) : null}
                {err.original && err.corrected ? (
                  <Text className="text-textMuted"> → </Text>
                ) : null}
                {err.corrected ? (
                  <Text className="font-bold text-success">{err.corrected}</Text>
                ) : null}
              </Text>
              {err.explanation ? (
                <Text className="text-xs text-textSecondary leading-5">
                  {err.explanation}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {/* Improved Version */}
      {evaluation?.improved_version ? (
        <View className="rounded-xl border border-border bg-surface p-3 gap-1.5">
          <Text className="text-xs font-extrabold text-textPrimary">
            {vi ? 'Phiên bản cải thiện' : 'Improved version'}
          </Text>
          <Text selectable className="text-xs text-textSecondary leading-5">
            {evaluation.improved_version}
          </Text>
        </View>
      ) : null}

      {/* Teacher Feedback & Teacher Grading Breakdown */}
      {hasTeacherSection ? (
        <View className="rounded-xl border border-ai/30 bg-aiSoft p-3.5 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-1.5">
              <Award size={15} color={colors.ai} />
              <Text className="text-xs font-extrabold text-ai">
                {vi ? 'Nhận xét của giảng viên' : 'Teacher feedback'}
              </Text>
            </View>
            {teacherScore !== null ? (
              <View className="rounded-full bg-surface border border-ai/30 px-2.5 py-0.5">
                <Text className="text-[11px] font-extrabold text-ai">
                  {teacherScore}/100
                </Text>
              </View>
            ) : null}
          </View>

          {teacherComments.map((comment, idx) => (
            <Text key={idx} className="text-xs text-textPrimary leading-5">
              {comment}
            </Text>
          ))}

          {teacherCriteria.length > 0 ? (
            <View className="gap-1.5 mt-1">
              {teacherCriteria.map(([key, val]) => (
                <View
                  key={key}
                  className="flex-row items-center justify-between rounded-lg bg-surface border border-border px-2.5 py-1.5"
                >
                  <Text className="text-xs font-semibold text-textSecondary">
                    {getCriterionLabel(key, vi)}
                  </Text>
                  <Text className="text-xs font-extrabold text-textPrimary">
                    {val === null ? (vi ? 'Không áp dụng' : 'N/A') : `${val}/100`}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {teacherStrengths.length > 0 ? (
            <View className="gap-0.5 mt-1">
              <Text className="text-[11px] font-bold text-success">
                {vi ? 'Điểm mạnh' : 'Strengths'}
              </Text>
              {teacherStrengths.map((item, idx) => (
                <Text key={idx} className="text-xs text-textPrimary leading-4">
                  • {item}
                </Text>
              ))}
            </View>
          ) : null}

          {teacherWeaknesses.length > 0 ? (
            <View className="gap-0.5 mt-1">
              <Text className="text-[11px] font-bold text-warning">
                {vi ? 'Cần cải thiện' : 'Areas to improve'}
              </Text>
              {teacherWeaknesses.map((item, idx) => (
                <Text key={idx} className="text-xs text-textPrimary leading-4">
                  • {item}
                </Text>
              ))}
            </View>
          ) : null}

          {teacherTips.length > 0 ? (
            <View className="gap-0.5 mt-1">
              <Text className="text-[11px] font-bold text-primary">
                {vi ? 'Gợi ý từ giảng viên' : 'Teacher tips'}
              </Text>
              {teacherTips.map((item, idx) => (
                <Text key={idx} className="text-xs text-textPrimary leading-4">
                  • {item}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}
