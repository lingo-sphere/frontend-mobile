// Thẻ khóa học dạng "floating cover": ảnh bo tròn nổi trong thẻ, chip thông tin kính mờ trên ảnh, CTA gradient
import { courseRatingValue } from '@/features/courses/lib/course.display'
import { type RefObject, useId } from 'react'
import { View, type ViewInstance, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { BookOpen, Star, CheckCircle2, PlayCircle, Users, Target, ArrowRight, Flame } from 'lucide-react-native'
import type { Course } from '@/types/api.types'
import { resolveMediaUrl } from '@/lib/media.utils'
import { stripHtmlTags } from '@/lib/html.utils'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { uiLocale } from '@/i18n/ui.text'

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
      ? `${course.price.toLocaleString(uiLocale())} ${t('common.currency')}`
      : `${(course.price / 25000).toFixed(0)} USD`
    : t('courses.freeCourse')

  const formattedDiscount = course.discount_price
    ? isVi
      ? `${course.discount_price.toLocaleString(uiLocale())} ${t('common.currency')}`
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

  const gradId = `courseCta-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const gradFrom = isOwned ? '#059669' : colors.primary
  const gradTo = isOwned ? '#10B981' : isDark ? '#7C3AED' : '#8B5CF6'
  const rating = courseRatingValue(course)

  return (
    <AnimatedPressable
      scaleTo={0.98}
      activeOpacity={0.96}
      onPress={onNavigate}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.border : 'transparent',
          shadowOpacity: isDark ? 0 : 0.07,
        },
      ]}
    >
      <View style={styles.cover}>
        {course.thumbnail_url ? (
          <ExpoImage
            source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
            style={styles.coverImage}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={[styles.coverFallback, { backgroundColor: colors.surfaceSubtle }]}>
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
              <Flame size={11} color="#FDBA74" fill="#FDBA74" />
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
            style={[styles.heartBtn, isWishlisted ? styles.heartBtnLiked : styles.heartBtnIdle]}
          />
        </View>

        <View style={styles.bottomOverlay} pointerEvents="none">
          <View style={styles.glassChip}>
            <Text style={styles.glassChipText} numberOfLines={1}>
              {categoryText}
            </Text>
          </View>
          {course.target_score ? (
            <View style={styles.glassChip}>
              <Target size={11} color="#FDE68A" strokeWidth={2.5} />
              <Text style={styles.glassChipText}>{course.target_score}+</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.body}>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={2}>
          {course.title}
        </Text>

        <Text style={[styles.description, { color: colors.textSecondary }]} numberOfLines={2}>
          {stripHtmlTags(course.description) || t('courses.screenSubtitle')}
        </Text>

        <View style={styles.metaRow}>
          <View style={[styles.metaChip, { backgroundColor: isDark ? 'rgba(245,158,11,0.14)' : '#FFF7E6' }]}>
            <Star size={11} color="#F59E0B" fill="#F59E0B" />
            <Text style={[styles.metaStrong, { color: isDark ? '#FBBF24' : '#B45309' }]}>
              {rating.toFixed(1)}
            </Text>
            <Text style={[styles.metaMuted, { color: isDark ? '#FBBF24' : '#B45309', opacity: 0.7 }]}>
              ({course.rating_count || 0})
            </Text>
          </View>
          <View style={[styles.metaChip, { backgroundColor: colors.surfaceSubtle }]}>
            <PlayCircle size={11} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={[styles.metaMuted, { color: colors.textSecondary }]}>
              {t('courses.lessonsCount', { count: course.total_lessons })}
            </Text>
          </View>
          <View style={[styles.metaChip, { backgroundColor: colors.surfaceSubtle }]}>
            <Users size={11} color={colors.textSecondary} strokeWidth={2.4} />
            <Text style={[styles.metaMuted, { color: colors.textSecondary }]}>
              {t('courses.studentsCount', { count: course.students_count || 0 })}
            </Text>
          </View>
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: isDark ? colors.border : '#F1F4F8' }]}>
        {isOwned ? (
          <View style={[styles.ownedChip, { backgroundColor: isDark ? 'rgba(16,185,129,0.14)' : '#ECFDF5' }]}>
            <CheckCircle2 size={14} color="#059669" strokeWidth={2.4} />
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
              style={[styles.finalPrice, { color: isFree ? '#059669' : colors.primary }]}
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
              buttonSize={42}
            />
          ) : null}

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onNavigate}
            style={[styles.ctaButton, { shadowColor: gradFrom }]}
          >
            <Svg style={StyleSheet.absoluteFill}>
              <Defs>
                <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                  <Stop offset="0%" stopColor={gradFrom} />
                  <Stop offset="100%" stopColor={gradTo} />
                </LinearGradient>
              </Defs>
              <Rect width="100%" height="100%" rx={14} ry={14} fill={`url(#${gradId})`} />
            </Svg>
            <Text style={styles.ctaLabel} numberOfLines={1}>
              {ctaLabel}
            </Text>
            <ArrowRight size={15} color="#ffffff" strokeWidth={2.6} />
          </TouchableOpacity>
        </View>
      </View>
    </AnimatedPressable>
  )
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: 1,
    marginBottom: 16,
    padding: 8,
    shadowColor: '#1E293B',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 3,
  },
  cover: {
    position: 'relative',
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 18,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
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
  bottomOverlay: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  glassChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  glassChipText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#ffffff',
    fontVariant: ['tabular-nums'],
  },
  bestsellerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
  },
  discountBadge: {
    backgroundColor: '#E11D48',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 999,
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '900',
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
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  heartBtnLiked: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  body: {
    paddingHorizontal: 8,
    paddingTop: 13,
    paddingBottom: 12,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '900',
    lineHeight: 22,
    letterSpacing: -0.3,
    marginBottom: 5,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 11,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderCurve: 'continuous',
  },
  metaStrong: {
    fontSize: 11.5,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  metaMuted: {
    fontSize: 11.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 11,
    paddingBottom: 4,
    borderTopWidth: 1,
    gap: 10,
  },
  ownedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  ownedText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#059669',
  },
  priceBlock: {
    flexShrink: 1,
  },
  originalPrice: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontVariant: ['tabular-nums'],
  },
  finalPrice: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ctaButton: {
    height: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.32,
    shadowRadius: 10,
    elevation: 4,
  },
  ctaLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
})
