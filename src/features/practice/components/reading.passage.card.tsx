// Bộ thẻ hiển thị bài đọc, phiên đang làm, lịch sử và khung tải cho màn hình Luyện đọc Reading
import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BookMarked,
  BookOpenText,
  Briefcase,
  CheckCircle2,
  Clock,
  FilePenLine,
  FileText,
  GitCompareArrows,
  Layers,
  Play,
} from 'lucide-react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type {
  ReadingAttemptResult,
  ReadingPassage,
  ReadingType,
} from '@/features/practice/types/reading.practice'
import { practiceDifficultyLabel } from '@/features/practice/lib/practice.difficulty'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

export interface ReadingFormatMeta {
  key: ReadingType
  label: string
  shortLabel: string
  shortLabelEn: string
  subtitle: string
  subtitleEn: string
  accent: string
  softLight: string
  softDark: string
  icon: LucideIcon
}

export const READING_FORMATS: readonly ReadingFormatMeta[] = [
  {
    key: 'PART_6',
    label: 'TOEIC Part 6',
    shortLabel: 'Part 6',
    shortLabelEn: 'Part 6',
    subtitle: 'Điền khuyết đoạn văn',
    subtitleEn: 'Text completion',
    accent: '#2B35CE',
    softLight: '#EEF2FF',
    softDark: 'rgba(99, 102, 241, 0.2)',
    icon: FilePenLine,
  },
  {
    key: 'PART_7',
    label: 'TOEIC Part 7',
    shortLabel: 'Part 7',
    shortLabelEn: 'Part 7',
    subtitle: 'Đọc hiểu đơn & đa đoạn',
    subtitleEn: 'Single & multiple passages',
    accent: '#7C3AED',
    softLight: '#F5F3FF',
    softDark: 'rgba(139, 92, 246, 0.2)',
    icon: BookOpenText,
  },
  {
    key: 'REAL_WORLD_TASK',
    label: 'Real-World Task',
    shortLabel: 'Thực tế',
    shortLabelEn: 'Real-World',
    subtitle: 'Tình huống công sở',
    subtitleEn: 'Workplace scenarios',
    accent: '#0D9488',
    softLight: '#F0FDFA',
    softDark: 'rgba(20, 184, 166, 0.2)',
    icon: Briefcase,
  },
  {
    key: 'INFO_MATCHING',
    label: 'Info Matching',
    shortLabel: 'Ghép nối',
    shortLabelEn: 'Matching',
    subtitle: 'Ghép nối thông tin',
    subtitleEn: 'Information matching',
    accent: '#D97706',
    softLight: '#FFFBEB',
    softDark: 'rgba(245, 158, 11, 0.2)',
    icon: GitCompareArrows,
  },
] as const

export function getReadingFormatMeta(readingType?: string): ReadingFormatMeta {
  return (
    READING_FORMATS.find((item) => item.key === readingType) ?? READING_FORMATS[1]
  )
}

function getCefrPalette(cefr: string, isDark: boolean) {
  switch (cefr) {
    case 'A1':
    case 'A2':
      return {
        bg: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
        border: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
        text: isDark ? '#34D399' : '#047857',
      }
    case 'C1':
    case 'C2':
      return {
        bg: isDark ? 'rgba(245, 158, 11, 0.18)' : '#FFFBEB',
        border: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
        text: isDark ? '#FBBF24' : '#B45309',
      }
    default:
      return {
        bg: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
        border: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
        text: isDark ? '#A5B4FC' : '#2B35CE',
      }
  }
}

interface ReadingPassageCardProps {
  passage: ReadingPassage
  onStartPractice: (passage: ReadingPassage) => void
}

