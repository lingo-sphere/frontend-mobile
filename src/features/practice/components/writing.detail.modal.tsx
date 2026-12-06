// Modal xem chi tiết đề bài luyện viết với khung ảnh chống cắt chủ thể, xem phóng to toàn màn hình và chọn chế độ thời gian trực quan
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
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
import { writingTimeOptions } from '@/features/practice/lib/writing.time.mode'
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
  label: string
  labelEn: string
  badge?: string
  badgeEn?: string
  description: string
  descriptionEn: string
  icon: typeof Zap
  accent: string
  softLight: string
  softDark: string
}> = [
  {
    mode: 'fast',
    label: 'Luyện tốc độ',
    labelEn: 'Speed Practice',
    description: 'Rèn phản xạ viết nhanh dưới áp lực thời gian',
    descriptionEn: 'Build fast writing reflexes under time pressure',
    icon: Zap,
    accent: '#D97706',
    softLight: '#FFFBEB',
    softDark: 'rgba(245, 158, 11, 0.16)',
  },
  {
    mode: 'normal',
    label: 'Chuẩn thi TOEIC',
    labelEn: 'TOEIC Standard',
    badge: 'Khuyên dùng',
    badgeEn: 'Recommended',
    description: 'Nhịp thời gian tiêu chuẩn giống phòng thi thật',
    descriptionEn: 'Standard pacing matching the real exam',
    icon: Target,
    accent: '#2B35CE',
    softLight: '#EEF2FF',
    softDark: 'rgba(99, 102, 241, 0.2)',
  },
  {
    mode: 'slow',
    label: 'Chuyên sâu',
    labelEn: 'Deep Practice',
    description: 'Thoải mái trau chuốt ngữ pháp và từ vựng học thuật',
    descriptionEn: 'Take your time to refine grammar and academic vocabulary',
    icon: Feather,
    accent: '#059669',
    softLight: '#ECFDF5',
    softDark: 'rgba(16, 185, 129, 0.16)',
  },
]

