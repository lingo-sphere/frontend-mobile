// Thanh điều hướng đáy phòng thi thống nhất gồm nút chuyển câu, mở bảng câu hỏi và dải chọn nhanh đáp án A–D
import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ChevronLeft, ChevronRight, Keyboard as KeyboardIcon, LayoutGrid } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

interface ExamBottomDockProps {
  currentIndex: number
  totalQuestions: number
  paletteLabel: string
  optionKeys: string[]
  showQuickOptions?: boolean
  selectedOption?: string
  prevDisabled?: boolean
  nextLabel?: string
  nextActionEnabled?: boolean
  keyboardVisible?: boolean
  onPrev: () => void
  onNext: () => void
  onOpenPalette: () => void
  onSelectOption: (optionKey: string) => void
  onDismissKeyboard?: () => void
}

export function ExamBottomDock({
  currentIndex,
  totalQuestions,
  paletteLabel,
  optionKeys,
  showQuickOptions = true,
  selectedOption,
  prevDisabled,
  nextLabel,
  nextActionEnabled,
  keyboardVisible = false,
  onPrev,
  onNext,
  onOpenPalette,
  onSelectOption,
  onDismissKeyboard,
}: ExamBottomDockProps) {
  const { colors, isDark } = useTheme()
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()
  const canGoPrev = prevDisabled !== undefined ? !prevDisabled : currentIndex > 0
  const canGoNext = nextActionEnabled !== undefined ? nextActionEnabled : currentIndex < totalQuestions - 1
  const isPrimaryNextAction = Boolean(nextLabel)
  const resolvedNextLabel = nextLabel || t('examUi.next')
  const quickKeys = optionKeys.length > 0 ? optionKeys : ['A', 'B', 'C', 'D']

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: 16,
        paddingTop: keyboardVisible ? 8 : 10,
        paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 12),
        gap: 10,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: -5 },
        shadowOpacity: isDark ? 0.3 : 0.08,
        shadowRadius: 14,
        elevation: 8,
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
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('examUi.prevQuestion')}
          disabled={!canGoPrev}
          onPress={onPrev}
          style={{
            minHeight: 40,
            paddingHorizontal: 12,
            borderRadius: 13,
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            opacity: canGoPrev ? 1 : 0.38,
          }}
        >
          <ChevronLeft size={17} color={colors.textPrimary} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.textPrimary }}>
            {t('examUi.prev')}
          </Text>
        </AnimatedPressable>

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('examUi.openPalette')}
          onPress={onOpenPalette}
          style={{
            flex: 1,
            minHeight: 40,
            paddingHorizontal: 14,
            borderRadius: 13,
            backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <LayoutGrid size={14} color={colors.primary} />
          <Text
            numberOfLines={1}
            style={{
              fontSize: 12.5,
              fontWeight: '800',
              color: colors.primary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {paletteLabel}
          </Text>
        </AnimatedPressable>

        {keyboardVisible && onDismissKeyboard ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            onPress={onDismissKeyboard}
            style={{
              width: 40,
              minHeight: 40,
              borderRadius: 13,
              backgroundColor: colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KeyboardIcon size={17} color={colors.textPrimary} />
          </AnimatedPressable>
        ) : null}

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={nextLabel || t('examUi.nextQuestion')}
          disabled={!canGoNext}
          onPress={onNext}
          style={{
            minHeight: 40,
            paddingHorizontal: 12,
            borderRadius: 13,
            backgroundColor: isPrimaryNextAction ? colors.primary : colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: isPrimaryNextAction ? colors.primary : colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 3,
            opacity: canGoNext ? 1 : 0.38,
          }}
        >
          <Text
            numberOfLines={1}
            style={{
              fontSize: 12.5,
              fontWeight: isPrimaryNextAction ? '800' : '700',
              color: isPrimaryNextAction ? colors.primaryForeground : colors.textPrimary,
            }}
          >
            {resolvedNextLabel}
          </Text>
          <ChevronRight
            size={17}
            color={isPrimaryNextAction ? colors.primaryForeground : colors.textPrimary}
          />
        </AnimatedPressable>
      </View>

      {showQuickOptions ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {quickKeys.map((key) => {
            const isSelected = selectedOption === key
            return (
              <AnimatedPressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={t('examUi.chooseAnswer', { key })}
                scaleTo={0.94}
                onPress={() => onSelectOption(key)}
                style={{
                  flex: 1,
                  height: 46,
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderColor: isSelected ? colors.primary : colors.border,
                  backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
                  alignItems: 'center',
                  justifyContent: 'center',
                  shadowColor: isSelected ? colors.primary : 'transparent',
                  shadowOffset: { width: 0, height: 3 },
                  shadowOpacity: isSelected ? 0.25 : 0,
                  shadowRadius: 6,
                  elevation: isSelected ? 3 : 0,
                }}
              >
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '900',
                    color: isSelected ? '#FFFFFF' : colors.textPrimary,
                  }}
                >
                  {key}
                </Text>
              </AnimatedPressable>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}
