// Modal xem chi tiết đề bài luyện viết với khung ảnh chống cắt chủ thể, xem phóng to toàn màn hình và chọn chế độ thời gian trực quan
import { useEffect, useState } from 'react'
import {
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Image as ExpoImage } from 'expo-image'
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Feather,
  HelpCircle,
  Image as ImageIcon,
  Mail,
  Maximize2,
  PenTool,
  Play,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import {
  getSavedWritingTimeMode,
  saveWritingTimeMode,
  writingTimeOptions,
} from '@/features/practice/lib/writing.time.mode'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { WritingError } from '@/features/practice/components/writing.ui'
import { getWritingFormatMeta } from '@/features/practice/components/writing.exercise.card'
import type {
  TimeMode,
  WritingExercise,
} from '@/features/practice/types/writing.practice'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

interface WritingDetailModalProps {
  visible: boolean
  exercise: WritingExercise | null
  onClose: () => void
  onStart: (exercise: WritingExercise, timeLimitSeconds: number) => void
}

const TIME_MODES: ReadonlyArray<{
  mode: TimeMode
  labelVi: string
  labelEn: string
  badgeVi?: string
  badgeEn?: string
  descriptionVi: string
  descriptionEn: string
  icon: typeof Zap
  tone: 'warning' | 'primary' | 'success'
}> = [
  {
    mode: 'fast',
    labelVi: 'Luyện tốc độ',
    labelEn: 'Speed practice',
    descriptionVi: 'Rèn phản xạ viết nhanh dưới áp lực thời gian',
    descriptionEn: 'Build fast writing reflexes under time pressure',
    icon: Zap,
    tone: 'warning',
  },
  {
    mode: 'normal',
    labelVi: 'Chuẩn thi TOEIC',
    labelEn: 'Standard pace',
    badgeVi: 'Khuyên dùng',
    badgeEn: 'Recommended',
    descriptionVi: 'Nhịp thời gian tiêu chuẩn giống phòng thi thật',
    descriptionEn: 'Standard exam pacing for realistic practice',
    icon: Target,
    tone: 'primary',
  },
  {
    mode: 'slow',
    labelVi: 'Chuyên sâu',
    labelEn: 'Deep focus',
    descriptionVi: 'Thoải mái trau chuốt ngữ pháp và từ vựng học thuật',
    descriptionEn: 'Extra time to refine grammar and vocabulary',
    icon: Feather,
    tone: 'success',
  },
]

