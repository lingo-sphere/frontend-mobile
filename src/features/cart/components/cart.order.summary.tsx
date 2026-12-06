// Thẻ tóm tắt đơn hàng phong cách hóa đơn và tính toán tiết kiệm từ giá khóa học
import { Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Receipt,
  Sparkles,
  Tag,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'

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
  }
}

export function CartOrderSummary({
  selectedCount,
  originalTotal,
  selectedSubtotal,
  locale,
  labels,
}: CartOrderSummaryProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const coursePromoSavings = Math.max(0, originalTotal - selectedSubtotal)

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        gap: 13,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: isDark ? 0.24 : 0.06,
        shadowRadius: 14,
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Receipt size={15} color={colors.primary} />
          </View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '800',
              color: colors.textPrimary,
            }}
          >
            {labels.orderSummary}
          </Text>
        </View>

        <View
          style={{
            paddingHorizontal: 9,
            paddingVertical: 4,
            borderRadius: 999,
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
            {selectedCount} {isVi ? 'khóa học' : selectedCount === 1 ? 'course' : 'courses'}
          </Text>
        </View>
      </View>

      <View style={{ gap: 8 }}>
        {coursePromoSavings > 0 ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
              {isVi ? 'Giá niêm yết' : 'List price'}
            </Text>
            <Text
              style={{
                fontSize: 12.5,
                fontWeight: '600',
                color: colors.textTertiary,
                textDecorationLine: 'line-through',
                fontVariant: ['tabular-nums'],
              }}
            >
              {originalTotal.toLocaleString(locale)} {labels.currency}
            </Text>
          </View>
        ) : null}

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
            {labels.subtotal}
          </Text>
          <Text
            style={{
              fontSize: 13,
              fontWeight: '800',
              color: colors.textPrimary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {selectedSubtotal.toLocaleString(locale)} {labels.currency}
          </Text>
        </View>
      </View>

      <View
        style={{
          height: 1,
          borderStyle: 'dashed',
          borderWidth: 0.7,
          borderColor: colors.border,
        }}
      />

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
            {labels.totalPayment}
          </Text>
          <Text
            style={{
              fontSize: 18,
              fontWeight: '900',
              color: '#10B981',
              fontVariant: ['tabular-nums'],
            }}
          >
            {selectedSubtotal.toLocaleString(locale)} {labels.currency}
          </Text>
        </View>

        {coursePromoSavings > 0 ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 11,
              paddingVertical: 8,
              borderRadius: 12,
              backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(16, 185, 129, 0.28)' : '#A7F3D0',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Tag size={13} color="#059669" />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#059669' }}>
                {isVi ? 'Tổng tiết kiệm cho bạn' : 'Total savings'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Sparkles size={12} color="#059669" />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '900',
                  color: '#059669',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {coursePromoSavings.toLocaleString(locale)} {labels.currency}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  )
}
