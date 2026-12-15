// Bộ thẻ hiển thị bài tập viết, bản nháp đang dở, lịch sử nộp bài và khung tải cho màn hình Luyện viết Writing
import { Text, View } from 'react-native'
import { TeacherReviewBadge } from '@/features/progress/components/teacher.review.badge'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  Award,
  Clock,
  FileEdit,
  FileText,
  Image as ImageIcon,
  Layers,
  Mail,
  PenTool,
  Play,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing.practice'
import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { writingScoreLabel } from '@/features/practice/lib/writing.mobile'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

export interface WritingFormatMeta {
  key: string
  label: string
  shortLabel: string
  toeicPart?: string
  accent: string
  softLight: string
  softDark: string
  icon: LucideIcon
}

const FORMAT_LABELS_VI: Record<string, string> = {
  DESCRIBE_PICTURE: 'Mô tả tranh',
  WRITE_EMAIL: 'Phản hồi email',
  EXPRESS_OPINION: 'Viết bài luận',
  SENTENCE_ARRANGEMENT: 'Sắp xếp câu',
  PARAPHRASING: 'Diễn đạt lại',
  KEYWORD_WRITING: 'Viết theo từ khóa',
  TOPIC_WRITING: 'Viết theo chủ đề',
  DIARY: 'Nhật ký',
}

const FORMAT_LABELS_EN: Record<string, string> = {
  DESCRIBE_PICTURE: 'Picture description',
  WRITE_EMAIL: 'Email reply',
  EXPRESS_OPINION: 'Opinion essay',
  SENTENCE_ARRANGEMENT: 'Sentence arrangement',
  PARAPHRASING: 'Paraphrasing',
  KEYWORD_WRITING: 'Keyword writing',
  TOPIC_WRITING: 'Topic writing',
  DIARY: 'Diary',
}

export function getWritingFormatMeta(
  type: string,
  isVi = true,
): WritingFormatMeta {
  switch (type) {
    case 'DESCRIBE_PICTURE':
      return {
        key: type,
        label: isVi ? 'Mô tả tranh' : 'Picture description',
        shortLabel: isVi ? 'Mô tả tranh' : 'Picture',
        toeicPart: 'Part 1',
        accent: '#059669',
        softLight: '#ECFDF5',
        softDark: 'rgba(16, 185, 129, 0.18)',
        icon: ImageIcon,
      }
    case 'WRITE_EMAIL':
      return {
        key: type,
        label: isVi ? 'Phản hồi email' : 'Email reply',
        shortLabel: 'Email',
        toeicPart: 'Part 2',
        accent: '#2563EB',
        softLight: '#EFF6FF',
        softDark: 'rgba(59, 130, 246, 0.18)',
        icon: Mail,
      }
    case 'EXPRESS_OPINION':
      return {
        key: type,
        label: isVi ? 'Viết bài luận' : 'Opinion essay',
        shortLabel: isVi ? 'Bài luận' : 'Essay',
        toeicPart: 'Part 3',
        accent: '#EA580C',
        softLight: '#FFF7ED',
        softDark: 'rgba(249, 115, 22, 0.18)',
        icon: PenTool,
      }
    case '':
      return {
        key: '',
        label: isVi ? 'Tất cả dạng bài' : 'All formats',
        shortLabel: isVi ? 'Tất cả' : 'All',
        accent: '#2B35CE',
        softLight: '#EEF2FF',
        softDark: 'rgba(99, 102, 241, 0.2)',
        icon: Layers,
      }
    default: {
      const fallback = isVi
        ? FORMAT_LABELS_VI[type] || 'Bài viết'
        : FORMAT_LABELS_EN[type] || 'Writing'
      return {
        key: type,
        label: fallback,
        shortLabel: fallback,
        accent: '#7C3AED',
        softLight: '#F5F3FF',
        softDark: 'rgba(139, 92, 246, 0.18)',
        icon: FileText,
      }
    }
  }
}

function formatDraftTimestamp(updatedAt?: string, isVi = true): string {
  if (!updatedAt) return ''
  const parsed = Date.parse(updatedAt)
  if (!Number.isFinite(parsed)) return ''
  const diffMs = Date.now() - parsed
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return isVi ? 'Vừa lưu' : 'Just saved'
  if (diffMin < 60) return isVi ? `${diffMin} phút trước` : `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return isVi ? `${diffHours} giờ trước` : `${diffHours}h ago`
  const date = new Date(parsed)
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month} ${hours}:${minutes}`
}