export function ReadingPassageCard({
  passage,
  onStartPractice,
}: ReadingPassageCardProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const format = getReadingFormatMeta(passage.reading_type)
  const FormatIcon = format.icon
  const questionCount = passage.question_count ?? passage.questions?.length ?? 0
  const wordCount = passage.word_count || 0
  const estimatedMins = passage.estimated_reading_time_minutes || 5
  const cefr = passage.cefr_level || 'B1'
  const cefrTone = getCefrPalette(cefr, isDark)
  const excerpt =
    passage.content_summary?.trim() ||
    passage.content.replace(/\s+/g, ' ').trim()
  const displayTitle = isVi
    ? passage.title_vi || passage.title
    : passage.title || passage.title_vi

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={
        isVi ? `Luyện đọc ${displayTitle}` : `Practice reading ${displayTitle}`
      }
      onPress={() => onStartPractice(passage)}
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
      <View
        style={{
          width: 4.5,
          backgroundColor: format.accent,
        }}
      />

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
                  fontSize: 11,
                  fontWeight: '800',
                  color: cefrTone.text,
                }}
              >
                {cefr}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 8,
                backgroundColor: isDark ? format.softDark : format.softLight,
              }}
            >
              <FormatIcon size={11} color={format.accent} />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: format.accent,
                }}
              >
                {isVi ? format.shortLabel : format.shortLabelEn}
              </Text>
            </View>

            {passage.difficulty_level ? (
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
                    fontSize: 11,
                    fontWeight: '600',
                    color: colors.textSecondary,
                  }}
                >
                  {practiceDifficultyLabel(passage.difficulty_level, isVi)}
                </Text>
              </View>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: colors.surfaceSubtle,
            }}
          >
            <Clock size={11} color={colors.textSecondary} />
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: colors.textSecondary,
              }}
            >
              {isVi ? `~${estimatedMins} phút` : `~${estimatedMins} min`}
            </Text>
          </View>
        </View>

        <View style={{ gap: 3 }}>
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
            {displayTitle}
          </Text>
          {isVi && passage.title_vi ? (
            <Text
              numberOfLines={1}
              style={{
                fontSize: 12,
                fontWeight: '500',
                color: colors.textTertiary,
              }}
            >
              {passage.title}
            </Text>
          ) : null}
        </View>

        {excerpt ? (
          <View
            style={{
              paddingHorizontal: 11,
              paddingVertical: 9,
              borderRadius: 12,
              backgroundColor: colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.16)',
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
              {excerpt}
            </Text>
          </View>
        ) : null}

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 4,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <FileText size={13} color={colors.textTertiary} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}
              >
                {isVi ? `${wordCount} từ` : `${wordCount} words`}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Layers size={13} color={format.accent} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.textPrimary,
                }}
              >
                {isVi ? `${questionCount} câu` : `${questionCount} Qs`}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 999,
              backgroundColor: format.accent,
              shadowColor: format.accent,
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.25,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
              {isVi ? 'Luyện đọc' : 'Practice'}
            </Text>
            <ArrowRight size={13} color="#FFFFFF" />
          </View>
        </View>
      </View>
    </AnimatedPressable>
  )
}

export function ReadingPendingCard({
  title,
  readingType,
  onResume,
}: {
  title: string
  readingType: string
  onResume: () => void
}) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const format = getReadingFormatMeta(readingType)

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={isVi ? `Tiếp tục ${title}` : `Resume ${title}`}
      onPress={onResume}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        padding: 13,
        borderRadius: 18,
        backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(245, 158, 11, 0.32)' : '#FDE68A',
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 13,
          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.22)' : '#FEF3C7',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <BookMarked size={19} color="#D97706" />
      </View>

      <View style={{ flex: 1, gap: 2 }}>
        <Text
          style={{
            fontSize: 11,
            fontWeight: '700',
            color: isDark ? '#FBBF24' : '#B45309',
          }}
        >
          {isVi ? 'Đang làm dở' : 'In progress'} · {isVi ? format.shortLabel : format.shortLabelEn}
        </Text>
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
          paddingVertical: 7,
          borderRadius: 999,
          backgroundColor: '#D97706',
        }}
      >
        <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
        <Text style={{ fontSize: 12, fontWeight: '800', color: '#FFFFFF' }}>
          {isVi ? 'Tiếp tục' : 'Resume'}
        </Text>
      </View>
    </AnimatedPressable>
  )
}

export function ReadingHistoryCard({
  row,
  onOpen,
}: {
  row: ReadingAttemptResult & { passage_title?: string }
  onOpen: () => void
}) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const score = Math.max(0, Math.min(100, Math.round(row.score_percent || 0)))
  const tone =
    score >= 80
      ? { color: '#10B981', bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5' }
      : score >= 50
        ? { color: '#F59E0B', bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB' }
        : { color: '#F43F5E', bg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2' }

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={
        isVi
          ? `Xem kết quả ${row.passage_title || 'bài Reading'}`
          : `View result for ${row.passage_title || 'Reading passage'}`
      }
      onPress={onOpen}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 13,
        padding: 15,
        borderRadius: 20,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDark ? 0.2 : 0.05,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 16,
          backgroundColor: tone.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 15, fontWeight: '800', color: tone.color }}>
          {score}%
        </Text>
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <Text
          numberOfLines={2}
          style={{
            fontSize: 14,
            fontWeight: '800',
            lineHeight: 20,
            color: colors.textPrimary,
          }}
        >
          {row.passage_title || (isVi ? 'Bài Reading đã lưu' : 'Saved Reading Passage')}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <CheckCircle2 size={12} color={tone.color} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
              {row.correct_count}/{row.total_questions} {isVi ? 'đúng' : 'correct'}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: colors.textTertiary }}>
            {new Date(row.completed_at).toLocaleDateString(isVi ? 'vi-VN' : 'en-US')}
          </Text>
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
    </AnimatedPressable>
  )
}

export function ReadingListSkeleton() {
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
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <AnimatedSkeleton width={38} height={22} borderRadius={8} />
              <AnimatedSkeleton width={76} height={22} borderRadius={8} />
            </View>
            <AnimatedSkeleton width={64} height={22} borderRadius={999} />
          </View>
          <AnimatedSkeleton width="88%" height={18} borderRadius={8} />
          <AnimatedSkeleton width="100%" height={46} borderRadius={12} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <AnimatedSkeleton width={120} height={18} borderRadius={8} />
            <AnimatedSkeleton width={96} height={34} borderRadius={999} />
          </View>
        </View>
      ))}
    </View>
  )
}
