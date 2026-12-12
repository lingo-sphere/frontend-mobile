// Thẻ khóa học trong giỏ hàng: chạm cả thẻ để chọn, ảnh bìa có checkbox nổi, giá và hành động gọn ở hàng dưới
import { Text, View } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { BookOpen, Check, Heart, Infinity as InfinityIcon, Trash2, User } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { CartItem } from '@/features/cart/types/cart.types'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

interface CartCourseCardProps {
  item: CartItem
  isSelected: boolean
  isFavorite?: boolean
  effectivePrice: number
  locale: string
  currencyLabel: string
  lifetimeLabel: string
  removeLabel: string
  wishlistLabel: string
  onToggle: () => void
  onOpenCourse: () => void
  onToggleWishlist?: () => void
  onRemove: () => void
}

export function CartCourseCard({
  item,
  isSelected,
  isFavorite = false,
  effectivePrice,
  locale,
  currencyLabel,
  lifetimeLabel,
  removeLabel,
  wishlistLabel,
  onToggle,
  onOpenCourse,
  onToggleWishlist,
  onRemove,
}: CartCourseCardProps) {
  const { colors, isDark } = useTheme()
  const hasDiscount = Boolean(item.discount_price && item.price && item.discount_price < item.price)
  const discountPercent =
    hasDiscount && item.price > 0
      ? Math.round(((item.price - effectivePrice) / item.price) * 100)
      : 0

  const selectedBg = isDark ? 'rgba(99, 102, 241, 0.12)' : '#F5F7FF'

  return (
    <AnimatedPressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isSelected }}
      accessibilityLabel={item.title}
      onPress={onToggle}
      scaleTo={0.985}
      style={{
        backgroundColor: isSelected ? selectedBg : colors.surface,
        borderRadius: 24,
        borderWidth: 1.5,
        borderColor: isSelected ? colors.primary : colors.border,
        padding: 12,
        gap: 12,
        shadowColor: isSelected ? colors.primary : '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isSelected ? (isDark ? 0.3 : 0.14) : isDark ? 0.2 : 0.05,
        shadowRadius: 14,
        elevation: isSelected ? 4 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={onOpenCourse}
            style={{
              width: 104,
              height: 78,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: colors.surfaceSubtle,
            }}
          >
            {item.thumbnail_url ? (
              <ExpoImage
                source={{ uri: resolveMediaUrl(item.thumbnail_url) }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={180}
              />
            ) : (
              <View
                style={{
                  flex: 1,
                  backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <BookOpen size={24} color={colors.primary} />
              </View>
            )}
          </AnimatedPressable>

          {/* Checkbox nổi góc ảnh bìa: vùng chạm riêng, không mở trang chi tiết */}
          <AnimatedPressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={item.title}
            onPress={onToggle}
            hitSlop={10}
            scaleTo={0.88}
            style={{
              position: 'absolute',
              top: 6,
              left: 6,
              width: 26,
              height: 26,
              borderRadius: 13,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 2,
              borderColor: '#FFFFFF',
              backgroundColor: isSelected ? colors.primary : 'rgba(15, 23, 42, 0.4)',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.25,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            {isSelected ? <Check size={14} color="#FFFFFF" strokeWidth={3.2} /> : null}
          </AnimatedPressable>
        </View>

        <View style={{ flex: 1, gap: 6, justifyContent: 'center' }}>
          {item.category ? (
            <Text
              numberOfLines={1}
              style={{
                fontSize: 10,
                fontWeight: '800',
                letterSpacing: 0.6,
                color: colors.primary,
                textTransform: 'uppercase',
              }}
            >
              {item.category.replace(/_/g, ' ')}
            </Text>
          ) : null}

          <Text
            numberOfLines={2}
            style={{
              fontSize: 14,
              fontWeight: '800',
              lineHeight: 19,
              color: colors.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            {item.title}
          </Text>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {item.instructor_name ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  flexShrink: 1,
                }}
              >
                <User size={11} color={colors.textTertiary} />
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: colors.textSecondary,
                    flexShrink: 1,
                  }}
                >
                  {item.instructor_name}
                </Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <InfinityIcon size={11} color="#10B981" />
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#059669' }}>
                {lifetimeLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Hàng dưới: giá + hành động */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: isSelected
            ? isDark
              ? 'rgba(129, 140, 248, 0.22)'
              : '#E0E7FF'
            : colors.border,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            flexShrink: 1,
            flexWrap: 'wrap',
          }}
        >
          <Text
            style={{
              fontSize: 17,
              fontWeight: '900',
              color: colors.textPrimary,
              fontVariant: ['tabular-nums'],
              letterSpacing: -0.3,
            }}
          >
            {effectivePrice.toLocaleString(locale)} {currencyLabel}
          </Text>
          {hasDiscount ? (
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '600',
                color: colors.textTertiary,
                textDecorationLine: 'line-through',
                fontVariant: ['tabular-nums'],
              }}
            >
              {item.price.toLocaleString(locale)}
            </Text>
          ) : null}
          {discountPercent > 0 ? (
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: isDark ? 'rgba(239, 68, 68, 0.18)' : '#FEF2F2',
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '900', color: '#EF4444' }}>
                -{discountPercent}%
              </Text>
            </View>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {onToggleWishlist ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={wishlistLabel}
              onPress={onToggleWishlist}
              hitSlop={4}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: isFavorite
                  ? isDark
                    ? 'rgba(244, 63, 94, 0.18)'
                    : '#FFF1F2'
                  : colors.surfaceSubtle,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Heart
                size={15}
                color={isFavorite ? '#F43F5E' : colors.textSecondary}
                fill={isFavorite ? '#F43F5E' : 'transparent'}
              />
            </AnimatedPressable>
          ) : null}

          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={removeLabel}
            onPress={onRemove}
            hitSlop={4}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: colors.surfaceSubtle,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Trash2 size={15} color={colors.textSecondary} />
          </AnimatedPressable>
        </View>
      </View>
    </AnimatedPressable>
  )
}

export function CartSkeletonList() {
  const { colors } = useTheme()
  return (
    <View style={{ padding: 16, gap: 12 }}>
      <AnimatedSkeleton height={44} borderRadius={14} />
      {[0, 1].map((idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 12,
            gap: 12,
          }}
        >
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <AnimatedSkeleton width={104} height={78} borderRadius={16} />
            <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
              <AnimatedSkeleton width="40%" height={10} borderRadius={5} />
              <AnimatedSkeleton width="92%" height={14} borderRadius={6} />
              <AnimatedSkeleton width="60%" height={11} borderRadius={5} />
            </View>
          </View>
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <AnimatedSkeleton width={110} height={18} borderRadius={6} />
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <AnimatedSkeleton width={34} height={34} borderRadius={17} />
              <AnimatedSkeleton width={34} height={34} borderRadius={17} />
            </View>
          </View>
        </View>
      ))}
      <AnimatedSkeleton height={200} borderRadius={24} />
    </View>
  )
}
