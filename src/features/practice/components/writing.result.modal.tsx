// Writing results, task assessment, prompt reference, corrections with sentence context, comparison, and 6-criteria accordions.
import { useEffect, useMemo, useState } from 'react'
import {
  Modal,
  Platform,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  HelpCircle,
  Info,
  Mail,
  Maximize2,
  Share2,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { useWritingComparisonQuery } from '@/features/practice/hooks/use.writing.query'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import type {
  GrammarError,
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing.practice'
import { WritingAction } from '@/features/practice/components/writing.ui'
import { WritingCorrectionActions } from '@/features/practice/components/writing.correction.actions'
import { WritingComparisonCard } from '@/features/practice/components/writing.comparison.card'
import { WritingResultFrame } from '@/features/practice/components/writing.result.frame'
import {
  WritingResultSummary,
  getWritingScoreInfo,
} from '@/features/practice/components/writing.result.summary'
import {
  WritingResultTabs,
  type WritingResultTab,
} from '@/features/practice/components/writing.result.tabs'

const criteriaConfig = [
  {
    key: 'task_achievement',
    field: 'task_achievement_score',
    vi: 'Đáp ứng yêu cầu',
    en: 'Task Achievement',
  },
  {
    key: 'grammatical_accuracy',
    field: 'grammatical_accuracy_score',
    vi: 'Độ chính xác ngữ pháp',
    en: 'Grammar Accuracy',
  },
  {
    key: 'lexical_resource',
    field: 'lexical_resource_score',
    vi: 'Vốn từ vựng',
    en: 'Lexical Resource',
  },
  {
    key: 'coherence',
    field: 'coherence_score',
    vi: 'Mạch lạc & Liên kết',
    en: 'Coherence & Cohesion',
  },
  {
    key: 'naturalness',
    field: 'naturalness_score',
    vi: 'Diễn đạt tự nhiên',
    en: 'Naturalness',
  },
  {
    key: 'register',
    field: 'register_score',
    vi: 'Văn phong phù hợp',
    en: 'Register & Tone',
  },
] as const

interface TaskRequirementItem {
  requirement_id: string
  text?: string
  status: 'MET' | 'PARTIAL' | 'MISSING' | 'UNKNOWN'
  evidence?: string[]
}

interface TaskAssessmentExtended {
  outcome: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN'
  reason: string
  requirements?: TaskRequirementItem[]
}

interface ScorePolicyExtended {
  version?: string
  pre_policy_score: number
  balanced_score?: number
  final_score: number
  applied_cap: number | null
  scaling_mode?: 'NONE' | 'HARD_ZERO' | 'SMOOTH_BELOW_CAP'
  reason_code?: string
  cap_reasons?: Array<{ cap: number; code: string; detail: string }>
}

type WritingCorrectionItem = GrammarError & {
  locations?: Array<{ start: number; end: number }>
}

interface IndexedCorrection {
  id: string
  error: WritingCorrectionItem
  isStyle: boolean
}

function normalizePromptBlock(text?: string | null): string {
  return (text || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function stripVietnameseEmailBlock(text: string): string {
  return text
    .replace(/\n*-{2,}\s*\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, '')
    .replace(/\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, '')
    .trim()
}

function resolveResultPromptBlocks(
  exercise: WritingExercise & {
    source_text_vi?: string
    instruction_vi?: string
    instruction_en?: string
  },
) {
  const isEmail = exercise.exercise_type === 'WRITE_EMAIL'
  const rawSourceText = (
    exercise.source_text ||
    exercise.incoming_email?.body ||
    ''
  ).trim()
  const sourceText = isEmail
    ? stripVietnameseEmailBlock(rawSourceText)
    : rawSourceText
  const rawPromptEn = (exercise.prompt_en || exercise.prompt || '').trim()

  const normSource = normalizePromptBlock(sourceText)
  const normPrompt = normalizePromptBlock(rawPromptEn)

  let promptEn = rawPromptEn
  if (normSource && normPrompt) {
    if (normPrompt === normSource || normSource.includes(normPrompt)) {
      promptEn = ''
    } else if (normPrompt.startsWith(normSource)) {
      promptEn = rawPromptEn
        .slice(sourceText.length)
        .replace(/^\s*-{3,}\s*/g, '')
        .trim()
    }
  }

  const rawSourceTextVi = (exercise.source_text_vi || '').trim()
  const sourceTextVi = isEmail ? '' : rawSourceTextVi

  let promptVi = (exercise.prompt_vi || '').trim()
  if (isEmail && promptVi) {
    const normPromptVi = normalizePromptBlock(promptVi)
    const normSourceVi = normalizePromptBlock(rawSourceTextVi)
    if (normSourceVi && normPromptVi === normSourceVi) {
      promptVi = ''
    } else if (normSourceVi && normPromptVi.startsWith(normSourceVi)) {
      promptVi = promptVi
        .slice(rawSourceTextVi.length)
        .replace(/^\s*-{3,}\s*/g, '')
        .trim()
    } else if (/---\s*EMAIL ĐẾN\s*---/i.test(promptVi)) {
      const match = promptVi.match(
        /\[(?:DIRECTIONS|HƯỚNG DẪN|YÊU CẦU)[^\]]*\][\s\S]*$/i,
      )
      promptVi = match ? match[0].trim() : ''
    }
  }
  if (
    !promptVi ||
    (promptEn && normalizePromptBlock(promptVi) === normalizePromptBlock(promptEn))
  ) {
    promptVi = ''
  }

  const rawInstructions = (exercise.instructions || '').trim()
  const normInst = normalizePromptBlock(rawInstructions)
  const instructions =
    normInst &&
    normInst !== normalizePromptBlock(promptEn) &&
    normInst !== normalizePromptBlock(promptVi) &&
    normInst !== normSource &&
    !normalizePromptBlock(promptEn).includes(normInst) &&
    !normalizePromptBlock(promptVi).includes(normInst)
      ? rawInstructions
      : ''

  return {
    isEmail,
    sourceText,
    sourceTextVi,
    promptEn,
    promptVi,
    instructions,
  }
}

function locateCorrection(
  content: string,
  error: WritingCorrectionItem,
): { start: number; end: number } | null {
  const position =
    error.position ||
    (error.locations?.length === 1 ? error.locations[0] : undefined)
  if (position && content.slice(position.start, position.end) === error.original) {
    return position
  }
  const start = content.indexOf(error.original)
  if (
    !error.original ||
    start < 0 ||
    content.indexOf(error.original, start + 1) >= 0
  ) {
    return null
  }
  return { start, end: start + error.original.length }
}

function segmentSentences(
  content: string,
): Array<{ index: number; segment: string }> {
  try {
    const intlObj = Intl as unknown as {
      Segmenter?: new (
        locale: string,
        opts: { granularity: string },
      ) => {
        segment: (text: string) => Iterable<{ index: number; segment: string }>
      }
    }
    if (typeof intlObj?.Segmenter === 'function') {
      return Array.from(
        new intlObj.Segmenter('en', { granularity: 'sentence' }).segment(content),
      )
    }
  } catch {
    // Fallback below for runtimes without Intl.Segmenter
  }
  const segments: Array<{ index: number; segment: string }> = []
  const regex = /[^.!?\n]+(?:[.!?]+["')\]]*|\n+|$)/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(content)) !== null) {
    if (!match[0]) break
    segments.push({ index: match.index, segment: match[0] })
  }
  return segments.length ? segments : [{ index: 0, segment: content }]
}

/** Ported from Web writing-correction-context.ts: reconstructs full sentence context cleanly. */
function writingCorrectionContext(
  content: string,
  error: WritingCorrectionItem,
  errors: WritingCorrectionItem[],
): { original: string; corrected: string } | null {
  const focus = locateCorrection(content, error)
  if (!focus || /\s\/\s/.test(error.correction)) return null
  const segments = segmentSentences(content)
  const first = segments.find(
    (row) =>
      focus.start >= row.index && focus.start < row.index + row.segment.length,
  )
  const last = segments.find(
    (row) =>
      focus.end > row.index && focus.end <= row.index + row.segment.length,
  )
  if (!first || !last) return null
  const start = first.index
  const end = last.index + last.segment.length
  const edits = errors
    .flatMap((candidate) => {
      if (candidate !== error && (candidate.type || '').toUpperCase() === 'STYLE') {
        return []
      }
      const location = locateCorrection(content, candidate)
      if (!location || location.start < start || location.end > end) return []
      if (/\s\/\s/.test(candidate.correction)) return []
      return [{ ...location, replacement: candidate.correction }]
    })
    .sort((a, b) => a.start - b.start)
  const unique = edits.filter(
    (edit, index) =>
      !edits
        .slice(0, index)
        .some(
          (other) =>
            other.start === edit.start &&
            other.end === edit.end &&
            other.replacement === edit.replacement,
        ),
  )
  if (unique.some((edit, index) => index > 0 && edit.start < unique[index - 1].end)) {
    return null
  }
  let corrected = content.slice(start, end)
  for (const edit of [...unique].reverse()) {
    corrected =
      corrected.slice(0, edit.start - start) +
      edit.replacement +
      corrected.slice(edit.end - start)
  }
  return {
    original: content.slice(start, end).trim(),
    corrected: corrected.trim(),
  }
}

function isWordChar(ch: string | undefined): boolean {
  if (!ch) return false
  return /[A-Za-z0-9'\u00C0-\u024F\u1E00-\u1EFF]/.test(ch)
}

function writingChangedSpan(original: string, corrected: string) {
  let start = 0
  let oldEnd = original.length
  let newEnd = corrected.length
  while (start < oldEnd && start < newEnd && original[start] === corrected[start]) {
    start++
  }
  while (
    oldEnd > start &&
    newEnd > start &&
    original[oldEnd - 1] === corrected[newEnd - 1]
  ) {
    oldEnd--
    newEnd--
  }
  while (start > 0 && isWordChar(original[start - 1])) start--
  while (
    oldEnd > start &&
    oldEnd < original.length &&
    isWordChar(original[oldEnd - 1]) &&
    isWordChar(original[oldEnd])
  ) {
    oldEnd++
  }
  while (
    newEnd > start &&
    newEnd < corrected.length &&
    isWordChar(corrected[newEnd - 1]) &&
    isWordChar(corrected[newEnd])
  ) {
    newEnd++
  }
  return { start, oldEnd, newEnd }
}

function formatErrorTypeLabel(type: string | undefined, tr: (vi: string, en: string) => string) {
  const upper = (type || 'GRAMMAR').toUpperCase()
  if (upper.includes('STYLE')) {
    return tr('Gợi ý văn phong (tùy chọn)', 'Optional style suggestion')
  }
  if (upper.includes('SPELLING')) return tr('Chính tả', 'Spelling')
  if (upper.includes('FORMAT')) return tr('Định dạng', 'Format')
  if (upper.includes('VOCAB')) return tr('Từ vựng', 'Vocabulary')
  if (upper.includes('PUNCTUATION')) return tr('Dấu câu', 'Punctuation')
  if (upper.includes('GRAMMAR')) return tr('Ngữ pháp', 'Grammar')
  return type || tr('Ngữ pháp', 'Grammar')
}

interface Props {
  visible: boolean
  submission: WritingSubmission | null
  exercise: WritingExercise | null
  onClose: () => void
  onTryAgain: () => void
  onReviewMistakes?: () => void
  onNextExercise?: () => void
}

export function WritingResultModal({
  visible,
  submission,
  exercise,
  onClose,
  onTryAgain,
  onReviewMistakes,
  onNextExercise,
}: Props) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const vi = i18n.language.startsWith('vi')
  const tr = (a: string, b: string) => (vi ? a : b)

  const [activeTab, setActiveTab] = useState<WritingResultTab>('corrections')
  const [selectedErrorCategory, setSelectedErrorCategory] =
    useState<string>('ALL')
  const [focusedErrorId, setFocusedErrorId] = useState<string | null>(null)
  const [requirementsOpen, setRequirementsOpen] = useState(false)
  const [promptCardOpen, setPromptCardOpen] = useState(false)
  const [imageZoomOpen, setImageZoomOpen] = useState(false)
  const [expandedCriteria, setExpandedCriteria] = useState<
    Record<string, boolean>
  >({ task_achievement: true })
  const [showWeightExplanation, setShowWeightExplanation] = useState(false)

  useEffect(() => {
    setActiveTab('corrections')
    setSelectedErrorCategory('ALL')
    setFocusedErrorId(null)
    setRequirementsOpen(false)
    setPromptCardOpen(false)
    setExpandedCriteria({ task_achievement: true })
    setShowWeightExplanation(false)
  }, [submission?.id])

  const comparison = useWritingComparisonQuery(
    submission?.id,
    visible && !!submission?.parent_submission_id,
  )

  const reviewState = usePracticeReview(
    'WRITING',
    submission?.id,
    visible && Number.isFinite(submission?.overall_score),
  )

  const imageId = exercise?.prompt_image_id || exercise?.media_id
  const promptImage = useWritingImage(
    imageId,
    visible && Boolean(exercise) && Boolean(imageId),
  )

  const promptBlocks = useMemo(
    () => (exercise ? resolveResultPromptBlocks(exercise) : null),
    [exercise],
  )

  const rawErrors = useMemo(
    () => (submission?.ai_evaluation?.errors || []) as WritingCorrectionItem[],
    [submission?.ai_evaluation?.errors],
  )

  // Sort hard errors first, optional STYLE suggestions after.
  const indexedErrors = useMemo<IndexedCorrection[]>(() => {
    const mapped = rawErrors.map((error, originalIdx) => ({
      id: `${originalIdx}:${(error.original || '').trim().toLowerCase()}`,
      error,
      isStyle: (error.type || '').toUpperCase().includes('STYLE'),
    }))
    return [
      ...mapped.filter((item) => !item.isStyle),
      ...mapped.filter((item) => item.isStyle),
    ]
  }, [rawErrors])

  if (!submission) return null

  const evaluation = submission.ai_evaluation
  const toeic = submission.grading_standard === 'TOEIC'
  const taskAssessment = (reviewState.query.data?.review?.teacher_grading
    ?.task_assessment ||
    evaluation?.task_assessment) as TaskAssessmentExtended | undefined
  const taskPolicy = (reviewState.query.data?.review?.teacher_grading
    ?.score_policy || evaluation?.score_policy) as
    | ScorePolicyExtended
    | undefined

  const rubricWeights = Object.entries(
    evaluation?.rubric_snapshot?.weights || {},
  ).filter(([, weight]) => typeof weight === 'number' && weight > 0)
  const weightSum = rubricWeights.reduce(
    (total, [, weight]) => total + weight,
    0,
  )

  const categories = [
    { id: 'ALL', labelVi: 'Tất cả', labelEn: 'All', count: indexedErrors.length },
    {
      id: 'GRAMMAR',
      labelVi: 'Ngữ pháp',
      labelEn: 'Grammar',
      count: indexedErrors.filter((item) =>
        (item.error.type || '').toUpperCase().includes('GRAMMAR'),
      ).length,
    },
    {
      id: 'VOCABULARY',
      labelVi: 'Từ vựng',
      labelEn: 'Vocabulary',
      count: indexedErrors.filter((item) =>
        (item.error.type || '').toUpperCase().includes('VOCAB'),
      ).length,
    },
    {
      id: 'SPELLING',
      labelVi: 'Chính tả',
      labelEn: 'Spelling',
      count: indexedErrors.filter((item) =>
        (item.error.type || '').toUpperCase().includes('SPELLING'),
      ).length,
    },
    {
      id: 'PUNCTUATION',
      labelVi: 'Dấu câu',
      labelEn: 'Punctuation',
      count: indexedErrors.filter((item) =>
        (item.error.type || '').toUpperCase().includes('PUNCTUATION'),
      ).length,
    },
    {
      id: 'FORMAT',
      labelVi: 'Định dạng',
      labelEn: 'Format',
      count: indexedErrors.filter((item) =>
        (item.error.type || '').toUpperCase().includes('FORMAT'),
      ).length,
    },
    {
      id: 'STYLE',
      labelVi: 'Văn phong',
      labelEn: 'Style',
      count: indexedErrors.filter((item) => item.isStyle).length,
    },
  ].filter((c) => c.id === 'ALL' || c.count > 0)

  const baseFilteredErrors = indexedErrors.filter((item) => {
    if (selectedErrorCategory === 'ALL') return true
    if (selectedErrorCategory === 'VOCABULARY') {
      return (item.error.type || '').toUpperCase().includes('VOCAB')
    }
    return (item.error.type || '').toUpperCase().includes(selectedErrorCategory)
  })

  // If user tapped an inline highlight in So sánh, hoist the matched card to the top so it's immediately visible.
  const filteredErrors = focusedErrorId
    ? [
        ...baseFilteredErrors.filter((item) => item.id === focusedErrorId),
        ...baseFilteredErrors.filter((item) => item.id !== focusedErrorId),
      ]
    : baseFilteredErrors

  const allCriteriaExpanded = criteriaConfig.every(
    (c) => expandedCriteria[c.key],
  )
  const toggleAllCriteria = () => {
    const nextVal = !allCriteriaExpanded
    const nextState: Record<string, boolean> = {}
    for (const c of criteriaConfig) nextState[c.key] = nextVal
    setExpandedCriteria(nextState)
  }

  const outcomeTone = taskAssessment
    ? taskAssessment.outcome === 'ON_TASK'
      ? {
          bg: colors.primarySoft,
          border: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
          text: colors.primary,
          pill: tr('Đạt yêu cầu', 'Fulfilled'),
        }
      : taskAssessment.outcome === 'PARTIAL' ||
          taskAssessment.outcome === 'UNCERTAIN'
        ? {
            bg: colors.warningSoft,
            border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
            text: colors.warning,
            pill: tr('Thiếu chi tiết', 'Partial'),
          }
        : {
            bg: colors.errorSoft,
            border: isDark ? 'rgba(244, 63, 94, 0.35)' : '#FECDD3',
            text: colors.error,
            pill: tr('Cần lưu ý', 'Attention'),
          }
    : null

  const reqStatusMeta = (status: TaskRequirementItem['status']) => {
    if (status === 'MET') {
      return {
        label: tr('Đã đáp ứng', 'Met'),
        bg: colors.primarySoft,
        text: colors.primary,
        border: isDark ? 'rgba(129, 140, 248, 0.3)' : '#C7D2FE',
      }
    }
    if (status === 'PARTIAL') {
      return {
        label: tr('Chưa đầy đủ', 'Partial'),
        bg: colors.warningSoft,
        text: colors.warning,
        border: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
      }
    }
    if (status === 'MISSING') {
      return {
        label: tr('Chưa thực hiện', 'Missing'),
        bg: colors.errorSoft,
        text: colors.error,
        border: isDark ? 'rgba(244, 63, 94, 0.3)' : '#FECDD3',
      }
    }
    return {
      label: tr('Chưa xác định', 'Unknown'),
      bg: colors.surfaceSubtle,
      text: colors.textSecondary,
      border: colors.border,
    }
  }

  const incomingEmail = exercise?.incoming_email
  const hasIncomingEmailMeta = Boolean(
    incomingEmail &&
      (incomingEmail.from ||
        incomingEmail.to ||
        incomingEmail.subject ||
        incomingEmail.date),
  )
  const cleanKeywords = (exercise?.keywords || []).filter((kw) =>
    Boolean(kw && kw.trim()),
  )
  const backgroundContext = exercise
    ? (
        (vi
          ? exercise.background_context_vi || exercise.background_context
          : exercise.background_context || exercise.background_context_vi) || ''
      ).trim()
    : ''
  const guidingQuestions = (exercise?.guiding_questions || []).filter((q) =>
    Boolean(q && q.trim()),
  )

  const strengths = evaluation?.strengths || []
  const weaknesses = evaluation?.weaknesses || []
  const improvementTips = evaluation?.improvement_tips || []

  return (
    <WritingResultFrame
      visible={visible}
      title={
        vi
          ? exercise?.title_vi ||
            exercise?.title ||
            submission.task_snapshot?.title
          : exercise?.title || submission.task_snapshot?.title
      }
      onClose={onClose}
    >
      {/* 1. Score Summary Hero FIRST */}
      <WritingResultSummary
        submission={submission}
        exercise={exercise}
        review={reviewState.query.data}
      />

      {/* 2. Task Assessment with collapsible requirement checklist */}
      {taskAssessment && outcomeTone ? (
        <View
          style={{
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            padding: 15,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              paddingBottom: 8,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 13.5,
                fontWeight: '800',
                color: colors.textPrimary,
              }}
            >
              {
                {
                  ON_TASK: tr('Đáp ứng đầy đủ nhiệm vụ', 'Task fulfilled'),
                  PARTIAL: tr(
                    'Đáp ứng một phần nhiệm vụ',
                    'Task partially fulfilled',
                  ),
                  OFF_TOPIC: tr('Bài viết hoàn toàn lệch đề', 'Off-topic response'),
                  UNGRADABLE: tr(
                    'Không có nội dung có thể chấm',
                    'No assessable response',
                  ),
                  UNCERTAIN: tr(
                    'Cần kiểm tra đánh giá đáp ứng đề',
                    'Task assessment needs review',
                  ),
                }[taskAssessment.outcome]
              }
            </Text>
            <View
              style={{
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: outcomeTone.bg,
                borderWidth: 1,
                borderColor: outcomeTone.border,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: outcomeTone.text,
                }}
              >
                {outcomeTone.pill}
              </Text>
            </View>
          </View>

          {Boolean(taskAssessment.reason) ? (
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
                padding: 11,
              }}
            >
              <Text
                selectable
                style={{
                  fontSize: 13,
                  lineHeight: 20,
                  color: colors.textPrimary,
                }}
              >
                {taskAssessment.reason}
              </Text>
            </View>
          ) : null}

          {taskPolicy &&
          (taskPolicy.pre_policy_score !== taskPolicy.final_score ||
            taskPolicy.applied_cap === 0) ? (
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>
              {tr('Điểm trước điều kiện', 'Score before task gate')}:{' '}
              {taskPolicy.pre_policy_score} · {tr('Điểm cuối', 'Final score')}:{' '}
              {taskPolicy.final_score}
            </Text>
          ) : null}

          {taskPolicy?.applied_cap === 0 ? (
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(244, 63, 94, 0.35)' : '#FECDD3',
                backgroundColor: colors.errorSoft,
                padding: 10,
              }}
            >
              <Text style={{ fontSize: 12, lineHeight: 18, color: colors.error }}>
                {tr(
                  'Điểm bài làm: 0/100. Điểm ngôn ngữ được giữ để hướng dẫn học và không bù cho việc không thực hiện nhiệm vụ.',
                  'Assignment score: 0/100. Language diagnostics are retained for learning and do not compensate for an unfulfilled task.',
                )}
              </Text>
            </View>
          ) : typeof taskPolicy?.applied_cap === 'number' &&
            taskPolicy.applied_cap > 0 ? (
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
                backgroundColor: colors.warningSoft,
                padding: 10,
                gap: 4,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  lineHeight: 18,
                  color: colors.warning,
                }}
              >
                {tr(
                  `Áp dụng thang trần tối đa ${taskPolicy.applied_cap}/100${
                    taskPolicy.pre_policy_score !== taskPolicy.final_score
                      ? ` (${taskPolicy.pre_policy_score} → ${taskPolicy.final_score})`
                      : ''
                  }`,
                  `Score ceiling applied: max ${taskPolicy.applied_cap}/100${
                    taskPolicy.pre_policy_score !== taskPolicy.final_score
                      ? ` (${taskPolicy.pre_policy_score} → ${taskPolicy.final_score})`
                      : ''
                  }`,
                )}
              </Text>
              {Array.isArray(taskPolicy.cap_reasons) &&
              taskPolicy.cap_reasons.length > 0 ? (
                <View style={{ gap: 2 }}>
                  {taskPolicy.cap_reasons.map((item, idx) => (
                    <Text
                      key={`${item.code}-${idx}`}
                      style={{
                        fontSize: 11.5,
                        lineHeight: 17,
                        color: colors.textSecondary,
                      }}
                    >
                      • {item.detail}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {taskPolicy?.reason_code === 'TURN_COVERAGE' ? (
            <View
              style={{
                borderRadius: 12,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
                backgroundColor: colors.warningSoft,
                padding: 10,
              }}
            >
              <Text style={{ fontSize: 12, lineHeight: 18, color: colors.warning }}>
                {tr(
                  'Điểm tối đa bị giới hạn theo mức hoàn thành từng yêu cầu đề bài.',
                  'The score ceiling follows the completion level of each task requirement.',
                )}
              </Text>
            </View>
          ) : null}

          {taskAssessment.requirements && taskAssessment.requirements.length > 0 ? (
            <View style={{ gap: 8 }}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityState={{ expanded: requirementsOpen }}
                onPress={() => setRequirementsOpen((prev) => !prev)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surfaceSubtle,
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    color: colors.textSecondary,
                  }}
                >
                  {tr(
                    `Đối chiếu từng yêu cầu (${taskAssessment.requirements.length})`,
                    `Requirement coverage (${taskAssessment.requirements.length})`,
                  )}
                </Text>
                {requirementsOpen ? (
                  <ChevronUp size={15} color={colors.textSecondary} />
                ) : (
                  <ChevronDown size={15} color={colors.textSecondary} />
                )}
              </TouchableOpacity>

              {requirementsOpen ? (
                <View style={{ gap: 8 }}>
                  {taskAssessment.requirements.map((req, index) => {
                    const st = reqStatusMeta(req.status)
                    return (
                      <View
                        key={req.requirement_id || index}
                        style={{
                          borderRadius: 14,
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surfaceSubtle,
                          padding: 12,
                          gap: 8,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: 8,
                          }}
                        >
                          <View style={{ flex: 1, gap: 2 }}>
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: '800',
                                textTransform: 'uppercase',
                                color: colors.textTertiary,
                              }}
                            >
                              {tr('Yêu cầu đối chiếu', 'Evaluated requirement')}
                            </Text>
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: '700',
                                lineHeight: 19,
                                color: colors.textPrimary,
                              }}
                            >
                              {req.text ||
                                (index === 0
                                  ? tr('Nhiệm vụ chính', 'Core task')
                                  : `${tr('Yêu cầu', 'Requirement')} ${index}`)}
                            </Text>
                          </View>
                          <View
                            style={{
                              paddingHorizontal: 8,
                              paddingVertical: 3,
                              borderRadius: 999,
                              backgroundColor: st.bg,
                              borderWidth: 1,
                              borderColor: st.border,
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 10.5,
                                fontWeight: '700',
                                color: st.text,
                              }}
                            >
                              {st.label}
                            </Text>
                          </View>
                        </View>

                        {req.evidence && req.evidence.length > 0 ? (
                          <View style={{ gap: 5 }}>
                            <Text
                              style={{
                                fontSize: 10,
                                fontWeight: '800',
                                textTransform: 'uppercase',
                                color: colors.textTertiary,
                              }}
                            >
                              {tr(
                                'Trích dẫn từ bài làm của bạn',
                                'Evidence from your response',
                              )}
                            </Text>
                            {req.evidence.map((quote, qIdx) => (
                              <View
                                key={qIdx}
                                style={{
                                  borderLeftWidth: 2.5,
                                  borderLeftColor: colors.primary,
                                  backgroundColor: colors.surface,
                                  paddingHorizontal: 10,
                                  paddingVertical: 6,
                                  borderTopRightRadius: 8,
                                  borderBottomRightRadius: 8,
                                }}
                              >
                                <Text
                                  selectable
                                  style={{
                                    fontSize: 12,
                                    fontStyle: 'italic',
                                    lineHeight: 18,
                                    color: colors.textSecondary,
                                  }}
                                >
                                  “{quote}”
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : (
                          <Text
                            style={{
                              fontSize: 12,
                              fontStyle: 'italic',
                              color: colors.textTertiary,
                            }}
                          >
                            {tr(
                              'Chưa tìm thấy nội dung đáp ứng trong bài làm.',
                              'No matching content found in your response.',
                            )}
                          </Text>
                        )}
                      </View>
                    )
                  })}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* 3. Collapsible Prompt / Photo Reference Card */}
      {exercise && promptBlocks ? (
        <View
          style={{
            borderRadius: 20,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            overflow: 'hidden',
          }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: promptCardOpen }}
            onPress={() => setPromptCardOpen((prev) => !prev)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 14,
              paddingVertical: 13,
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }}>
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: colors.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ClipboardList size={15} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: '800',
                    textTransform: 'uppercase',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  {tr('Đề bài & Yêu cầu', 'Prompt & Requirements')}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 11.5, color: colors.textSecondary }}
                >
                  {promptCardOpen
                    ? tr('Chạm để thu gọn đề bài', 'Tap to collapse prompt')
                    : tr('Xem lại đề bài, ảnh hoặc email nguồn', 'Review task prompt, photo or email')}
                </Text>
              </View>
            </View>
            {promptCardOpen ? (
              <ChevronUp size={16} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={colors.textSecondary} />
            )}
          </TouchableOpacity>

          {promptCardOpen ? (
            <View
              style={{
                paddingHorizontal: 14,
                paddingBottom: 14,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: colors.border,
                gap: 10,
              }}
            >
              {promptImage.data ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={tr('Phóng to ảnh đề bài', 'Expand task photo')}
                  onPress={() => setImageZoomOpen(true)}
                  style={{
                    width: '100%',
                    height: 200,
                    borderRadius: 14,
                    overflow: 'hidden',
                    backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
                    borderWidth: 1,
                    borderColor: colors.border,
                    position: 'relative',
                  }}
                >
                  <ExpoImage
                    source={{ uri: promptImage.data }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      bottom: 0,
                      left: 0,
                      opacity: isDark ? 0.42 : 0.62,
                    }}
                    contentFit="cover"
                    blurRadius={22}
                  />
                  <ExpoImage
                    source={{ uri: promptImage.data }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="contain"
                    transition={160}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 8,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: 9,
                      paddingVertical: 5,
                      borderRadius: 999,
                      backgroundColor: 'rgba(15, 23, 42, 0.72)',
                    }}
                  >
                    <Maximize2 size={11} color="#FFFFFF" />
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>
                      {tr('Phóng to ảnh', 'Expand photo')}
                    </Text>
                  </View>
                </TouchableOpacity>
              ) : null}

              {backgroundContext ? (
                <View
                  style={{
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                    padding: 10,
                    gap: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      color: colors.textTertiary,
                    }}
                  >
                    {tr('Bối cảnh', 'Background context')}
                  </Text>
                  <Text
                    selectable
                    style={{
                      fontSize: 12.5,
                      lineHeight: 19,
                      color: colors.textSecondary,
                    }}
                  >
                    {backgroundContext}
                  </Text>
                </View>
              ) : null}

              {promptBlocks.instructions ? (
                <Text
                  selectable
                  style={{
                    fontSize: 13,
                    lineHeight: 19,
                    color: colors.textSecondary,
                  }}
                >
                  {promptBlocks.instructions}
                </Text>
              ) : null}

              {hasIncomingEmailMeta || promptBlocks.sourceText ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Mail size={12.5} color={colors.primary} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        textTransform: 'uppercase',
                        color: colors.textTertiary,
                      }}
                    >
                      {promptBlocks.isEmail || hasIncomingEmailMeta
                        ? tr('Email nguồn', 'Original email')
                        : tr('Văn bản nguồn', 'Source text')}
                    </Text>
                  </View>
                  {hasIncomingEmailMeta ? (
                    <View
                      style={{
                        paddingBottom: promptBlocks.sourceText ? 6 : 0,
                        borderBottomWidth: promptBlocks.sourceText ? 1 : 0,
                        borderBottomColor: colors.border,
                        gap: 2,
                      }}
                    >
                      {incomingEmail?.from ? (
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                            From:{' '}
                          </Text>
                          {incomingEmail.from}
                        </Text>
                      ) : null}
                      {incomingEmail?.to ? (
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                            To:{' '}
                          </Text>
                          {incomingEmail.to}
                        </Text>
                      ) : null}
                      {incomingEmail?.subject ? (
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                          <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                            Subject:{' '}
                          </Text>
                          {incomingEmail.subject}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                  {promptBlocks.sourceText ? (
                    <Text
                      selectable
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textPrimary,
                      }}
                    >
                      {promptBlocks.sourceText}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {promptBlocks.promptEn ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceSubtle,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      color: colors.textTertiary,
                    }}
                  >
                    {tr('Đề bài', 'Prompt')}
                  </Text>
                  <Text
                    selectable
                    style={{
                      fontSize: 13.5,
                      fontWeight: '700',
                      lineHeight: 20,
                      color: colors.textPrimary,
                    }}
                  >
                    {promptBlocks.promptEn}
                  </Text>
                  {vi && promptBlocks.promptVi ? (
                    <Text
                      selectable
                      style={{
                        fontSize: 12.5,
                        lineHeight: 19,
                        color: colors.textSecondary,
                        paddingTop: 6,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      }}
                    >
                      {promptBlocks.promptVi}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {guidingQuestions.length > 0 ? (
                <View
                  style={{
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(129, 140, 248, 0.25)' : '#C7D2FE',
                    backgroundColor: colors.primarySoft,
                    padding: 12,
                    gap: 6,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <HelpCircle size={13} color={colors.primary} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        textTransform: 'uppercase',
                        color: colors.primary,
                      }}
                    >
                      {tr('Câu hỏi gợi ý', 'Guiding questions')}
                    </Text>
                  </View>
                  {guidingQuestions.map((question, idx) => (
                    <View key={idx} style={{ gap: 1 }}>
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: '600',
                          lineHeight: 18,
                          color: colors.textPrimary,
                        }}
                      >
                        {idx + 1}. {question}
                      </Text>
                      {vi && exercise.guiding_questions_vi?.[idx] ? (
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontStyle: 'italic',
                            color: colors.textSecondary,
                          }}
                        >
                          {exercise.guiding_questions_vi[idx]}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {exercise.min_words ||
              exercise.max_words ||
              cleanKeywords.length > 0 ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {exercise.min_words ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceSubtle,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                      >
                        {tr(
                          `Tối thiểu ${exercise.min_words} từ`,
                          `Min ${exercise.min_words} words`,
                        )}
                      </Text>
                    </View>
                  ) : null}
                  {exercise.max_words ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: colors.border,
                        backgroundColor: colors.surfaceSubtle,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                      >
                        {tr(
                          `Tối đa ${exercise.max_words} từ`,
                          `Max ${exercise.max_words} words`,
                        )}
                      </Text>
                    </View>
                  ) : null}
                  {cleanKeywords.map((kw, kwIdx) => (
                    <View
                      key={kwIdx}
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.primarySoft,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: colors.primary,
                        }}
                      >
                        {kw}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* 4. Tabs: Sửa lỗi / So sánh / 6 tiêu chí */}
      <WritingResultTabs
        activeTab={activeTab}
        errorCount={indexedErrors.length}
        onChange={setActiveTab}
      />

      {activeTab === 'corrections' ? (
        <View style={{ gap: 12 }}>
          {categories.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingVertical: 2 }}
            >
              {categories.map((cat) => {
                const isSelected = selectedErrorCategory === cat.id
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => {
                      setSelectedErrorCategory(cat.id)
                      setFocusedErrorId(null)
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 999,
                      borderWidth: 1,
                      backgroundColor: isSelected
                        ? colors.primary
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: isSelected ? '#FFFFFF' : colors.textSecondary,
                      }}
                    >
                      {vi ? cat.labelVi : cat.labelEn} ({cat.count})
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          ) : null}

          {filteredErrors.length > 0 ? (
            filteredErrors.map((item, idx) => {
              const { error, isStyle, id } = item
              const isFocused = focusedErrorId === id
              const ctx = writingCorrectionContext(
                submission.content,
                error,
                rawErrors,
              )
              const span = ctx
                ? writingChangedSpan(ctx.original, ctx.corrected)
                : null

              const accentColor = isStyle ? colors.primary : colors.error
              const accentSoftBg = isStyle
                ? colors.primarySoft
                : colors.errorSoft
              const cardBorder = isFocused
                ? colors.primary
                : isStyle
                  ? isDark
                    ? 'rgba(129, 140, 248, 0.35)'
                    : '#C7D2FE'
                  : colors.border

              return (
                <View
                  key={id}
                  style={{
                    borderRadius: 18,
                    borderWidth: isFocused ? 2 : 1,
                    borderColor: cardBorder,
                    backgroundColor: colors.surface,
                    padding: 15,
                    gap: 10,
                  }}
                >
                  {isFocused ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 10,
                        backgroundColor: colors.primarySoft,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: colors.primary,
                        }}
                      >
                        {tr('Đã chọn từ bài viết của bạn', 'Selected from your essay')}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => setFocusedErrorId(null)}
                      >
                        <Text
                          style={{
                            fontSize: 11.5,
                            fontWeight: '800',
                            color: colors.primary,
                          }}
                        >
                          {tr('Bỏ ghim', 'Clear')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: accentSoftBg,
                      }}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 4,
                          backgroundColor: accentColor,
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          color: accentColor,
                          textTransform: isStyle ? 'none' : 'uppercase',
                        }}
                      >
                        {formatErrorTypeLabel(error.type, tr)}
                      </Text>
                    </View>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: colors.textTertiary,
                      }}
                    >
                      #{idx + 1}
                    </Text>
                  </View>

                  <View
                    style={{
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceSubtle,
                      padding: 12,
                      gap: 9,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                      <View
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: accentSoftBg,
                          marginTop: 2,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: accentColor,
                          }}
                        >
                          {tr('Gốc', 'Original')}
                        </Text>
                      </View>
                      {ctx && span ? (
                        <Text
                          selectable
                          style={{
                            flex: 1,
                            fontSize: 13.5,
                            lineHeight: 21,
                            color: colors.textPrimary,
                          }}
                        >
                          {ctx.original.slice(0, span.start)}
                          <Text
                            style={{
                              backgroundColor: accentSoftBg,
                              color: accentColor,
                              textDecorationLine: isStyle ? 'none' : 'line-through',
                              fontWeight: '700',
                            }}
                          >
                            {ctx.original.slice(span.start, span.oldEnd)}
                          </Text>
                          {ctx.original.slice(span.oldEnd)}
                        </Text>
                      ) : (
                        <Text
                          selectable
                          style={{
                            flex: 1,
                            fontSize: 13.5,
                            lineHeight: 20,
                            color: accentColor,
                            textDecorationLine: isStyle ? 'none' : 'line-through',
                          }}
                        >
                          {error.original}
                        </Text>
                      )}
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'flex-start',
                        gap: 8,
                        paddingTop: 8,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      }}
                    >
                      <View
                        style={{
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 6,
                          backgroundColor: isStyle
                            ? colors.primarySoft
                            : colors.successSoft,
                          marginTop: 2,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: '800',
                            color: isStyle ? colors.primary : colors.success,
                          }}
                        >
                          {isStyle ? tr('Gợi ý', 'Tip') : tr('Sửa', 'Fix')}
                        </Text>
                      </View>
                      {ctx && span ? (
                        <Text
                          selectable
                          style={{
                            flex: 1,
                            fontSize: 13.5,
                            lineHeight: 21,
                            color: colors.textPrimary,
                          }}
                        >
                          {ctx.corrected.slice(0, span.start)}
                          <Text
                            style={{
                              backgroundColor: isStyle
                                ? colors.primarySoft
                                : colors.successSoft,
                              color: isStyle ? colors.primary : colors.success,
                              fontWeight: '800',
                            }}
                          >
                            {ctx.corrected.slice(span.start, span.newEnd)}
                          </Text>
                          {ctx.corrected.slice(span.newEnd)}
                        </Text>
                      ) : (
                        <Text
                          selectable
                          style={{
                            flex: 1,
                            fontSize: 13.5,
                            lineHeight: 20,
                            fontWeight: '700',
                            color: isStyle ? colors.primary : colors.success,
                          }}
                        >
                          {error.correction}
                        </Text>
                      )}
                    </View>
                  </View>

                  {Boolean(error.explanation) ? (
                    <Text
                      selectable
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {error.explanation}
                    </Text>
                  ) : null}

                  <WritingCorrectionActions
                    submissionId={submission.id}
                    error={error}
                  />
                </View>
              )
            })
          ) : (
            <View
              style={{
                borderRadius: 20,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
                backgroundColor: colors.successSoft,
                padding: 24,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <CheckCircle2 size={36} color={colors.success} />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '800',
                  color: colors.success,
                }}
              >
                {tr(
                  'Không tìm thấy lỗi trong nhóm này!',
                  'No errors found in this category!',
                )}
              </Text>
              <Text
                style={{
                  fontSize: 12.5,
                  color: colors.textSecondary,
                  textAlign: 'center',
                }}
              >
                {tr(
                  'Bài viết thể hiện sự chuẩn xác tốt về từ vựng và cấu trúc ngữ pháp.',
                  'Good accuracy in vocabulary and sentence structures.',
                )}
              </Text>
            </View>
          )}
        </View>
      ) : null}

      {activeTab === 'comparison' ? (
        <View style={{ gap: 12 }}>
          <View
            style={{
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              padding: 15,
              gap: 10,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: colors.primary,
                  }}
                />
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: '800',
                    color: colors.textPrimary,
                  }}
                >
                  {tr('Bài viết của bạn', 'Your Writing')}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: colors.textSecondary,
                  }}
                >
                  {submission.word_count} {tr('từ', 'words')}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={tr('Chia sẻ bài viết', 'Share essay')}
                  onPress={() => void Share.share({ message: submission.content })}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 10,
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Share2 size={12} color={colors.textSecondary} />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: colors.textSecondary,
                    }}
                  >
                    {tr('Chia sẻ', 'Share')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {indexedErrors.length > 0 ? (
              <Text style={{ fontSize: 11.5, color: colors.textTertiary }}>
                {tr(
                  'Chạm vào phần được đánh dấu để xem chi tiết sửa lỗi tương ứng.',
                  'Tap any highlighted phrase to jump to its matching correction.',
                )}
              </Text>
            ) : null}

            <View
              style={{
                borderRadius: 14,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
                padding: 14,
              }}
            >
              <Text
                selectable
                style={{
                  fontSize: 15,
                  lineHeight: 24,
                  color: colors.textPrimary,
                }}
              >
                {(() => {
                  const candidates = indexedErrors
                    .map((item) => ({
                      item,
                      phrase: item.error.original?.trim() || '',
                    }))
                    .filter((row) => row.phrase.length >= 2)
                    .sort((a, b) => b.phrase.length - a.phrase.length)

                  if (!candidates.length) return submission.content

                  const escaped = Array.from(
                    new Set(candidates.map((c) => c.phrase)),
                  ).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
                  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')

                  return submission.content.split(regex).map((part, idx) => {
                    const matched = candidates.find(
                      (c) => c.phrase.toLowerCase() === part.toLowerCase(),
                    )
                    if (!matched) return <Text key={idx}>{part}</Text>
                    const isStyleHit = matched.item.isStyle
                    return (
                      <Text
                        key={idx}
                        onPress={() => {
                          setSelectedErrorCategory('ALL')
                          setFocusedErrorId(matched.item.id)
                          setActiveTab('corrections')
                        }}
                        style={{
                          backgroundColor: isStyleHit
                            ? colors.primarySoft
                            : colors.errorSoft,
                          color: isStyleHit ? colors.primary : colors.error,
                          fontWeight: '700',
                          textDecorationLine: 'underline',
                        }}
                      >
                        {part}
                      </Text>
                    )
                  })
                })()}
              </Text>
            </View>
          </View>
          {Boolean(evaluation?.suggested_version) ? (
            <View
              style={{
                borderRadius: 20,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
                backgroundColor: colors.surface,
                padding: 15,
                gap: 10,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                  <Sparkles size={14} color={colors.primary} />
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: '800',
                      color: colors.primary,
                    }}
                  >
                    {tr('Bản nâng cấp tham khảo từ AI', 'AI Suggested Revision')}
                  </Text>
                </View>

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={tr('Chia sẻ bản mẫu', 'Share sample')}
                  onPress={() =>
                    void Share.share({
                      message: evaluation?.suggested_version || '',
                    })
                  }
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 10,
                    backgroundColor: colors.successSoft,
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
                  }}
                >
                  <Share2 size={12} color={colors.success} />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: colors.success,
                    }}
                  >
                    {tr('Chia sẻ bản mẫu', 'Share sample')}
                  </Text>
                </TouchableOpacity>
              </View>

              <View
                style={{
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.28)' : '#A7F3D0',
                  backgroundColor: colors.successSoft,
                  padding: 14,
                }}
              >
                <Text
                  selectable
                  style={{
                    fontSize: 15,
                    lineHeight: 24,
                    color: colors.textPrimary,
                  }}
                >
                  {evaluation?.suggested_version}
                </Text>
              </View>
            </View>
          ) : null}

          {comparison.data?.has_comparison ? (
            <WritingComparisonCard comparison={comparison.data} />
          ) : null}
        </View>
      ) : null}

      {activeTab === 'criteria' ? (
        <View style={{ gap: 12 }}>
          <View
            style={{
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              padding: 15,
              gap: 10,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  color: colors.textSecondary,
                }}
              >
                {tr('Chi tiết 6 tiêu chí chấm điểm', '6 Assessment Criteria')}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={toggleAllCriteria}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: colors.primary,
                  }}
                >
                  {allCriteriaExpanded
                    ? tr('Thu gọn hết', 'Collapse all')
                    : tr('Mở tất cả', 'Expand all')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 8 }}>
              {criteriaConfig.map((item) => {
                const score = submission[item.field]
                const detail = evaluation?.criteria_feedback?.[item.key]
                const validNum = typeof score === 'number' ? score : 0
                const itemScoreInfo = getWritingScoreInfo(validNum, tr)
                const hasDetails = Boolean(
                  detail?.comment || detail?.evidence?.length,
                )
                const isOpen = Boolean(expandedCriteria[item.key])

                return (
                  <View
                    key={item.key}
                    style={{
                      borderRadius: 14,
                      borderWidth: 1,
                      borderColor: colors.border,
                      backgroundColor: colors.surfaceSubtle,
                      overflow: 'hidden',
                    }}
                  >
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={!hasDetails}
                      accessibilityState={{ expanded: isOpen }}
                      onPress={() =>
                        setExpandedCriteria((prev) => ({
                          ...prev,
                          [item.key]: !prev[item.key],
                        }))
                      }
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 11,
                        gap: 7,
                      }}
                    >
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <Text
                          style={{
                            flex: 1,
                            fontSize: 13,
                            fontWeight: '700',
                            color: colors.textPrimary,
                          }}
                        >
                          {vi ? item.vi : item.en}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text
                            className={`text-xs font-extrabold ${itemScoreInfo.color}`}
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {typeof score === 'number' ? `${score}/100` : '—'}
                          </Text>
                          {hasDetails ? (
                            isOpen ? (
                              <ChevronUp size={15} color={colors.textSecondary} />
                            ) : (
                              <ChevronDown size={15} color={colors.textSecondary} />
                            )
                          ) : null}
                        </View>
                      </View>
                      <View className="h-1.5 rounded-full bg-surface overflow-hidden">
                        <View
                          className={`h-full rounded-full ${itemScoreInfo.barColor}`}
                          style={{
                            width: `${Math.min(100, Math.max(0, validNum))}%`,
                          }}
                        />
                      </View>
                    </TouchableOpacity>

                    {hasDetails && isOpen ? (
                      <View
                        style={{
                          paddingHorizontal: 12,
                          paddingBottom: 12,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          backgroundColor: colors.surface,
                          gap: 6,
                        }}
                      >
                        {Boolean(detail?.comment) ? (
                          <Text
                            selectable
                            style={{
                              fontSize: 12.5,
                              lineHeight: 19,
                              color: colors.textSecondary,
                            }}
                          >
                            {detail?.comment}
                          </Text>
                        ) : null}
                        {Boolean(detail?.evidence?.length) ? (
                          <View style={{ gap: 4 }}>
                            {detail?.evidence?.map((quote, qIdx) => (
                              <View
                                key={qIdx}
                                style={{
                                  borderLeftWidth: 2,
                                  borderLeftColor: colors.primary,
                                  paddingLeft: 8,
                                }}
                              >
                                <Text
                                  selectable
                                  style={{
                                    fontSize: 12,
                                    fontStyle: 'italic',
                                    lineHeight: 18,
                                    color: colors.textPrimary,
                                  }}
                                >
                                  “{quote}”
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </View>
          </View>

          {/* Unified Strengths / Weaknesses / Next Steps card */}
          <View
            style={{
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              padding: 15,
              gap: 14,
            }}
          >
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                textTransform: 'uppercase',
                letterSpacing: 0.5,
                color: colors.textSecondary,
              }}
            >
              {tr('Tổng kết & Lộ trình cải thiện', 'Summary & Next Steps')}
            </Text>

            {[
              {
                key: 'strengths',
                label: tr('Điểm mạnh', 'Strengths'),
                icon: <CheckCircle2 size={14} color={colors.success} />,
                accent: colors.success,
                items: strengths,
              },
              {
                key: 'weaknesses',
                label: tr('Cần cải thiện', 'Areas to improve'),
                icon: <AlertTriangle size={14} color={colors.warning} />,
                accent: colors.warning,
                items: weaknesses,
              },
              {
                key: 'tips',
                label: tr('Việc nên làm tiếp', 'Next steps'),
                icon: <TrendingUp size={14} color={colors.primary} />,
                accent: colors.primary,
                items: improvementTips,
              },
            ].map((section, sIdx) => (
              <View
                key={section.key}
                style={{
                  gap: 6,
                  paddingTop: sIdx > 0 ? 12 : 0,
                  borderTopWidth: sIdx > 0 ? 1 : 0,
                  borderTopColor: colors.border,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {section.icon}
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '800',
                      color: colors.textPrimary,
                    }}
                  >
                    {section.label}
                  </Text>
                </View>

                {section.items.length > 0 ? (
                  section.items.map((text, i) => (
                    <Text
                      selectable
                      key={i}
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      • {text}
                    </Text>
                  ))
                ) : (
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontStyle: 'italic',
                      color: colors.textTertiary,
                    }}
                  >
                    {tr('Không có nhận xét bổ sung.', 'No additional notes.')}
                  </Text>
                )}
              </View>
            ))}
          </View>

          {toeic && !!evaluation?.rubric_snapshot?.bands.length ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
              <Text className="text-xs font-bold text-textPrimary">
                {tr('Thang điểm Rubric TOEIC', 'TOEIC Rubric Bands')}
              </Text>
              {evaluation.rubric_snapshot.bands.map((band, idx) => (
                <Text
                  selectable
                  key={idx}
                  className={`text-xs leading-4 ${
                    idx === submission.raw_score
                      ? 'font-bold text-primary'
                      : 'text-textSecondary'
                  }`}
                >
                  • {band}
                </Text>
              ))}
            </View>
          ) : null}

          {!toeic && weightSum > 0 ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2.5">
              <TouchableOpacity
                onPress={() => setShowWeightExplanation((prev) => !prev)}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                  <Info size={14} color={colors.primary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {tr(
                      'Cách tính điểm tổng bài viết',
                      'How overall score is calculated',
                    )}
                  </Text>
                </View>
                <ChevronDown
                  size={14}
                  color={colors.textSecondary}
                  style={{
                    transform: [
                      { rotate: showWeightExplanation ? '180deg' : '0deg' },
                    ],
                  }}
                />
              </TouchableOpacity>

              {showWeightExplanation ? (
                <View className="pt-2 border-t border-border/60 gap-2">
                  <Text className="text-xs text-textSecondary leading-5">
                    {tr(
                      'Điểm được tính theo trọng số và chuẩn thang trần chống lạm phát (writing-task-gate-v2): bài lệch đề nhận 0; bài thiếu độ dài, chép đề, nhiều lỗi ngữ pháp, mâu thuẫn ảnh/lập trường, sai giọng văn email hoặc mới đạt một phần (PARTIAL) sẽ được nén mượt theo mức trần tương ứng.',
                      'The overall score uses weighted criteria plus deterministic strict ceilings (writing-task-gate-v2): off-topic responses receive 0, while underlength, prompt copying, high error density, contradictions, email register failures, or partial fulfillment are smoothly scaled under their ceiling.',
                    )}
                  </Text>
                  <View className="gap-1.5 pt-1">
                    {rubricWeights.map(([key, weight]) => {
                      const cfg = criteriaConfig.find((c) => c.key === key)
                      const label = vi ? cfg?.vi || key : cfg?.en || key
                      const pct = Number(
                        ((weight / weightSum) * 100).toFixed(1),
                      )
                      return (
                        <View
                          key={key}
                          className="flex-row justify-between items-center py-1 border-b border-border/30"
                        >
                          <Text className="flex-1 min-w-0 pr-2 text-xs text-textSecondary">
                            {label}
                          </Text>
                          <Text className="text-xs font-bold text-primary">
                            {pct}%
                          </Text>
                        </View>
                      )
                    })}
                  </View>
                  {evaluation?.rubric_snapshot?.version === 'writing-v2' ? (
                    <Text className="text-[11px] text-textTertiary leading-4 mt-1">
                      {tr(
                        'Đây là trọng số đã lưu cùng lần chấm trước. Điểm lịch sử được giữ nguyên khi hệ thống cập nhật rubric.',
                        'These weights were saved with the earlier assessment. Historical scores are preserved when rubrics are updated.',
                      )}
                    </Text>
                  ) : null}
                </View>
              ) : null}
            </View>
          ) : null}

          {evaluation?.feedback_metadata_status === 'SANITIZED' ? (
            <View className="rounded-2xl border border-warning/25 bg-warningSoft p-3.5 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={13} color={colors.warning} />
                <Text className="text-xs font-bold text-warning">
                  {tr(
                    'Chuẩn hóa trích dẫn đối chiếu',
                    'Quotation Verification',
                  )}
                </Text>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {tr(
                  'Một số trích dẫn đã được chuẩn hóa hoặc lọc sau khi đối chiếu với bài gốc. Các trích dẫn hiển thị được đối chiếu với bài viết; việc lọc trích dẫn không tự thay đổi điểm.',
                  'Some quotations were normalized or filtered after checking the original writing. Displayed quotations are checked against your writing; filtering does not automatically change the score.',
                )}
              </Text>
            </View>
          ) : null}

          {toeic ? (
            <View className="rounded-2xl border border-primary/20 bg-primarySoft p-3.5 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <Award size={13} color={colors.primary} />
                <Text className="text-xs font-bold text-primary">
                  {tr('Quy chuẩn điểm nhiệm vụ TOEIC', 'TOEIC Rubric Standard')}
                </Text>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {tr(
                  'Điểm nhiệm vụ mô phỏng theo rubric TOEIC (0–3 hoặc 0–5). Không phải điểm TOEIC Writing toàn bài 0–200. Các chỉ số theo 6 tiêu chí là phản hồi chẩn đoán độc lập, không lấy trung bình để tính điểm nhiệm vụ.',
                  'This is a simulated task rubric score (0–3 or 0–5), not a full-test TOEIC score out of 200. The 6 diagnostic criteria are application analytics and not averaged into the task score.',
                )}
              </Text>
            </View>
          ) : null}

          {!submission.grading_version ? (
            <View className="rounded-xl border border-border bg-surfaceSubtle p-3">
              <Text className="text-xs text-textSecondary">
                {tr(
                  'Kết quả từ bộ chấm cũ; chưa có phản hồi rubric mới.',
                  'Legacy assessment; new rubric feedback is unavailable.',
                )}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* 5. PracticeReviewPanel & SRS Banner at the bottom */}
      <PracticeReviewPanel state={reviewState} />

      {['writing-v2', 'writing-v3', 'writing-v4'].includes(
        submission.grading_version || '',
      ) ? (
        <View
          style={{
            borderRadius: 18,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(129, 140, 248, 0.28)' : '#C7D2FE',
            backgroundColor: colors.primarySoft,
            padding: 15,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <BookOpen size={14} color={colors.primary} />
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: '800',
                color: colors.primary,
              }}
            >
              {tr('Theo dõi ôn tập Writing (SRS)', 'Writing SRS Tracking')}
            </Text>
          </View>
          <Text
            style={{
              fontSize: 12.5,
              lineHeight: 19,
              color: colors.textSecondary,
            }}
          >
            {submission.writing_srs_version !== 1
              ? tr(
                  'Điểm đã lưu. Bằng chứng và lịch ôn đang chờ đồng bộ; mở sổ tay để xem.',
                  'Grade saved. Review evidence pending sync; open notebook to view.',
                )
              : submission.writing_srs_summary?.some(
                    (row) => row.outcome === 'ERROR',
                  )
                ? tr(
                    'Đã tự động lưu các điểm ngữ pháp cần chú ý vào sổ tay cá nhân.',
                    'Mistake targets were automatically logged into your notebook.',
                  )
                : tr(
                    'Đã ghi nhận bài làm ổn định. Tiếp tục duy trì phong độ!',
                    'Stable usage recorded. Keep up the good work!',
                  )}
          </Text>
          {onReviewMistakes ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onReviewMistakes}
              style={{
                alignSelf: 'flex-start',
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 10,
                backgroundColor: colors.primary,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
                {tr('Mở sổ tay Writing', 'Open Writing notebook')}
              </Text>
              <ChevronRight size={13} color="#FFFFFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {/* 6. Bottom CTAs */}
      <View className="pt-2 gap-2">
        {onNextExercise ? (
          <WritingAction
            label={tr('Chuyển sang bài tiếp theo', 'Next exercise')}
            onPress={onNextExercise}
          />
        ) : null}
        <WritingAction
          secondary={Boolean(onNextExercise)}
          label={tr('Viết lại bài này', 'Retry this exercise')}
          onPress={onTryAgain}
        />
        {onReviewMistakes ? (
          <WritingAction
            secondary
            label={tr('Xem sổ tay Writing', 'Open Writing notebook')}
            onPress={onReviewMistakes}
          />
        ) : null}
      </View>

      {promptImage.data ? (
        <Modal
          visible={imageZoomOpen}
          animationType="fade"
          transparent
          statusBarTranslucent
          onRequestClose={() => setImageZoomOpen(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 6, 23, 0.94)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingTop: Platform.OS === 'ios' ? 54 : 24,
              paddingBottom: 24,
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: Platform.OS === 'ios' ? 54 : 24,
                right: 16,
                zIndex: 10,
              }}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={tr('Đóng ảnh phóng to', 'Close zoomed image')}
                onPress={() => setImageZoomOpen(false)}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ExpoImage
              source={{ uri: promptImage.data }}
              style={{ width: '100%', height: '82%' }}
              contentFit="contain"
              transition={160}
            />
          </View>
        </Modal>
      ) : null}
    </WritingResultFrame>
  )
}