function getCefrPalette(level: string, isDark: boolean) {
  switch (level.toUpperCase()) {
    case 'A1':
    case 'A2':
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
        border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
        text: isDark ? '#34D399' : '#047857',
      }
    case 'B2':
      return {
        bg: isDark ? 'rgba(245, 158, 11, 0.18)' : '#FFFBEB',
        border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
        text: isDark ? '#FBBF24' : '#B45309',
      }
    case 'C1':
    case 'C2':
      return {
        bg: isDark ? 'rgba(244, 63, 94, 0.18)' : '#FFF1F2',
        border: isDark ? 'rgba(244, 63, 94, 0.35)' : '#FECDD3',
        text: isDark ? '#FB7185' : '#BE123C',
      }
    default:
      return {
        bg: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
        border: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
        text: isDark ? '#A5B4FC' : '#2B35CE',
      }
  }
}

interface WritingExerciseCardProps {
  exercise: WritingExercise
  onSelect: (exercise: WritingExercise) => void
}

export function WritingExerciseCard({
  exercise,
  onSelect,
}: WritingExerciseCardProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()
  const meta = getWritingFormatMeta(exercise.exercise_type, isVi)
  const TypeIcon = meta.icon
  const cefr = exercise.cefr_level || 'B1'
  const cefrTone = getCefrPalette(cefr, isDark)
  const difficultyLabel = practiceDifficultyLabel(
    resolvePracticeDifficulty(
      exercise.difficulty_level,
      exercise.writing_level,
      exercise.cefr_level,
    ),
    isVi,
  )
  const title = isVi
    ? exercise.title_vi || exercise.title
    : exercise.title || exercise.title_vi || ''
  const snippet = isVi
    ? exercise.prompt_vi ||
      exercise.prompt_en ||
      exercise.prompt ||
      exercise.description_vi ||
      exercise.description ||
      ''
    : exercise.prompt_en ||
      exercise.prompt ||
      exercise.prompt_vi ||
      exercise.description ||
      exercise.description_vi ||
      ''

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={
        isVi ? `Mở bài viết ${title}` : `Open writing task ${title}`
      }
      onPress={() => onSelect(exercise)}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        flexDirection: 'row',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: isDark ? 0.25 : 0.06,
        shadowRadius: 14,
        elevation: 2,
      }}
    >
      <View style={{ width: 4.5, backgroundColor: meta.accent }} />

      <View style={{ flex: 1, padding: 15, gap: 10 }}>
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
              flexWrap: 'wrap',
              flex: 1,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: isDark ? meta.softDark : meta.softLight,
              }}
            >
              <TypeIcon size={12} color={meta.accent} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: meta.accent,
                }}
              >
                {meta.label}
              </Text>
            </View>

            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
                backgroundColor: colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textSecondary,
                }}
              >
                {exercise.grading_standard === 'TOEIC'
                  ? exercise.toeic_part
                    ? `TOEIC Part ${exercise.toeic_part}`
                    : 'TOEIC Writing'
                  : isVi
                    ? 'Giao tiếp thực tế'
                    : 'Practical'}
              </Text>
            </View>
          </View>

          <View
            style={{
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 8,
              backgroundColor: cefrTone.bg,
              borderWidth: 1,
              borderColor: cefrTone.border,
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '800',
                color: cefrTone.text,
              }}
            >
              {difficultyLabel} · {cefr}
            </Text>
          </View>
        </View>

        <Text
          numberOfLines={2}
          style={{
            fontSize: 15,
            fontWeight: '800',
            lineHeight: 21,
            color: colors.textPrimary,
            letterSpacing: -0.2,
          }}
        >
          {title}
        </Text>

        {snippet ? (
          <View
            style={{
              paddingHorizontal: 11,
              paddingVertical: 9,
              borderRadius: 12,
              backgroundColor: colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: isDark
                ? 'rgba(148, 163, 184, 0.12)'
                : 'rgba(148, 163, 184, 0.16)',
            }}
          >
            <Text
              numberOfLines={2}
              style={{
                fontSize: 12,
                lineHeight: 18,
                color: colors.textSecondary,
              }}
            >
              {snippet}
            </Text>
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 4,
            gap: 8,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              flex: 1,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Target size={12} color={colors.textTertiary} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}
              >
                {exercise.min_words ?? 0}–{exercise.max_words || '∞'}{' '}
                {isVi ? 'từ' : 'words'}
              </Text>
            </View>

            {!!exercise.keywords && exercise.keywords.length > 0 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 7,
                  paddingVertical: 2.5,
                  borderRadius: 999,
                  backgroundColor: colors.primarySoft,
                }}
              >
                <Sparkles size={11} color={isDark ? '#A5B4FC' : colors.primary} />
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: isDark ? '#A5B4FC' : colors.primary,
                  }}
                >
                  {exercise.keywords.length} {isVi ? 'từ khóa' : 'keywords'}
                </Text>
              </View>
            ) : null}

            {typeof exercise.avg_score === 'number' && exercise.avg_score > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Award size={12} color={colors.success} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: colors.success,
                  }}
                >
                  {Math.round(exercise.avg_score)}%
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.25,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
              {isVi ? 'Viết ngay' : 'Write now'}
            </Text>
            <ArrowRight size={13} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </AnimatedPressable>
  )
}