export function WritingDetailModal({
  visible,
  exercise,
  onClose,
  onStart,
}: WritingDetailModalProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const tr = (viText: string, enText: string) => (isVi ? viText : enText)
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const [selectedMode, setSelectedMode] = useState<TimeMode>('normal')
  const [imageRatio, setImageRatio] = useState<number | null>(null)
  const [zoomVisible, setZoomVisible] = useState(false)

  useEffect(() => {
    if (!visible) return
    let alive = true
    void getSavedWritingTimeMode().then((saved) => {
      if (alive && saved) setSelectedMode(saved)
    })
    return () => {
      alive = false
    }
  }, [visible])

  const image = useWritingImage(
    exercise?.prompt_image_id || exercise?.media_id,
    visible,
  )

  if (!exercise) return null

  const formatMeta = getWritingFormatMeta(exercise.exercise_type, isVi)
  const FormatIcon = formatMeta.icon
  const difficultyLabel = practiceDifficultyLabel(
    resolvePracticeDifficulty(
      exercise.difficulty_level,
      exercise.writing_level,
      exercise.cefr_level,
    ),
    isVi,
  )
  const cefr = exercise.cefr_level || 'B1'
  const timeConfigs = writingTimeOptions(
    exercise.exercise_type,
    exercise.estimated_minutes,
  )
  const selectedSeconds = timeConfigs[selectedMode] || timeConfigs.normal
  const selectedMinutes = Math.max(1, Math.round(selectedSeconds / 60))

  const imageUrl = image.data
  const incomingEmail = exercise.incoming_email
  const title = isVi
    ? exercise.title_vi || exercise.title
    : exercise.title || exercise.title_vi || ''
  const primaryPrompt = isVi
    ? exercise.prompt_vi || exercise.prompt_en || exercise.title
    : exercise.prompt_en || exercise.prompt || exercise.prompt_vi || exercise.title
  const backgroundContext = isVi
    ? exercise.background_context_vi || exercise.background_context
    : exercise.background_context || exercise.background_context_vi
  const directions = isVi
    ? exercise.directions_vi?.length
      ? exercise.directions_vi
      : exercise.directions || []
    : exercise.directions?.length
      ? exercise.directions
      : exercise.directions_vi || []
  const guidingQuestions = isVi
    ? exercise.guiding_questions_vi?.length
      ? exercise.guiding_questions_vi
      : exercise.guiding_questions || []
    : exercise.guiding_questions?.length
      ? exercise.guiding_questions
      : exercise.guiding_questions_vi || []

  const headerTopPadding = Math.max(
    insets.top + 8,
    Platform.OS === 'ios' ? 54 : 18,
  )
  const footerBottomPadding = Math.max(insets.bottom, 14)

  const isPortraitImage = imageRatio !== null && imageRatio < 0.95
  const frameHeight = isPortraitImage ? 286 : 224

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            backgroundColor: colors.primary,
            paddingTop: headerTopPadding,
            paddingBottom: 16,
            paddingHorizontal: 16,
            borderBottomLeftRadius: 26,
            borderBottomRightRadius: 26,
            shadowColor: colors.primaryActive,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.22,
            shadowRadius: 14,
            elevation: 6,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.18)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                }}
              >
                <FormatIcon size={12} color="#FFFFFF" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>
                  {formatMeta.label}
                </Text>
              </View>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Đóng chi tiết đề bài', 'Close task details')}
              onPress={onClose}
              style={{
                width: 38,
                height: 38,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.24)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={19} color="#FFFFFF" />
            </AnimatedPressable>
          </View>

          <Text
            numberOfLines={2}
            style={{
              fontSize: 18,
              fontWeight: '800',
              lineHeight: 24,
              color: '#FFFFFF',
              letterSpacing: -0.2,
            }}
          >
            {title}
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 28,
            gap: 14,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              paddingVertical: 13,
              paddingHorizontal: 10,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: isDark ? 0.2 : 0.05,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Award size={15} color={formatMeta.accent} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                {tr('Cấp độ', 'Level')}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: formatMeta.accent,
                }}
              >
                {difficultyLabel} · {cefr}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 32,
                backgroundColor: colors.border,
              }}
            />

            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Target size={15} color={colors.primary} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                {tr('Độ dài', 'Length')}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {exercise.min_words ?? 0}–{exercise.max_words || '∞'}{' '}
                {tr('từ', 'words')}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 32,
                backgroundColor: colors.border,
              }}
            />

            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Clock size={15} color={colors.textSecondary} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                {tr('Chuẩn thi', 'Time')}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {Math.max(1, Math.round(timeConfigs.normal / 60))}{' '}
                {tr('phút', 'min')}
              </Text>
            </View>
          </View>

          {image.isFetching && !imageUrl ? (
            <AnimatedSkeleton height={240} borderRadius={22} />
          ) : null}

          {image.isError ? (
            <WritingError
              message={tr('Không tải được ảnh đề bài.', 'Unable to load task image.')}
              retryLabel={tr('Thử lại', 'Retry')}
              onRetry={() => void image.refetch()}
            />
          ) : null}

          {imageUrl ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                gap: 10,
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: isDark ? 0.24 : 0.07,
                shadowRadius: 14,
                elevation: 3,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ImageIcon size={15} color="#059669" />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      letterSpacing: 0.4,
                      color: colors.textPrimary,
                    }}
                  >
                    {tr('HÌNH ẢNH ĐỀ BÀI', 'TASK IMAGE')}
                  </Text>
                </View>

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={tr('Phóng to hình ảnh đề bài', 'Zoom task image')}
                  onPress={() => setZoomVisible(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: isDark
                      ? 'rgba(16, 185, 129, 0.16)'
                      : '#ECFDF5',
                    borderWidth: 1,
                    borderColor: isDark
                      ? 'rgba(16, 185, 129, 0.32)'
                      : '#A7F3D0',
                  }}
                >
                  <Maximize2 size={11} color="#059669" />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color: '#059669',
                    }}
                  >
                    {tr('Phóng to', 'Zoom')}
                  </Text>
                </AnimatedPressable>
              </View>

              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={tr('Chạm để xem ảnh toàn màn hình', 'Tap to view fullscreen image')}
                scaleTo={0.985}
                onPress={() => setZoomVisible(true)}
                style={{
                  width: '100%',
                  height: frameHeight,
                  borderRadius: 18,
                  overflow: 'hidden',
                  backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
                  borderWidth: 1,
                  borderColor: colors.border,
                  position: 'relative',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <ExpoImage
                  source={{ uri: imageUrl }}
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    opacity: isDark ? 0.45 : 0.65,
                  }}
                  contentFit="cover"
                  blurRadius={26}
                />
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    bottom: 0,
                    left: 0,
                    backgroundColor: isDark
                      ? 'rgba(15, 23, 42, 0.35)'
                      : 'rgba(255, 255, 255, 0.18)',
                  }}
                />
                <ExpoImage
                  accessibilityLabel={tr('Hình ảnh đề bài luyện viết', 'Writing prompt image')}
                  source={{ uri: imageUrl }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="contain"
                  transition={200}
                  onLoad={(event) => {
                    const { width, height } = event.source
                    if (width > 0 && height > 0) {
                      setImageRatio(width / height)
                    }
                  }}
                />
              </AnimatedPressable>
            </View>
          ) : null}

          {incomingEmail ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Mail size={15} color="#2563EB" />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      letterSpacing: 0.4,
                      color: colors.textPrimary,
                    }}
                  >
                    {tr('EMAIL CẦN PHẢN HỒI', 'INCOMING EMAIL')}
                  </Text>
              </View>

              <View
                style={{
                  borderRadius: 15,
                  padding: 13,
                  backgroundColor: isDark
                    ? 'rgba(59, 130, 246, 0.12)'
                    : '#EFF6FF',
                  borderWidth: 1,
                  borderColor: isDark
                    ? 'rgba(59, 130, 246, 0.28)'
                    : '#BFDBFE',
                  gap: 6,
                }}
              >
                {incomingEmail.from ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 56,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {tr('Từ:', 'From:')}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '600',
                        color: colors.textPrimary,
                      }}
                    >
                      {incomingEmail.from}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.to ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 56,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {tr('Đến:', 'To:')}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '600',
                        color: colors.textPrimary,
                      }}
                    >
                      {incomingEmail.to}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.subject ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 56,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {tr('Chủ đề:', 'Subject:')}
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '800',
                        color: isDark ? '#DBEAFE' : '#1E3A8A',
                      }}
                    >
                      {incomingEmail.subject}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.body ? (
                  <View
                    style={{
                      marginTop: 6,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: isDark
                        ? 'rgba(59, 130, 246, 0.25)'
                        : '#BFDBFE',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {incomingEmail.body}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 15,
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <PenTool size={15} color={colors.primary} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  color: colors.textPrimary,
                }}
              >
                {tr('YÊU CẦU BÀI VIẾT', 'TASK PROMPT')}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                lineHeight: 21,
                color: colors.textPrimary,
              }}
            >
              {primaryPrompt}
            </Text>

            {isVi && Boolean(exercise.prompt_en) && Boolean(exercise.prompt_vi) ? (
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 18,
                  fontStyle: 'italic',
                  color: colors.textSecondary,
                }}
              >
                {exercise.prompt_en}
              </Text>
            ) : null}

            {backgroundContext ? (
              <View
                style={{
                  marginTop: 4,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: colors.textPrimary,
                  }}
                >
                  {tr('Bối cảnh', 'Background')}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 18,
                    color: colors.textSecondary,
                  }}
                >
                  {backgroundContext}
                </Text>
              </View>
            ) : null}
          </View>

          {!!exercise.keywords && exercise.keywords.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={15} color={colors.primary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  {tr('TỪ KHÓA BẮT BUỘC', 'REQUIRED KEYWORDS')} ({exercise.keywords.length})
                </Text>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {exercise.keywords.map((kw, idx) => (
                  <View
                    key={`${kw}-${idx}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                      borderRadius: 12,
                      backgroundColor: colors.primarySoft,
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(99, 102, 241, 0.32)'
                        : 'rgba(43, 53, 206, 0.2)',
                    }}
                  >
                    <CheckCircle2 size={13} color={isDark ? '#A5B4FC' : colors.primary} />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: isDark ? '#A5B4FC' : colors.primary,
                      }}
                    >
                      {kw}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={{ fontSize: 11, color: colors.textTertiary }}>
                {tr(
                  'Hãy lồng ghép chính xác các từ khóa trên vào bài viết của bạn.',
                  'Include all required keywords accurately in your writing.',
                )}
              </Text>
            </View>
          ) : null}

          {directions.length > 0 || guidingQuestions.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <HelpCircle size={15} color={colors.primary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  {tr('HƯỚNG DẪN TRẢ LỜI', 'GUIDELINES')}
                </Text>
              </View>

              <View style={{ gap: 8 }}>
                {directions.map((dir, idx) => (
                  <View
                    key={`d-${idx}`}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.primary,
                        marginTop: 7,
                      }}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {dir}
                    </Text>
                  </View>
                ))}

                {guidingQuestions.map((question, idx) => (
                  <View
                    key={`q-${idx}`}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: colors.primary,
                      }}
                    >
                      ?
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {question}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

        </ScrollView>

        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: footerBottomPadding,
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: isDark ? 0.28 : 0.08,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={isVi ? 'Bắt đầu viết' : 'Start writing'}
            onPress={() => {
              onStart(exercise, 0)
            }}
            style={{
              minHeight: 52,
              borderRadius: 16,
              backgroundColor: colors.primary,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.28,
              shadowRadius: 10,
              elevation: 4,
            }}
          >
            <Play size={17} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
              {isVi ? 'Bắt đầu viết' : 'Start writing'}
            </Text>
          </AnimatedPressable>
        </View>
      </View>

      {imageUrl ? (
        <Modal
          visible={zoomVisible}
          animationType="fade"
          transparent
          statusBarTranslucent
          onRequestClose={() => setZoomVisible(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 6, 23, 0.94)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingTop: headerTopPadding,
              paddingBottom: footerBottomPadding + 16,
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: headerTopPadding,
                right: 16,
                zIndex: 10,
              }}
            >
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={tr('Đóng ảnh phóng to', 'Close zoomed image')}
                onPress={() => setZoomVisible(false)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} color="#FFFFFF" />
              </AnimatedPressable>
            </View>

            <ExpoImage
              accessibilityLabel={tr(
                'Ảnh đề bài phóng to toàn màn hình',
                'Fullscreen zoomed prompt image',
              )}
              source={{ uri: imageUrl }}
              style={{ width: '100%', height: '82%' }}
              contentFit="contain"
              transition={160}
            />
          </View>
        </Modal>
      ) : null}
    </Modal>
  )
}
