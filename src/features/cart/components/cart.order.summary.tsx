// Thẻ tóm tắt đơn hàng phong cách hóa đơn kèm ô chọn Voucher và tính toán tiết kiệm thực tế
import { Text, View } from 'react-native'
import {
  ChevronRight,
  Receipt,
  Sparkles,
  Tag,
  Ticket,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { UserVoucher } from '@/features/vouchers/types/voucher'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

interface CartOrderSummaryProps {
  selectedCount: number
  originalTotal: number
  selectedSubtotal: number
  discountAmount: number
  finalAmount: number
  selectedVoucher: UserVoucher | null
  locale: string
  labels: {
    orderSummary: string
    voucherPlaceholder: string
    voucherApplied: string
    selectVoucher: string
    changeVoucher: string
    subtotal: string
    discount: string
    totalPayment: string
    currency: string
  }
  onOpenVoucher: () => void
  onClearVoucher: () => void
}

export function CartOrderSummary({
  selectedCount,
  originalTotal,
  selectedSubtotal,
  discountAmount,
  finalAmount,
  selectedVoucher,
  locale,
  labels,
  onOpenVoucher,
  onClearVoucher,
}: CartOrderSummaryProps) {
  const { colors, isDark } = useTheme()
  const coursePromoSavings = Math.max(0, originalTotal - selectedSubtotal)
  const totalSavings = coursePromoSavings + discountAmount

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
            {selectedCount} khóa học
          </Text>
        </View>
      </View>

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={labels.selectVoucher}
        onPress={onOpenVoucher}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          paddingHorizontal: 13,
          paddingVertical: 12,
          borderRadius: 16,
          backgroundColor: selectedVoucher
            ? isDark
              ? 'rgba(99, 102, 241, 0.16)'
              : '#EEF2FF'
            : colors.surfaceSubtle,
          borderWidth: 1.2,
          borderStyle: selectedVoucher ? 'solid' : 'dashed',
          borderColor: selectedVoucher
            ? colors.primary
            : isDark
              ? 'rgba(129, 140, 248, 0.45)'
              : 'rgba(43, 53, 206, 0.35)',
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flex: 1 }}>
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: selectedVoucher
                ? colors.primary
                : isDark
                  ? 'rgba(99, 102, 241, 0.2)'
                  : '#E0E7FF',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ticket size={16} color={selectedVoucher ? '#FFFFFF' : colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 12.5,
                fontWeight: '800',
                color: selectedVoucher ? colors.primary : colors.textPrimary,
              }}
            >
              {selectedVoucher ? labels.voucherApplied : labels.voucherPlaceholder}
            </Text>
            {selectedVoucher ? (
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                Giảm thêm {selectedVoucher.discount_percent}%
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {selectedVoucher ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Gỡ voucher"
              onPress={onClearVoucher}
              style={{
                width: 26,
                height: 26,
                borderRadius: 9,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <X size={13} color={colors.textSecondary} />
            </AnimatedPressable>
          ) : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
              {selectedVoucher ? labels.changeVoucher : labels.selectVoucher}
            </Text>
            <ChevronRight size={14} color={colors.primary} />
          </View>
        </View>
      </AnimatedPressable>

      <View style={{ gap: 8 }}>
        {coursePromoSavings > 0 ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
              Giá niêm yết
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

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
            {labels.discount}
          </Text>
          <Text
            style={{
              fontSize: 12.5,
              fontWeight: '800',
              color: discountAmount > 0 ? '#F43F5E' : colors.textTertiary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {discountAmount > 0
              ? `-${discountAmount.toLocaleString(locale)} ${labels.currency}`
              : `0 ${labels.currency}`}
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
            {finalAmount.toLocaleString(locale)} {labels.currency}
          </Text>
        </View>

        {totalSavings > 0 ? (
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
                Tổng tiết kiệm cho bạn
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
                {totalSavings.toLocaleString(locale)} {labels.currency}
              </Text>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  )
}