export function WritingDraftCard({
  title,
  wordCount,
  updatedAt,
  cefrLevel,
  scopeLabel,
  compactHorizontal = false,
  onResume,
  onDelete,
}: {
  title: string
  wordCount: number
  updatedAt?: string
  cefrLevel?: string
  scopeLabel?: string
  compactHorizontal?: boolean
  onResume: () => void
  onDelete?: () => void
}) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()
  const timestamp = formatDraftTimestamp(updatedAt, isVi)
  const cefrTone = cefrLevel ? getCefrPalette(cefrLevel, isDark) : null
  const wordUnit = isVi ? 'từ' : 'words'
  const resumeLabel = isVi ? 'Viết tiếp' : 'Resume'

  if (compactHorizontal) {
    return (
      <View
        style={{
          width: 272,
          padding: 12,
          borderRadius: 18,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: isDark ? colors.border : 'rgba(43, 53, 206, 0.22)',
          gap: 10,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: isDark ? 0.2 : 0.05,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={
              isVi ? `Tiếp tục bản nháp ${title}` : `Resume draft ${title}`
            }
            onPress={onResume}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 9,
            }}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 11,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileEdit
                size={16}
                color={isDark ? '#A5B4FC' : colors.primary}
              />
            </View>

            <View style={{ flex: 1, gap: 2 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 13.5,
                  fontWeight: '700',
                  color: colors.textPrimary,
                }}
              >
                {title}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: isDark ? '#A5B4FC' : colors.primary,
                  }}
                >
                  {wordCount} {wordUnit}
                </Text>
                {timestamp ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                    <Clock size={10} color={colors.textTertiary} />
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 10.5, color: colors.textTertiary }}
                    >
                      {timestamp}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </AnimatedPressable>

          {onDelete ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={
                isVi ? `Xóa bản nháp ${title}` : `Delete draft ${title}`
              }
              hitSlop={6}
              onPress={onDelete}
              style={{
                width: 32,
                height: 32,
                borderRadius: 10,
                backgroundColor: colors.errorSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Trash2 size={14} color={colors.error} />
            </AnimatedPressable>
          ) : null}
        </View>

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={
            isVi ? `Tiếp tục bản nháp ${title}` : `Resume draft ${title}`
          }
          onPress={onResume}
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
              gap: 5,
              flex: 1,
            }}
          >
            {cefrLevel && cefrTone ? (
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 6,
                  backgroundColor: cefrTone.bg,
                  borderWidth: 1,
                  borderColor: cefrTone.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: cefrTone.text,
                  }}
                >
                  {cefrLevel}
                </Text>
              </View>
            ) : null}
            {scopeLabel ? (
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  borderRadius: 6,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: colors.textSecondary,
                  }}
                >
                  {scopeLabel}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5.5,
              borderRadius: 999,
              backgroundColor: colors.primary,
            }}
          >
            <Play size={10} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' }}>
              {resumeLabel}
            </Text>
          </View>
        </AnimatedPressable>
      </View>
    )
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 13,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: isDark ? colors.border : 'rgba(43, 53, 206, 0.22)',
      }}
    >
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={
          isVi ? `Tiếp tục bản nháp ${title}` : `Resume draft ${title}`
        }
        onPress={onResume}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 11,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 13,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <FileEdit size={18} color={isDark ? '#A5B4FC' : colors.primary} />
        </View>

        <View style={{ flex: 1, gap: 3 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 5,
            }}
          >
            {cefrLevel && cefrTone ? (
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 1.5,
                  borderRadius: 6,
                  backgroundColor: cefrTone.bg,
                  borderWidth: 1,
                  borderColor: cefrTone.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '800',
                    color: cefrTone.text,
                  }}
                >
                  {cefrLevel}
                </Text>
              </View>
            ) : null}
            {scopeLabel ? (
              <View
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 1.5,
                  borderRadius: 6,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: '700',
                    color: colors.textSecondary,
                  }}
                >
                  {scopeLabel}
                </Text>
              </View>
            ) : null}
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: isDark ? '#A5B4FC' : colors.primary,
              }}
            >
              {wordCount} {wordUnit}
            </Text>
            {timestamp ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Clock size={10} color={colors.textTertiary} />
                <Text style={{ fontSize: 10.5, color: colors.textTertiary }}>
                  {timestamp}
                </Text>
              </View>
            ) : null}
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontSize: 14,
              fontWeight: '700',
              color: colors.textPrimary,
            }}
          >
            {title}
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 11,
            paddingVertical: 8,
            borderRadius: 999,
            backgroundColor: colors.primary,
          }}
        >
          <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
            {resumeLabel}
          </Text>
        </View>
      </AnimatedPressable>

      {onDelete ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={
            isVi ? `Xóa bản nháp ${title}` : `Delete draft ${title}`
          }
          onPress={onDelete}
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: colors.errorSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Trash2 size={16} color={colors.error} />
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export function WritingHistoryCard({
  row,
  onOpen,
}: {
  row: WritingSubmission
  onOpen: () => void
}) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()
  const scoreText = writingScoreLabel(row)
  const numericScore =
    typeof row.overall_score === 'number'
      ? row.overall_score
      : typeof row.raw_score === 'number' &&
          typeof row.max_score === 'number' &&
          row.max_score > 0
        ? (row.raw_score / row.max_score) * 100
        : null

  const tone =
    numericScore === null
      ? { color: colors.primary, bg: isDark ? 'rgba(99, 102, 241, 0.18)' : '#EEF2FF' }
      : numericScore >= 80
        ? { color: '#10B981', bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5' }
        : numericScore >= 50
          ? { color: '#F59E0B', bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB' }
          : { color: '#F43F5E', bg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2' }

  const title = isVi
    ? row.exercise?.title_vi ||
      row.exercise?.title ||
      row.task_snapshot?.title ||
      'Bài viết đã lưu'
    : row.exercise?.title ||
      row.exercise?.title_vi ||
      row.task_snapshot?.title ||
      'Saved writing'

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={
        isVi ? `Xem chi tiết ${title}` : `View details for ${title}`
      }
      onPress={onOpen}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 15,
        gap: 10,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDark ? 0.2 : 0.05,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View
          style={{
            minWidth: 58,
            height: 46,
            paddingHorizontal: 10,
            borderRadius: 14,
            backgroundColor: tone.bg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 14, fontWeight: '800', color: tone.color }}>
            {scoreText}
          </Text>
        </View>

        <View style={{ flex: 1, gap: 3 }}>
          <Text
            numberOfLines={2}
            style={{
              fontSize: 14,
              fontWeight: '800',
              lineHeight: 20,
              color: colors.textPrimary,
            }}
          >
            {title}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary }}>
              {row.word_count} {isVi ? 'từ' : 'words'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Clock size={11} color={colors.textTertiary} />
              <Text style={{ fontSize: 11, color: colors.textTertiary }}>
                {new Date(row.created_at).toLocaleDateString(isVi ? 'vi-VN' : 'en-US')}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 12,
            backgroundColor: colors.surfaceSubtle,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowRight size={16} color={colors.textSecondary} />
        </View>
      </View>

      <TeacherReviewBadge review={row.teacher_review} isVietnamese={isVi} />
      {row.content ? (
        <View
          style={{
            paddingHorizontal: 11,
            paddingVertical: 8,
            borderRadius: 12,
            backgroundColor: colors.surfaceSubtle,
          }}
        >
          <Text
            numberOfLines={2}
            style={{
              fontSize: 12,
              lineHeight: 18,
              color: colors.textSecondary,
            }}
          >
            {row.content}
          </Text>
        </View>
      ) : null}
    </AnimatedPressable>
  )
}

export function WritingListSkeleton() {
  const { colors } = useTheme()
  return (
    <View style={{ gap: 12 }}>
      {[0, 1, 2].map((item) => (
        <View
          key={item}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 16,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <AnimatedSkeleton width={110} height={24} borderRadius={999} />
            <AnimatedSkeleton width={84} height={22} borderRadius={8} />
          </View>
          <AnimatedSkeleton width="86%" height={18} borderRadius={8} />
          <AnimatedSkeleton width="100%" height={46} borderRadius={12} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AnimatedSkeleton width={140} height={18} borderRadius={8} />
            <AnimatedSkeleton width={92} height={34} borderRadius={999} />
          </View>
        </View>
      ))}
    </View>
  )
}
