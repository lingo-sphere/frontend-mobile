// Thẻ hiển thị khóa học tối giản kiểu Tactile Soft Craft: gọn badge, bỏ SVG gradient nặng và hiển thị metadata sạch
import { courseRatingValue } from '@/features/courses/lib/course.display'
import type { RefObject } from 'react'
import { View, type ViewInstance, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { BookOpen, Star, CheckCircle2 } from 'lucide-react-native'
import type { Course } from '@/types/api.types'
import { resolveMediaUrl } from '@/lib/media.utils'
import { stripHtmlTags } from '@/lib/html.utils'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

interface CourseCatalogCardProps {
  course: Course
  isWishlisted: boolean
  isOwned: boolean
  isInCart: boolean
  enableFlyToWishlist?: boolean
  onNavigate: () => void
  onToggleWishlist: () => void
  onQuickAddToCart: (sourceRef: RefObject<ViewInstance | null>) => Promise<unknown> | unknown
}

export function CourseCatalogCard({
  course,
  isWishlisted,
  isOwned,
  isInCart,
  enableFlyToWishlist = false,
  onNavigate,
  onToggleWishlist,
  onQuickAddToCart,
}: CourseCatalogCardProps) {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()

  const isFree = !course.price || course.price === 0
  const formattedPrice = course.price
    ? isVi
      ? `${course.price.toLocaleString('vi-VN')} ${t('common.currency')}`
      : `${(course.price / 25000).toFixed(0)} USD`
    : t('courses.freeCourse')

  const formattedDiscount = course.discount_price
    ? isVi
      ? `${course.discount_price.toLocaleString('vi-VN')} ${t('common.currency')}`
      : `${(course.discount_price / 25000).toFixed(0)} USD`
    : null

  const hasDiscount = Boolean(
    course.discount_price && course.price && course.discount_price < course.price,
  )
  const discountPercent =
    hasDiscount && course.price && course.discount_price
      ? Math.round(((course.price - course.discount_price) / course.price) * 100)
      : 0

  const ctaLabel = isOwned
    ? t('courses.studyNow')
    : isFree
      ? t('courses.enrollNow')
      : t('courses.exploreNow')

  const categoryText =
    course.category === 'TOEIC_4_SKILLS'
      ? isVi
        ? 'TOEIC 4 kỹ năng'
        : 'TOEIC 4 Skills'
      : isVi
        ? 'TOEIC 2 kỹ năng'
        : 'TOEIC 2 Skills'

  const eyebrowLine = course.target_score
    ? `${categoryText} · ${isVi ? `Mục tiêu ${course.target_score}+` : `Target ${course.target_score}+`}`
    : categoryText

  return (
    <AnimatedPressable
      scaleTo={0.98}
      activeOpacity={0.96}
      onPress={onNavigate}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.border : '#E5E9F0',
        },
      ]}
    >
      <View style={styles.thumbnailWrapper}>
        {course.thumbnail_url ? (
          <ExpoImage
            source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
            style={styles.thumbnailImage}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={[styles.thumbnailFallback, { backgroundColor: colors.surfaceSubtle }]}>
            <BookOpen size={36} color={colors.textTertiary} strokeWidth={1.6} />
          </View>
        )}

        <View style={styles.topOverlay}>
          {hasDiscount && discountPercent > 0 ? (
            <View style={styles.discountBadge}>
              <Text style={styles.badgeText}>-{discountPercent}%</Text>
            </View>
          ) : course.is_bestseller ? (
            <View style={styles.bestsellerBadge}>
              <Text style={styles.badgeText}>{t('courses.bestsellerBadge')}</Text>
            </View>
          ) : (
            <View />
          )}

          <AnimatedHeartButton
            isLiked={isWishlisted}
            onPress={onToggleWishlist}
            size={16}
            activeColor="#E11D48"
            inactiveColor="#ffffff"
            enableFlyToHeader={enableFlyToWishlist}
            style={[
              styles.heartBtn,
              isWishlisted ? styles.heartBtnLiked : styles.heartBtnIdle,
            ]}
          />
        </View>
      </View>

      <View style={styles.body}>
        <Text
          style={[styles.categoryLine, { color: colors.primary }]}
          numberOfLines={1}
        >
          {eyebrowLine}
        </Text>

        <Text
          style={[styles.title, { color: colors.textPrimary }]}
          numberOfLines={2}
        >
          {course.title}
        </Text>

        <Text
          style={[styles.description, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {stripHtmlTags(course.description) || t('courses.screenSubtitle')}
        </Text>

        <View style={styles.metaRow}>
          <Star size={12} color="#F59E0B" fill="#F59E0B" />
          <Text style={[styles.metaStrong, { color: colors.textPrimary }]}>
            {courseRatingValue(course).toFixed(1)}
          </Text>
          <Text style={[styles.metaMuted, { color: colors.textTertiary }]}>
            ({course.rating_count || 0}) · {t('courses.lessonsCount', { count: course.total_lessons })} ·{' '}
            {t('courses.studentsCount', { count: course.students_count || 0 })}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: isDark ? colors.border : '#EFF2F6',
          },
        ]}
      >
        {isOwned ? (
          <View style={styles.ownedRow}>
            <CheckCircle2 size={15} color="#059669" strokeWidth={2.2} />
            <Text style={styles.ownedText} numberOfLines={1}>
              {t('courses.enrolled')}
            </Text>
          </View>
        ) : (
          <View style={styles.priceBlock}>
            {formattedDiscount ? (
              <Text style={styles.originalPrice} numberOfLines={1}>
                {formattedPrice}
              </Text>
            ) : null}
            <Text
              style={[
                styles.finalPrice,
                { color: isFree ? '#059669' : colors.textPrimary },
              ]}
              numberOfLines={1}
            >
              {formattedDiscount || formattedPrice}
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          {!isOwned && !isFree ? (
            <AnimatedCartButton
              isInCart={isInCart}
              onPress={onQuickAddToCart}
              variant="icon"
              size={18}
              buttonSize={40}
            />
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNavigate}
            style={[
              styles.ctaButton,
              { backgroundColor: isOwned ? '#059669' : colors.primary },
            ]}
          >
            <Text style={styles.ctaLabel} numberOfLines={1}>
              {ctaLabel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </AnimatedPressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderCurve: 'continuous',
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
  },
  thumbnailWrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#0F172A',
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  thumbnailFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bestsellerBadge: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  discountBadge: {
    backgroundColor: '#E11D48',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  heartBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartBtnIdle: {
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  heartBtnLiked: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
  },
  body: {
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 12,
  },
  categoryLine: {
    fontSize: 11.5,
    fontWeight: '700',
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 22,
    letterSpacing: -0.25,
    marginBottom: 4,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexWrap: 'wrap',
  },
  metaStrong: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  metaMuted: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderTopWidth: 1,
    gap: 10,
  },
  ownedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ownedText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#059669',
  },
  priceBlock: {
    flexShrink: 1,
  },
  originalPrice: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  finalPrice: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaButton: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
})
