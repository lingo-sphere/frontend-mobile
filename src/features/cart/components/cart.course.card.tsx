// Thẻ khóa học trong giỏ hàng với huy hiệu giảm giá thực tế, checkbox mượt và khung tải Skeleton
import { Text, View } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import {
  BookOpen,
  Check,
  Heart,
  Infinity as InfinityIcon,
  Trash2,
  User,
} from 'lucide-react-native'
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
  const hasDiscount = Boolean(
    item.discount_price && item.price && item.discount_price < item.price,
  )
  const discountPercent =
    hasDiscount && item.price > 0
      ? Math.round(((item.price - effectivePrice) / item.price) * 100)
      : 0

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 22,
        borderWidth: 1.5,
        borderColor: isSelected
          ? colors.primary
          : colors.border,
        overflow: 'hidden',
        flexDirection: 'row',
        shadowColor: isSelected ? colors.primary : '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isSelected ? (isDark ? 0.28 : 0.12) : isDark ? 0.2 : 0.05,
        shadowRadius: 12,
        elevation: isSelected ? 3 : 1,
      }}
    >
      <View
        style={{
          width: 4,
          backgroundColor: isSelected ? colors.primary : 'transparent',
        }}
      />

      <View
        style={{
          flex: 1,
          padding: 13,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 11,
        }}
      >
        <AnimatedPressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isSelected }}
          accessibilityLabel={item.title}
          onPress={onToggle}
          hitSlop={8}
          style={{
            width: 24,
            height: 24,
            borderRadius: 7,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1.8,
            borderColor: isSelected ? colors.primary : colors.border,
            backgroundColor: isSelected ? colors.primary : colors.surfaceSubtle,
          }}
        >
          {isSelected ? <Check size={13} color="#FFFFFF" strokeWidth={3} /> : null}
        </AnimatedPressable>

        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={item.title}
          onPress={onOpenCourse}
          style={{
            width: 82,
            height: 82,
            borderRadius: 16,
            overflow: 'hidden',
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
            position: 'relative',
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

          {discountPercent > 0 ? (
            <View
              style={{
                position: 'absolute',
                top: 5,
                left: 5,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 7,
                backgroundColor: '#EF4444',
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '800', color: '#FFFFFF' }}>
                -{discountPercent}%
              </Text>
            </View>
          ) : null}
        </AnimatedPressable>

        <View style={{ flex: 1, gap: 5 }}>
          {item.category ? (
            <View
              style={{
                alignSelf: 'flex-start',
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : '#EEF2FF',
              }}
            >
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: colors.primary }}>
                {item.category.replace(/_/g, ' ')}
              </Text>
            </View>
          ) : null}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={item.title}
              onPress={onOpenCourse}
              style={{ flex: 1 }}
            >
              <Text
                numberOfLines={2}
                style={{
                  fontSize: 13.5,
                  fontWeight: '800',
                  lineHeight: 19,
                  color: colors.textPrimary,
                  letterSpacing: -0.1,
                }}
              >
                {item.title}
              </Text>
            </AnimatedPressable>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {onToggleWishlist ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={wishlistLabel}
                  onPress={onToggleWishlist}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    backgroundColor: isFavorite
                      ? (isDark ? 'rgba(244, 63, 94, 0.18)' : '#FFF1F2')
                      : colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: isFavorite
                      ? (isDark ? 'rgba(244, 63, 94, 0.35)' : '#FECDD3')
                      : colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Heart
                    size={13}
                    color={isFavorite ? '#F43F5E' : colors.textSecondary}
                    fill={isFavorite ? '#F43F5E' : 'transparent'}
                  />
                </AnimatedPressable>
              ) : null}

              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={removeLabel}
                onPress={onRemove}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 10,
                  backgroundColor: isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2',
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(244, 63, 94, 0.28)' : '#FECDD3',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={13} color={colors.error} />
              </AnimatedPressable>
            </View>
          </View>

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
                  }}
                >
                  {item.instructor_name}
                </Text>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 3,
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 6,
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
              }}
            >
              <InfinityIcon size={10} color="#10B981" />
              <Text style={{ fontSize: 10, fontWeight: '700', color: '#059669' }}>
                {lifetimeLabel}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: 6,
              flexWrap: 'wrap',
              marginTop: 2,
            }}
          >
            <Text
              style={{
                fontSize: 15,
                fontWeight: '900',
                color: '#10B981',
                fontVariant: ['tabular-nums'],
              }}
            >
              {effectivePrice.toLocaleString(locale)} {currencyLabel}
            </Text>
            {hasDiscount ? (
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: colors.textTertiary,
                  textDecorationLine: 'line-through',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {item.price.toLocaleString(locale)} {currencyLabel}
              </Text>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  )
}

export function CartSkeletonList() {
  const { colors } = useTheme()
  return (
    <View style={{ padding: 16, gap: 12 }}>
      <AnimatedSkeleton height={52} borderRadius={16} />
      {[0, 1].map((idx) => (
        <View
          key={idx}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 22,
            borderWidth: 1,
            borderColor: colors.border,
            padding: 14,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <AnimatedSkeleton width={22} height={22} borderRadius={7} />
          <AnimatedSkeleton width={82} height={82} borderRadius={16} />
          <View style={{ flex: 1, gap: 8 }}>
            <AnimatedSkeleton width="90%" height={16} borderRadius={6} />
            <AnimatedSkeleton width="60%" height={12} borderRadius={6} />
            <AnimatedSkeleton width="45%" height={16} borderRadius={6} />
          </View>
        </View>
      ))}
      <AnimatedSkeleton height={180} borderRadius={22} />
    </View>
  )
}
