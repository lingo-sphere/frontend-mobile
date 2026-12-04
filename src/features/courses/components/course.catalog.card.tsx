// Thẻ hiển thị khóa học hiện đại với huy hiệu nổi bật và cụm nút giỏ hàng, khám phá đồng bộ
import type { RefObject } from 'react'
import { View, type ViewInstance, Text, TouchableOpacity, StyleSheet } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg'
import {
  BookOpen,
  Star,
  Users,
  Award,
  ArrowRight,
  Flame,
  CheckCircle2,
  Play,
} from 'lucide-react-native'
import type { Course } from '@/types/api.types'
import { resolveMediaUrl } from '@/lib/media.utils'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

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
  const { colors, isDark } = useTheme()

  const isFree = !course.price || course.price === 0
  const formattedPrice = course.price
    ? i18n.language === 'en'
      ? `${(course.price / 25000).toFixed(0)} USD`
      : `${course.price.toLocaleString('vi-VN')} ${t('common.currency')}`
    : t('courses.freeCourse')

  const formattedDiscount = course.discount_price
    ? i18n.language === 'en'
      ? `${(course.discount_price / 25000).toFixed(0)} USD`
      : `${course.discount_price.toLocaleString('vi-VN')} ${t('common.currency')}`
    : null

  const hasDiscount = Boolean(
    course.discount_price && course.price && course.discount_price < course.price,
  )
  const discountPercent =
    hasDiscount && course.price && course.discount_price
      ? Math.round(((course.price - course.discount_price) / course.price) * 100)
      : 0

  const ctaGradId = `ctaGrad-${course._id}`
  const thumbGradId = `thumbGrad-${course._id}`
  const ctaLabel = isOwned
    ? t('courses.studyNow')
    : isFree
      ? t('courses.enrollNow')
      : t('courses.exploreNow')

  return (
    <AnimatedPressable
      scaleTo={MOTION_SCALE.pressCard}
      activeOpacity={0.96}
      onPress={onNavigate}
      style={[
        styles.cardShadow,
        {
          backgroundColor: colors.surface,
          borderColor: isDark ? colors.border : '#E8EEF5',
        },
      ]}
    >
      <View style={styles.cardInner}>
        <View>
          <View style={styles.thumbnailWrapper}>
            {course.thumbnail_url ? (
              <ExpoImage
                source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
                style={styles.thumbnailImage}
                contentFit="cover"
                transition={200}
              />
            ) : (
              <View style={styles.thumbnailFallback}>
                <BookOpen size={42} color="#818CF8" opacity={0.7} />
              </View>
            )}

            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <Svg width="100%" height="100%">
                <Defs>
                  <LinearGradient id={thumbGradId} x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor="#0F172A" stopOpacity="0.18" />
                    <Stop offset="45%" stopColor="#0F172A" stopOpacity="0.04" />
                    <Stop offset="100%" stopColor="#0F172A" stopOpacity="0.82" />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill={`url(#${thumbGradId})`} />
              </Svg>
            </View>

            <View style={styles.topOverlay}>
              <View style={styles.badgeRow}>
                {course.is_bestseller ? (
                  <View style={styles.bestsellerBadge}>
                    <Flame size={11} color="#ffffff" />
                    <Text style={styles.bestsellerText}>{t('courses.bestsellerBadge')}</Text>
                  </View>
                ) : null}

                {hasDiscount && discountPercent > 0 ? (
                  <View style={styles.discountOverlayBadge}>
                    <Text style={styles.discountOverlayText}>-{discountPercent}%</Text>
                  </View>
                ) : null}
              </View>

              <AnimatedHeartButton
                isLiked={isWishlisted}
                onPress={onToggleWishlist}
                size={17}
                activeColor="#FF3B5C"
                inactiveColor="#ffffff"
                enableFlyToHeader={enableFlyToWishlist}
                style={[
                  styles.heartOverlayBtn,
                  isWishlisted ? styles.heartOverlayBtnLiked : styles.heartOverlayBtnIdle,
                ]}
              />
            </View>

            <View style={styles.bottomOverlay}>
              {course.target_score ? (
                <View style={styles.glassPill}>
                  <Award size={12} color="#FBBF24" />
                  <Text style={styles.glassPillText}>Target {course.target_score}+ TOEIC</Text>
                </View>
              ) : (
                <View />
              )}

              <View style={styles.glassPill}>
                <Text style={styles.categoryOverlayText}>
                  {course.category === 'TOEIC_4_SKILLS'
                    ? t('courses.cat4Skills')
                    : t('courses.cat2Skills')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.body}>
            {course.skills && course.skills.length > 0 ? (
              <View style={styles.skillsRow}>
                <View
                  style={[
                    styles.skillTag,
                    {
                      backgroundColor: isDark ? 'rgba(79, 70, 229, 0.18)' : '#EEF2FF',
                      borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : '#E0E7FF',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.skillTagText,
                      { color: isDark ? '#A5B4FC' : '#3730A3' },
                    ]}
                  >
                    {course.skills.join(' • ')}
                  </Text>
                </View>
              </View>
            ) : null}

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
              {course.description || t('courses.screenSubtitle')}
            </Text>

            <View style={styles.metaRow}>
              <View
                style={[
                  styles.ratingPill,
                  {
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                    borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
                  },
                ]}
              >
                <Star size={12} color="#F59E0B" fill="#F59E0B" />
                <Text style={[styles.ratingValue, { color: isDark ? '#FCD34D' : '#92400E' }]}>
                  {course.rating_avg || 5}
                </Text>
                <Text style={[styles.ratingCount, { color: isDark ? '#FDE68A' : '#B45309' }]}>
                  ({course.rating_count || 0})
                </Text>
              </View>

              <View
                style={[
                  styles.metaPill,
                  {
                    backgroundColor: isDark ? colors.surfaceSubtle : '#F8FAFC',
                    borderColor: isDark ? colors.border : '#E2E8F0',
                  },
                ]}
              >
                <BookOpen size={12} color={colors.primary} />
                <Text style={[styles.metaPillText, { color: colors.textSecondary }]}>
                  {t('courses.lessonsCount', { count: course.total_lessons })}
                </Text>
              </View>

              <View
                style={[
                  styles.metaPill,
                  {
                    backgroundColor: isDark ? colors.surfaceSubtle : '#F8FAFC',
                    borderColor: isDark ? colors.border : '#E2E8F0',
                  },
                ]}
              >
                <Users size={12} color={colors.textTertiary} />
                <Text style={[styles.metaPillText, { color: colors.textSecondary }]}>
                  {t('courses.studentsCount', { count: course.students_count || 0 })}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: isDark ? colors.surfaceSubtle : '#F8FAFC',
              borderTopColor: isDark ? colors.border : '#EDF2F7',
            },
          ]}
        >
          {isOwned ? (
            <View style={styles.ownedBadge}>
              <CheckCircle2 size={15} color="#059669" />
              <Text style={styles.ownedText}>{t('courses.enrolled')}</Text>
            </View>
          ) : (
            <View style={styles.priceBlock}>
              {formattedDiscount ? (
                <View style={styles.discountRow}>
                  <Text style={styles.originalPrice}>{formattedPrice}</Text>
                  {discountPercent > 0 ? (
                    <View style={styles.inlineDiscountChip}>
                      <Text style={styles.inlineDiscountText}>-{discountPercent}%</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}
              <Text
                style={[
                  styles.finalPrice,
                  { color: isFree ? '#059669' : colors.textPrimary },
                ]}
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
                size={19}
                buttonSize={44}
              />
            ) : null}

            <TouchableOpacity
              activeOpacity={0.86}
              onPress={onNavigate}
              style={[
                styles.ctaButtonShadow,
                {
                  shadowColor: isOwned ? '#059669' : '#2B35CE',
                },
              ]}
            >
              <View style={styles.ctaButton}>
                <View style={StyleSheet.absoluteFill} pointerEvents="none">
                  <Svg width="100%" height="100%">
                    <Defs>
                      <LinearGradient id={ctaGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <Stop offset="0%" stopColor={isOwned ? '#059669' : '#2B35CE'} />
                        <Stop offset="100%" stopColor={isOwned ? '#10B981' : '#4F46E5'} />
                      </LinearGradient>
                    </Defs>
                    <Rect width="100%" height="100%" fill={`url(#${ctaGradId})`} />
                  </Svg>
                </View>

                <Text style={styles.ctaLabel}>{ctaLabel}</Text>
                <View style={styles.ctaIconBadge}>
                  {isOwned ? (
                    <Play size={11} color="#ffffff" fill="#ffffff" />
                  ) : (
                    <ArrowRight size={13} color="#ffffff" strokeWidth={2.6} />
                  )}
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </AnimatedPressable>
  )
}

const styles = StyleSheet.create({
  cardShadow: {
    borderRadius: 24,
    borderWidth: 1,
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.07,
    shadowRadius: 16,
    elevation: 4,
  },
  cardInner: {
    borderRadius: 23,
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
    backgroundColor: '#1E1B4B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topOverlay: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bestsellerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  bestsellerText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  discountOverlayBadge: {
    backgroundColor: '#F43F5E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  discountOverlayText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#ffffff',
  },
  heartOverlayBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  heartOverlayBtnIdle: {
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    borderColor: 'rgba(255, 255, 255, 0.34)',
  },
  heartOverlayBtnLiked: {
    backgroundColor: 'rgba(255, 241, 245, 0.94)',
    borderColor: 'rgba(255, 59, 92, 0.45)',
    shadowColor: '#F43F5E',
    shadowOpacity: 0.4,
  },
  bottomOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  glassPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#ffffff',
  },
  categoryOverlayText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
  },
  skillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  skillTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  skillTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '900',
    lineHeight: 23,
    letterSpacing: -0.2,
    marginBottom: 6,
  },
  description: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  ratingValue: {
    fontSize: 11.5,
    fontWeight: '900',
  },
  ratingCount: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderTopWidth: 1,
    gap: 10,
  },
  ownedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  ownedText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#059669',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  priceBlock: {
    flexShrink: 1,
  },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  originalPrice: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  inlineDiscountChip: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  inlineDiscountText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#E11D48',
  },
  finalPrice: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ctaButtonShadow: {
    borderRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  ctaButton: {
    height: 44,
    paddingLeft: 16,
    paddingRight: 10,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  ctaLabel: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.1,
  },
  ctaIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
})