export function WritingDetailModal({
  visible,
  exercise,
  onClose,
  onStart,
}: WritingDetailModalProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const [selectedMode, setSelectedMode] = useState<TimeMode>('normal')
  const [imageRatio, setImageRatio] = useState<number | null>(null)
  const [zoomVisible, setZoomVisible] = useState(false)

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
  const directions = isVi
    ? exercise.directions_vi || exercise.directions || []
    : exercise.directions || exercise.directions_vi || []
  const guidingQuestions = isVi
    ? exercise.guiding_questions_vi || exercise.guiding_questions || []
    : exercise.guiding_questions || exercise.guiding_questions_vi || []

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
            backgroundColor: '#2B35CE',
            paddingTop: headerTopPadding,
            paddingBottom: 16,
            paddingHorizontal: 16,
            borderBottomLeftRadius: 26,
            borderBottomRightRadius: 26,
            shadowColor: '#1E2594',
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

              <View
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#E0E7FF' }}>
                  {difficultyLabel} · {cefr}
                </Text>
              </View>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Đóng chi tiết đề bài' : 'Close task details'}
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
            {isVi ? exercise.title_vi || exercise.title : exercise.title || exercise.title_vi}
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
                {isVi ? 'Cấp độ' : 'Level'}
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
                {isVi ? 'Độ dài' : 'Length'}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {exercise.min_words ?? 0}–{exercise.max_words || '∞'} {isVi ? 'từ' : 'words'}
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
              <Clock size={15} color="#D97706" />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                {isVi ? 'Chuẩn thi' : 'Exam time'}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {Math.max(1, Math.round(timeConfigs.normal / 60))} {isVi ? 'phút' : 'min'}
              </Text>
            </View>
          </View>

          {image.isFetching && !imageUrl ? (
            <AnimatedSkeleton height={240} borderRadius={22} />
          ) : null}

          {image.isError ? (
            <WritingError
              message={isVi ? 'Không tải được ảnh đề bài.' : 'Could not load prompt image.'}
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
                    {isVi ? 'HÌNH ẢNH ĐỀ BÀI' : 'PROMPT IMAGE'}
                  </Text>
                </View>

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={isVi ? 'Phóng to hình ảnh đề bài' : 'Zoom prompt image'}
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
                    {isVi ? 'Phóng to' : 'Zoom'}
                  </Text>
                </AnimatedPressable>
              </View>

              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={
                  isVi ? 'Chạm để xem ảnh toàn màn hình' : 'Tap to view fullscreen image'
                }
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
                  accessibilityLabel={
                    isVi ? 'Hình ảnh đề bài luyện viết' : 'Writing prompt image'
                  }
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
                  {isVi ? 'EMAIL CẦN PHẢN HỒI' : 'INCOMING EMAIL'}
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
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {isVi ? 'Từ:' : 'From:'}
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
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {isVi ? 'Đến:' : 'To:'}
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
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      {isVi ? 'Chủ đề:' : 'Subject:'}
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
              <PenTool size={15} color="#EA580C" />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  color: colors.textPrimary,
                }}
              >
                {isVi ? 'YÊU CẦU BÀI VIẾT' : 'WRITING PROMPT'}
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
              {isVi
                ? exercise.prompt_vi || exercise.prompt_en || exercise.title
                : exercise.prompt_en || exercise.prompt_vi || exercise.title}
            </Text>

            {!!exercise.prompt_en && exercise.prompt_vi ? (
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 18,
                  fontStyle: 'italic',
                  color: colors.textSecondary,
                }}
              >
                {isVi ? exercise.prompt_en : exercise.prompt_vi}
              </Text>
            ) : null}

            {exercise.background_context_vi || exercise.background_context ? (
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
                  {isVi ? 'Bối cảnh' : 'Background'}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 18,
                    color: colors.textSecondary,
                  }}
                >
                  {isVi
                    ? exercise.background_context_vi || exercise.background_context
                    : exercise.background_context || exercise.background_context_vi}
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
                <Sparkles size={15} color="#EA580C" />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  {isVi
                    ? `TỪ KHÓA BẮT BUỘC (${exercise.keywords.length})`
                    : `REQUIRED KEYWORDS (${exercise.keywords.length})`}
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
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.16)'
                        : '#FFF7ED',
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.32)'
                        : '#FED7AA',
                    }}
                  >
                    <CheckCircle2 size={13} color="#EA580C" />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: isDark ? '#FDBA74' : '#9A3412',
                      }}
                    >
                      {kw}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={{ fontSize: 11, color: colors.textTertiary }}>
                {isVi
                  ? 'Hãy lồng ghép chính xác các từ khóa trên vào bài viết của bạn.'
                  : 'Include the exact keywords above in your response.'}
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
                  {isVi ? 'HƯỚNG DẪN TRẢ LỜI' : 'INSTRUCTIONS'}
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
                        color: '#EA580C',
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

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 15,
              gap: 12,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: isDark ? 0.22 : 0.05,
              shadowRadius: 12,
              elevation: 2,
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
                <Clock size={15} color={colors.primary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  {isVi ? 'CHỌN CHẾ ĐỘ THỜI GIAN' : 'CHOOSE TIME MODE'}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: colors.primary,
                }}
              >
                {selectedMinutes} {isVi ? 'phút' : 'min'}
              </Text>
            </View>

            <View style={{ gap: 9 }}>
              {TIME_MODES.map((item) => {
                const isSelected = selectedMode === item.mode
                const Icon = item.icon
                const minutes = Math.max(1, Math.round(timeConfigs[item.mode] / 60))
                const itemLabel = isVi ? item.label : item.labelEn
                const itemBadge = isVi ? item.badge : item.badgeEn
                const itemDescription = isVi ? item.description : item.descriptionEn

                return (
                  <AnimatedPressable
                    key={item.mode}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={
                      isVi ? `${itemLabel} ${minutes} phút` : `${itemLabel} ${minutes} min`
                    }
                    onPress={() => setSelectedMode(item.mode)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingHorizontal: 13,
                      paddingVertical: 12,
                      borderRadius: 18,
                      backgroundColor: isSelected
                        ? isDark
                          ? item.softDark
                          : item.softLight
                        : colors.surfaceSubtle,
                      borderWidth: 1.5,
                      borderColor: isSelected ? item.accent : colors.border,
                      shadowColor: isSelected ? item.accent : 'transparent',
                      shadowOffset: { width: 0, height: 3 },
                      shadowOpacity: isSelected ? 0.16 : 0,
                      shadowRadius: 8,
                      elevation: isSelected ? 2 : 0,
                    }}
                  >
                    <View
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 13,
                        backgroundColor: isSelected
                          ? item.accent
                          : colors.surface,
                        borderWidth: isSelected ? 0 : 1,
                        borderColor: colors.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon
                        size={18}
                        color={isSelected ? '#FFFFFF' : item.accent}
                      />
                    </View>

                    <View style={{ flex: 1, gap: 2 }}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          flexWrap: 'wrap',
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 14,
                            fontWeight: '800',
                            color: isSelected ? item.accent : colors.textPrimary,
                          }}
                        >
                          {itemLabel}
                        </Text>
                        {itemBadge ? (
                          <View
                            style={{
                              paddingHorizontal: 7,
                              paddingVertical: 2,
                              borderRadius: 999,
                              backgroundColor: isSelected
                                ? item.accent
                                : isDark
                                  ? 'rgba(99, 102, 241, 0.22)'
                                  : '#E0E7FF',
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 9.5,
                                fontWeight: '800',
                                color: isSelected ? '#FFFFFF' : item.accent,
                              }}
                            >
                              {itemBadge}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      <Text
                        numberOfLines={2}
                        style={{
                          fontSize: 11.5,
                          lineHeight: 16,
                          color: colors.textSecondary,
                        }}
                      >
                        {itemDescription}
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      <View
                        style={{
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 10,
                          backgroundColor: isSelected
                            ? colors.surface
                            : colors.background,
                          borderWidth: 1,
                          borderColor: isSelected ? item.accent : colors.border,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            color: isSelected ? item.accent : colors.textPrimary,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {minutes} {isVi ? 'phút' : 'min'}
                        </Text>
                      </View>

                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          borderWidth: 1.5,
                          borderColor: isSelected ? item.accent : colors.border,
                          backgroundColor: isSelected ? item.accent : 'transparent',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {isSelected ? (
                          <Check size={12} color="#FFFFFF" strokeWidth={3} />
                        ) : null}
                      </View>
                    </View>
                  </AnimatedPressable>
                )
              })}
            </View>
          </View>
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
            accessibilityLabel={
              isVi
                ? `Bắt đầu viết ${selectedMinutes} phút`
                : `Start writing (${selectedMinutes} min)`
            }
            onPress={() => onStart(exercise, selectedSeconds)}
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
              {isVi
                ? `Bắt đầu viết (${selectedMinutes} phút)`
                : `Start Writing (${selectedMinutes} min)`}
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
                accessibilityLabel={isVi ? 'Đóng ảnh phóng to' : 'Close zoomed image'}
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
              accessibilityLabel={
                isVi ? 'Ảnh đề bài phóng to toàn màn hình' : 'Fullscreen prompt image'
              }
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
