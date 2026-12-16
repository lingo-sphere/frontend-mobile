// Thẻ câu hỏi phòng thi thống nhất có hiệu ứng trượt mượt, khung ảnh ambient blur phóng to và lựa chọn đáp án đồng bộ
import { useState } from 'react'
import { Modal, Platform, Text, TextInput, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { DEFAULT_MIN_WRITING_WORDS, countWords } from '@/features/toeic/lib/exam.draft'
import { ExamSpeakingRecorder } from '@/components/exam/exam.speaking.recorder'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated'
import { Image as ExpoImage } from 'expo-image'
import { Bookmark, Check, Headphones, Maximize2, PenTool, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { RichTextContent } from '@/components/ui/rich.text.content'
import { hasHtmlMarkup } from '@/lib/html.utils'
import type { ListeningMaskMode } from '@/lib/listening.mask'
import { resolveMediaUrl } from '@/lib/media.utils'
import {
  MOTION_DURATION,
  MOTION_EASING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface ExamQuestionOption {
  key: string
  text: string
}

interface ExamQuestionCardProps {
  questionKey: string
  badgeLabel: string
  counterLabel: string
  questionText?: string
  imageUrl?: string
  options: ExamQuestionOption[]
  selectedOption?: string
  isFlagged?: boolean
  flagLabel?: string
  questionType?: 'MULTIPLE_CHOICE' | 'SPEAKING' | 'WRITING'
  prepTimeSeconds?: number
  responseTimeSeconds?: number
  minWords?: number
  listeningMaskMode?: ListeningMaskMode
  locked?: boolean
  keyboardVisible?: boolean
  navDirection: 'next' | 'prev'
  onSelectOption: (optionKey: string) => void
  onToggleFlag?: () => void
  onWritingFocus?: () => void
  onWritingContentSizeChange?: () => void
}

export function ExamQuestionCard({
  questionKey,
  badgeLabel,
  counterLabel,
  questionText,
  imageUrl,
  options,
  selectedOption,
  isFlagged = false,
  flagLabel,
  questionType = 'MULTIPLE_CHOICE',
  prepTimeSeconds,
  responseTimeSeconds,
  minWords = DEFAULT_MIN_WRITING_WORDS,
  listeningMaskMode = null,
  locked = false,
  keyboardVisible = false,
  navDirection,
  onSelectOption,
  onToggleFlag,
  onWritingFocus,
  onWritingContentSizeChange,
}: ExamQuestionCardProps) {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const writingWords = countWords(selectedOption)
  const insets = useSafeAreaInsets()
  const reducedMotion = useMotionReduced()
  const [zoomVisible, setZoomVisible] = useState(false)
  const [imageRatioState, setImageRatioState] = useState<{ uri: string; ratio: number } | null>(null)
  const resolvedImageUrl = imageUrl ? resolveMediaUrl(imageUrl) || undefined : undefined
  const imageRatio =
    resolvedImageUrl && imageRatioState?.uri === resolvedImageUrl ? imageRatioState.ratio : null

  const entering = reducedMotion
    ? undefined
    : (navDirection === 'next' ? FadeInRight : FadeInLeft)
        .duration(MOTION_DURATION.fast)
        .easing(MOTION_EASING.enter)

  const isPortrait = imageRatio !== null && imageRatio < 0.95
  const imageHeight = isPortrait ? 248 : 204
  const modalTopInset = Math.max(insets.top + 8, Platform.OS === 'ios' ? 54 : 18)

  return (
    <>
      <Animated.View
        key={questionKey}
        entering={entering}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 16,
          gap: 14,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: isDark ? 0.24 : 0.06,
          shadowRadius: 14,
          elevation: 3,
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
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : '#EEF2FF',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
              maxWidth: '52%',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: colors.primary,
                letterSpacing: 0.2,
              }}
            >
              {badgeLabel}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {onToggleFlag ? (
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={flagLabel || t('examUi.pinQuestion')}
                onPress={onToggleFlag}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: isFlagged
                    ? isDark
                      ? 'rgba(245, 158, 11, 0.2)'
                      : '#FFFBEB'
                    : colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: isFlagged
                    ? isDark
                      ? 'rgba(245, 158, 11, 0.45)'
                      : '#FCD34D'
                    : colors.border,
                }}
              >
                <Bookmark
                  size={12}
                  color={isFlagged ? '#D97706' : colors.textTertiary}
                  fill={isFlagged ? '#D97706' : 'transparent'}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: isFlagged ? '#D97706' : colors.textSecondary,
                  }}
                >
                  {flagLabel || (isVi ? 'Ghim' : 'Flag')}
                </Text>
              </AnimatedPressable>
            ) : null}

            <View
              style={{
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '700',
                  color: colors.textSecondary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {counterLabel}
              </Text>
            </View>
          </View>
        </View>

        {resolvedImageUrl ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('examUi.zoomImage')}
            scaleTo={0.985}
            onPress={() => setZoomVisible(true)}
            style={{
              width: '100%',
              height: imageHeight,
              borderRadius: 18,
              overflow: 'hidden',
              backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
              borderWidth: 1,
              borderColor: colors.border,
              position: 'relative',
            }}
          >
            <ExpoImage
              source={{ uri: resolvedImageUrl }}
              style={{
                position: 'absolute',
                top: 0,
                right: 0,
                bottom: 0,
                left: 0,
                opacity: isDark ? 0.42 : 0.62,
              }}
              contentFit="cover"
              blurRadius={24}
            />
            <ExpoImage
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: '100%' }}
              contentFit="contain"
              transition={180}
              cachePolicy="memory-disk"
              onLoad={(event) => {
                const { width, height } = event.source
                if (width > 0 && height > 0) {
                  setImageRatioState({ uri: resolvedImageUrl, ratio: width / height })
                }
              }}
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
                backgroundColor: 'rgba(15, 23, 42, 0.68)',
              }}
            >
              <Maximize2 size={11} color="#FFFFFF" />
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>
                {t('examUi.zoom')}
              </Text>
            </View>
          </AnimatedPressable>
        ) : null}

        {listeningMaskMode === 'part2' ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 14,
              paddingVertical: 12,
              borderRadius: 16,
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.14)' : '#F5F7FF',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(129, 140, 248, 0.3)' : '#DBEAFE',
            }}
          >
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#E0E7FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Headphones size={17} color={colors.primary} />
            </View>
            <Text
              style={{
                flex: 1,
                fontSize: 13.5,
                fontWeight: '600',
                lineHeight: 20,
                color: colors.textPrimary,
              }}
            >
              {t('examUi.listenQuestion')}
            </Text>
          </View>
        ) : questionText ? (
          hasHtmlMarkup(questionText) ? (
            <RichTextContent html={questionText} baseFontSize={14.5} />
          ) : (
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: '700',
                lineHeight: 22,
                color: colors.textPrimary,
              }}
            >
              {questionText}
            </Text>
          )
        ) : null}

        {questionType === 'SPEAKING' ? (
          <ExamSpeakingRecorder
            selectedOption={selectedOption}
            prepTimeSeconds={prepTimeSeconds}
            responseTimeSeconds={responseTimeSeconds}
            locked={locked}
            onSelectAnswer={onSelectOption}
          />
        ) : questionType === 'WRITING' ? (
          <View style={{ gap: 10 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <PenTool size={14} color={colors.primary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
                  {t('toeicExam.writingLabel')}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {t('toeicExam.wordsOfMin', { count: writingWords, min: minWords })}
              </Text>
            </View>
            <TextInput
              multiline
              scrollEnabled={false}
              editable={!locked}
              textAlignVertical="top"
              value={selectedOption || ''}
              onChangeText={onSelectOption}
              onFocus={onWritingFocus}
              onContentSizeChange={onWritingContentSizeChange}
              placeholder={t('toeicExam.writingPlaceholder')}
              placeholderTextColor={colors.textTertiary}
              style={{
                minHeight: keyboardVisible ? 120 : 148,
                borderRadius: 16,
                borderWidth: 1.5,
                borderColor: (selectedOption || '').trim() ? colors.primary : colors.border,
                backgroundColor: colors.surfaceSubtle,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 14,
                lineHeight: 21,
                color: colors.textPrimary,
                opacity: locked ? 0.65 : 1,
              }}
            />
            {writingWords > 0 && writingWords < minWords ? (
              <Text style={{ fontSize: 11, color: colors.warning }}>
                {t('toeicExam.writingNeedMore', { count: writingWords, missing: minWords - writingWords })}
              </Text>
            ) : null}
          </View>
        ) : listeningMaskMode ? (
          <View style={{ gap: 10 }}>
            {listeningMaskMode === 'part1' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Headphones size={13} color={colors.textTertiary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: colors.textSecondary,
                  }}
                >
                  {t('examUi.listenPhoto')}
                </Text>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              {options.map((opt) => {
                const isSelected = selectedOption === opt.key
                const isThreeCols = options.length === 3
                return (
                  <AnimatedPressable
                    key={opt.key}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected, disabled: locked }}
                    accessibilityLabel={t('examUi.answerKey', { key: opt.key })}
                    disabled={locked}
                    scaleTo={0.96}
                    onPress={() => onSelectOption(opt.key)}
                    style={{
                      width: isThreeCols ? '31%' : '48%',
                      flexGrow: 1,
                      minHeight: 58,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 10,
                      paddingHorizontal: 14,
                      paddingVertical: 12,
                      borderRadius: 16,
                      borderWidth: 1.5,
                      borderColor: isSelected ? colors.primary : colors.border,
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.22)'
                          : '#EEF2FF'
                        : colors.surfaceSubtle,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 10,
                        backgroundColor: isSelected ? colors.primary : colors.surface,
                        borderWidth: isSelected ? 0 : 1,
                        borderColor: colors.border,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '900',
                          color: isSelected ? '#FFFFFF' : colors.textPrimary,
                        }}
                      >
                        {opt.key}
                      </Text>
                    </View>
                    {isSelected ? (
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: 10,
                          backgroundColor: colors.primary,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={12} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    ) : null}
                  </AnimatedPressable>
                )
              })}
            </View>
          </View>
        ) : (
          <View style={{ gap: 9 }}>
            {options.map((opt) => {
              const isSelected = selectedOption === opt.key
              const optionText = typeof opt.text === 'string' ? opt.text : String(opt.text ?? '')

              return (
                <AnimatedPressable
                  key={opt.key}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isSelected, disabled: locked }}
                  accessibilityLabel={`${opt.key}. ${optionText}`}
                  disabled={locked}
                  scaleTo={0.98}
                  onPress={() => onSelectOption(opt.key)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 12,
                    paddingHorizontal: 13,
                    paddingVertical: 12,
                    borderRadius: 16,
                    borderWidth: 1.5,
                    borderColor: isSelected ? colors.primary : colors.border,
                    backgroundColor: isSelected
                      ? isDark
                        ? 'rgba(99, 102, 241, 0.2)'
                        : '#EEF2FF'
                      : colors.surfaceSubtle,
                  }}
                >
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 10,
                      backgroundColor: isSelected ? colors.primary : colors.surface,
                      borderWidth: isSelected ? 0 : 1,
                      borderColor: colors.border,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: isSelected ? '#FFFFFF' : colors.textSecondary,
                      }}
                    >
                      {opt.key}
                    </Text>
                  </View>

                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13.5,
                      lineHeight: 20,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected
                        ? isDark
                          ? '#E0E7FF'
                          : '#1E1B4B'
                        : colors.textPrimary,
                    }}
                  >
                    {optionText}
                  </Text>

                  {isSelected ? (
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 11,
                        backgroundColor: colors.primary,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Check size={13} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  ) : null}
                </AnimatedPressable>
              )
            })}
          </View>
        )}
      </Animated.View>

      {resolvedImageUrl ? (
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
              paddingTop: modalTopInset,
              paddingBottom: Math.max(insets.bottom, 16) + 16,
            }}
          >
            <View style={{ position: 'absolute', top: modalTopInset, right: 16, zIndex: 10 }}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={t('examUi.closeZoom')}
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
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: '82%' }}
              contentFit="contain"
              transition={160}
            />
          </View>
        </Modal>
      ) : null}
    </>
  )
}
