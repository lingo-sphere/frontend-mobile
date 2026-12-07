// Bảng chọn nhanh danh sách câu hỏi (Answer Palette) đồng bộ cho toàn bộ các phòng thi trên di động
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'
import { useTheme } from '@/contexts/theme.context'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

export interface ExamPaletteItem {
  id: string
  questionNumber: number
  isAnswered: boolean
  isFlagged?: boolean
}

interface ExamPaletteSheetProps {
  visible: boolean
  title: string
  subtitle: string
  items: ExamPaletteItem[]
  currentIndex: number
  showFlagLegend?: boolean
  labels: {
    answered: string
    notAnswered: string
    currentViewing: string
    flagged?: string
  }
  onSelectIndex: (index: number) => void
  onClose: () => void
}

export function ExamPaletteSheet({
  visible,
  title,
  subtitle,
  items,
  currentIndex,
  showFlagLegend = false,
  labels,
  onSelectIndex,
  onClose,
}: ExamPaletteSheetProps) {
  const { colors, isDark } = useTheme()
  const { t } = useTranslation()

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
    >
      <View style={{ paddingBottom: 16, gap: 14 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            paddingVertical: 9,
            paddingHorizontal: 8,
            borderRadius: 14,
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.primary,
              }}
            />
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
              {labels.answered}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
              {labels.notAnswered}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                backgroundColor: colors.surface,
                borderWidth: 2,
                borderColor: '#F59E0B',
              }}
            />
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
              {labels.currentViewing}
            </Text>
          </View>

          {showFlagLegend && labels.flagged ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: '#F97316',
                }}
              />
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
                {labels.flagged}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {items.map((item, idx) => {
            const isCurrent = idx === currentIndex
            return (
              <AnimatedPressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={t('examUi.questionN', { n: item.questionNumber })}
                scaleTo={0.92}
                onPress={() => onSelectIndex(idx)}
                style={{
                  width: '17.6%',
                  aspectRatio: 1,
                  borderRadius: 13,
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  borderWidth: isCurrent ? 2 : 1,
                  borderColor: isCurrent
                    ? '#F59E0B'
                    : item.isAnswered
                      ? colors.primary
                      : colors.border,
                  backgroundColor: isCurrent
                    ? isDark
                      ? 'rgba(245, 158, 11, 0.16)'
                      : '#FFFBEB'
                    : item.isAnswered
                      ? colors.primary
                      : colors.surfaceSubtle,
                }}
              >
                {item.isFlagged ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: 5,
                      right: 5,
                      width: 7,
                      height: 7,
                      borderRadius: 3.5,
                      backgroundColor: '#F97316',
                    }}
                  />
                ) : null}
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    fontVariant: ['tabular-nums'],
                    color: isCurrent
                      ? '#D97706'
                      : item.isAnswered
                        ? '#FFFFFF'
                        : colors.textPrimary,
                  }}
                >
                  {item.questionNumber}
                </Text>
              </AnimatedPressable>
            )
          })}
        </View>
      </View>
    </AppBottomSheet>
  )
}
