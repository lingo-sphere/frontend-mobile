// Thẻ tóm tắt đơn hàng dạng vé hóa đơn: các dòng giá, đường cắt răng cưa và dải tiết kiệm gradient
import { Text, View } from 'react-native'
import { PiggyBank, Receipt } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { GradientFill } from '@/components/ui/gradient.fill'

interface CartOrderSummaryProps {
  selectedCount: number
  originalTotal: number
  selectedSubtotal: number
  locale: string
  labels: {
    orderSummary: string
    subtotal: string
    totalPayment: string
    currency: string
    coursesCount: string
    originalPrice: string
    totalSavings: string
  }
}

function SummaryRow({
  label,
  value,
  muted,
  strike,
}: {
  label: string
  value: string
  muted?: boolean
  strike?: boolean
}) {
  const { colors } = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>{label}</Text>
      <Text
        style={{
          fontSize: 13.5,
          fontWeight: muted ? '600' : '800',
          color: muted ? colors.textTertiary : colors.textPrimary,
          textDecorationLine: strike ? 'line-through' : 'none',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
    </View>
  )
}

export function CartOrderSummary({
  originalTotal,
  selectedSubtotal,
  locale,
  labels,
}: CartOrderSummaryProps) {
  const { colors, isDark } = useTheme()
  const savings = Math.max(0, originalTotal - selectedSubtotal)
  const savingsPercent = originalTotal > 0 ? Math.round((savings / originalTotal) * 100) : 0
  const money = (value: number) => `${value.toLocaleString(locale)} ${labels.currency}`

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 24,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.24 : 0.06,
        shadowRadius: 16,
        elevation: 2,
      }}
    >
      <View
        style={{
          borderRadius: 24,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: 'hidden',
        }}
      >
        <View style={{ padding: 16, gap: 14 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  overflow: 'hidden',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <GradientFill colors={['#4F46E5', '#7C3AED']} borderRadius={12} />
                <Receipt size={17} color="#FFFFFF" />
              </View>
              <View>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: '800',
                    color: colors.textPrimary,
                    letterSpacing: -0.2,
                  }}
                >
                  {labels.orderSummary}
                </Text>
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '600',
                    color: colors.textTertiary,
                  }}
                >
                  {labels.coursesCount}
                </Text>
              </View>
            </View>
          </View>

          <View style={{ gap: 9 }}>
            {savings > 0 ? (
              <SummaryRow label={labels.originalPrice} value={money(originalTotal)} muted strike />
            ) : null}
            {savings > 0 ? (
              <SummaryRow label={`− ${labels.totalSavings}`} value={`− ${money(savings)}`} />
            ) : null}
            <SummaryRow label={labels.subtotal} value={money(selectedSubtotal)} />
          </View>
        </View>

        {/* Đường cắt kiểu vé: hai khuyết tròn hai bên + nét đứt */}
        <View style={{ height: 20, justifyContent: 'center' }}>
          <View
            style={{
              marginHorizontal: 18,
              borderTopWidth: 1.5,
              borderStyle: 'dashed',
              borderColor: colors.border,
            }}
          />
          {(['left', 'right'] as const).map((side) => (
            <View
              key={side}
              style={{
                position: 'absolute',
                [side]: -11,
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: colors.background,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            />
          ))}
        </View>

        <View style={{ padding: 16, paddingTop: 10, gap: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
            }}
          >
            <Text
              style={{
                fontSize: 14,
                fontWeight: '800',
                color: colors.textPrimary,
              }}
            >
              {labels.totalPayment}
            </Text>
            <Text
              style={{
                fontSize: 24,
                fontWeight: '900',
                color: colors.primary,
                fontVariant: ['tabular-nums'],
                letterSpacing: -0.6,
              }}
            >
              {money(selectedSubtotal)}
            </Text>
          </View>

          {savings > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 12,
                paddingVertical: 10,
                borderRadius: 16,
                overflow: 'hidden',
              }}
            >
              <GradientFill
                colors={['#10B981', '#14B8A6']}
                direction="horizontal"
                borderRadius={16}
              />
              <View
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: 'rgba(255, 255, 255, 0.22)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <PiggyBank size={16} color="#FFFFFF" />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 12.5,
                  fontWeight: '700',
                  color: '#FFFFFF',
                }}
              >
                {labels.totalSavings}
              </Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '900',
                    color: '#FFFFFF',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {money(savings)}
                </Text>
                {savingsPercent > 0 ? (
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      color: 'rgba(255, 255, 255, 0.85)',
                    }}
                  >
                    -{savingsPercent}%
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  )
}
