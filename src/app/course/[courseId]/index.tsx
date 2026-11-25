// Màn hình chi tiết khóa học và thanh toán trực tiếp cho ứng dụng di động
import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Image,
  Clipboard,
} from 'react-native'
import { useLocalSearchParams, useRouter, type Href } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  ArrowLeft,
  BookOpen,
  Star,
  Users,
  Award,
  Play,
  CheckCircle2,
  Lock,
  ChevronDown,
  ChevronUp,
  Clock,
  Zap,
  Calendar,
  ChevronRight,
  ShoppingCart,
  ArrowRight,
  User,
  Sparkles,
  QrCode,
  Copy,
  Check,
} from 'lucide-react-native'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useUserEnrollments,
} from '@/features/courses/hooks/use.courses.query'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { getQueryClient } from '@/config/query.config'
import {
  courseService,
  type CourseReviewItem,
  type CourseStudySchedule,
} from '@/features/courses/services/course.service'
import {
  subscriptionService,
  type PaymentOrderResponse,
} from '@/features/upgrade/services/subscription.service'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { useQueryClient } from '@tanstack/react-query'
import { cartService } from '@/features/cart/services/cart.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { Lesson, CourseModule } from '@/types/api.types'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { AppModal } from '@/components/ui/modal/app.modal'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function CourseDetailScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string }>()
  const courseId = params.courseId || ''
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)

  const queryClient = useQueryClient()
  const { data: course, isLoading, isError, refetch } = useCourseDetailQuery(courseId)
  const { data: cartData } = useCartQuery(Boolean(isAuthenticated))
  const isInCart = Boolean(courseId && cartData?.items?.some((item) => item.course_id === courseId))
  const { isInWishlist, toggleWishlist } = useWishlist()
  const isWishlisted = isInWishlist(courseId)

  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)

  const { data: enrollmentStatusRes } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
  )

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollSuccess, setEnrollSuccess] = useState(false)
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())

  const isEnrolled =
    isEnrolledInList ||
    Boolean(enrollmentStatusRes?.is_enrolled) ||
    enrollSuccess

  const [reviews, setReviews] = useState<CourseReviewItem[]>([])
  const [reviewModalVisible, setReviewModalVisible] = useState(false)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewContent, setReviewContent] = useState('')
  const [submittingReview, setSubmittingReview] = useState(false)

  const [schedule, setSchedule] = useState<CourseStudySchedule | null>(null)
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false)
  const [isReminderEnabled, setIsReminderEnabled] = useState(true)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [selectedDays, setSelectedDays] = useState<string[]>(['T2', 'T4', 'T6'])
  const [isSavingSchedule, setIsSavingSchedule] = useState(false)

  const dayLabelMap: Record<string, string> = useMemo(() => ({
    mon: t('common.days.mon'),
    tue: t('common.days.tue'),
    wed: t('common.days.wed'),
    thu: t('common.days.thu'),
    fri: t('common.days.fri'),
    sat: t('common.days.sat'),
    sun: t('common.days.sun'),
    T2: t('common.days.mon'),
    T3: t('common.days.tue'),
    T4: t('common.days.wed'),
    T5: t('common.days.thu'),
    T6: t('common.days.fri'),
    T7: t('common.days.sat'),
    CN: t('common.days.sun'),
  }), [t])

  useEffect(() => {
    if (courseId) {
      courseService.getCourseReviews(courseId).then((res) => {
        if (res?.reviews) setReviews(res.reviews)
      }).catch(() => {})

      courseService.getCourseProgressDetail(courseId).then((res) => {
        if (res?.completed_lesson_ids) {
          setCompletedLessons(new Set(res.completed_lesson_ids))
        }
      }).catch(() => {})

      courseService.getCourseSchedule(courseId).then((res) => {
        if (res?.schedule) {
          setSchedule(res.schedule)
          setIsReminderEnabled(res.schedule.is_reminder_enabled)
          setReminderTime(res.schedule.reminder_time || '20:00')
          if (res.schedule.reminder_days) {
            setSelectedDays(res.schedule.reminder_days)
          }
        }
      }).catch(() => {})
    }
  }, [courseId])

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }))
  }

  const [paymentOrder, setPaymentOrder] = useState<PaymentOrderResponse | null>(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [isPaid, setIsPaid] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const paymentPollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (paymentOrder && !isPaid) {
      paymentPollRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(paymentOrder.order_code)
          if (statusRes.status === 'PAID') {
            setIsPaid(true)
            if (paymentPollRef.current) clearInterval(paymentPollRef.current)
            setEnrollSuccess(true)
            const qc = getQueryClient()
            qc.invalidateQueries({ queryKey: courseKeys.enrollments() })
            qc.invalidateQueries({ queryKey: courseKeys.enrollmentStatus(courseId) })
            qc.invalidateQueries({ queryKey: courseKeys.detail(courseId) })
          }
        } catch {}
      }, 3000)
    }

    return () => {
      if (paymentPollRef.current) clearInterval(paymentPollRef.current)
    }
  }, [paymentOrder, isPaid, courseId])

  const handleCopyText = (text: string, field: string) => {
    if (!text) return
    Clipboard.setString(text)
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleEnroll = async () => {
    if (!courseId) return
    setIsEnrolling(true)
    try {
      await courseService.enrollCourse(courseId)
      setEnrollSuccess(true)
      const qc = getQueryClient()
      qc.invalidateQueries({ queryKey: courseKeys.enrollments() })
      qc.invalidateQueries({ queryKey: courseKeys.enrollmentStatus(courseId) })
    } catch {
    } finally {
      setIsEnrolling(false)
    }
  }

  const proceedToPurchase = async () => {
    if (!course || !courseId) return
    try {
      setIsProcessingPayment(true)
      const amount = course.discount_price || course.price || 0
      const order = await subscriptionService.createPaymentOrder({
        order_type: 'COURSE',
        course_ids: [courseId],
        amount,
        billing_cycle: 'ONCE',
      })
      setPaymentOrder(order)
    } catch {
      showAlert({
        title: t('courseDetail.paymentErrorTitle'),
        message: t('courseDetail.paymentErrorMsg'),
        type: 'error',
      })
    } finally {
      setIsProcessingPayment(false)
    }
  }

  const handleBuyNow = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login')
      return
    }
    if (!course || !courseId) return

    if (isFree) {
      handleEnroll()
      return
    }

    const hasPlacementScore = Boolean(
      (user?.placement_test_score && Number(user.placement_test_score) > 0) ||
      (user?.current_estimated_score && Number(user.current_estimated_score) > 0) ||
      (user?.target_toeic_score && Number(user.target_toeic_score) > 0) ||
      user?.placement_tested_at
    )

    if (!hasPlacementScore) {
      setShowPlacementPromptModal(true)
      return
    }

    proceedToPurchase()
  }

  const closePaymentModal = () => {
    if (paymentPollRef.current) clearInterval(paymentPollRef.current)
    setPaymentOrder(null)
    setIsPaid(false)
    setCopiedField(null)
  }

  const handleOpenLesson = (lesson: Lesson, moduleId: string) => {
    const lesId = lesson._id
    router.push({
      pathname: '/course/[courseId]/learn',
      params: { courseId, lessonId: lesId, moduleId },
    })
  }

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      router.push('/(auth)/login')
      return
    }

    if (isInCart) {
      showConfirm({
        title: t('courseDetail.inCartTitle', { defaultValue: 'Khóa học đã có trong giỏ' }),
        message: t('courseDetail.alreadyInCart', { defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn. Bạn có muốn xem giỏ hàng ngay không?' }),
        confirmText: t('courseDetail.viewCart'),
        cancelText: t('courseDetail.stay'),
        onConfirm: () => router.push('/cart'),
      })
      return
    }

    try {
      await cartService.addToCart(courseId)
      await queryClient.invalidateQueries({ queryKey: cartKeys.all })
      showConfirm({
        title: t('common.success'),
        message: t('courseDetail.addedToCart'),
        confirmText: t('courseDetail.viewCart'),
        cancelText: t('courseDetail.stay'),
        onConfirm: () => router.push('/cart'),
      })
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : ''
      const isAlreadyInCart =
        msg.toLowerCase().includes('đã có trong giỏ') ||
        msg.toLowerCase().includes('already in cart') ||
        msg.toLowerCase().includes('conflict')

      if (isAlreadyInCart) {
        await queryClient.invalidateQueries({ queryKey: cartKeys.all })
        showConfirm({
          title: t('courseDetail.inCartTitle', { defaultValue: 'Khóa học đã có trong giỏ' }),
          message: t('courseDetail.alreadyInCart', { defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn. Bạn có muốn xem giỏ hàng ngay không?' }),
          confirmText: t('courseDetail.viewCart'),
          cancelText: t('courseDetail.stay'),
          onConfirm: () => router.push('/cart'),
        })
      } else {
        showAlert({
          title: t('common.error'),
          message: msg || t('courseDetail.cannotAddToCart'),
          type: 'error',
        })
      }
    }
  }

  const handleSaveSchedule = async () => {
    setIsSavingSchedule(true)
    try {
      const res = await courseService.updateCourseSchedule(courseId, {
        is_reminder_enabled: isReminderEnabled,
        reminder_time: reminderTime,
        reminder_days: selectedDays,
      })
      if (res?.schedule) setSchedule(res.schedule)
      setScheduleModalVisible(false)
      showToast({
        type: 'success',
        title: t('common.success'),
        message: t('courseDetail.savedSchedule'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('courseDetail.cannotSaveSchedule'),
        type: 'error',
      })
    } finally {
      setIsSavingSchedule(false)
    }
  }

  const handleSubmitReview = async () => {
    if (!reviewContent.trim()) return
    setSubmittingReview(true)
    try {
      const res = await courseService.createCourseReview(courseId, {
        rating: reviewRating,
        content: reviewContent.trim(),
      })
      if (res?.review) {
        setReviews((prev) => [res.review, ...prev])
      }
      setReviewModalVisible(false)
      setReviewContent('')
      showToast({
        type: 'success',
        title: t('courseDetail.thankYou'),
        message: t('courseDetail.reviewSubmitted'),
      })
    } catch {
    } finally {
      setSubmittingReview(false)
    }
  }

  const modules: CourseModule[] = course?.curriculum || course?.modules || []
  const isFree = !course?.price || course.price === 0
  const formattedPrice = course?.price ? (i18n.language === 'en' ? `${(course.price / 25000).toFixed(0)} USD` : course.price.toLocaleString('vi-VN') + ' ' + t('common.currency')) : t('courses.freeCourse')
  const hasAccess = isEnrolled || isFree

  const firstAvailableLesson = useMemo(() => {
    for (const mod of modules) {
      const modId = mod._id
      for (const les of mod.lessons || []) {
        if (hasAccess || les.is_free_preview) {
          return { lesson: les, moduleId: modId }
        }
      }
    }
    const firstMod = modules[0]
    if (firstMod && firstMod.lessons && firstMod.lessons.length > 0) {
      return { lesson: firstMod.lessons[0], moduleId: firstMod._id }
    }
    return null
  }, [modules, isEnrolled, isFree])

  const handleWatchPreviewVideo = () => {
    if (firstAvailableLesson) {
      handleOpenLesson(firstAvailableLesson.lesson, firstAvailableLesson.moduleId)
    } else {
      router.push({
        pathname: '/course/[courseId]/learn',
        params: { courseId },
      })
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-6">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs font-medium text-textSecondary mt-3">{t('courseDetail.loadingCourse')}</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-6">
          <Text className="text-base font-bold text-error mb-2">{t('courseDetail.cannotLoadCourse')}</Text>
          <TouchableOpacity className="bg-primary px-5 py-2.5 rounded-xl shadow-xs" onPress={() => refetch()}>
            <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 py-3 bg-surface border-b border-border shadow-xs">
        <TouchableOpacity
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-borderLight shadow-xs"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text className="text-sm font-extrabold text-textPrimary flex-1 text-center mx-3" numberOfLines={1}>
          {course.title}
        </Text>
        <AnimatedHeartButton
          isLiked={isWishlisted}
          onPress={() => toggleWishlist(courseId)}
          size={18}
          activeColor={theme.colors.error}
          inactiveColor={theme.colors.textSecondary}
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-borderLight shadow-xs"
        />
      </View>

      <ScrollView contentContainerClassName="px-5 pt-4 pb-[110px]" showsVerticalScrollIndicator={false}>
        {isEnrolled && <TouchableOpacity accessibilityRole="button" onPress={() => router.push(`/course/${courseId}/progress` as Href)} className="mb-4 rounded-2xl bg-primary p-4"><Text className="text-center font-bold text-white">{t('courseProgress.progressAndEstimatedToeic')}</Text></TouchableOpacity>}

        <TouchableOpacity
          className="relative w-full h-48 rounded-3xl overflow-hidden mb-4 bg-slate-950 justify-between p-4 shadow-md border border-border/60"
          activeOpacity={0.9}
          onPress={handleWatchPreviewVideo}
        >
          {course.thumbnail_url ? (
            <Image
              source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }}
              resizeMode="cover"
            />
          ) : null}
          <View className="absolute inset-0 bg-black/45" />

          <View className="flex-row items-center justify-between z-10">
            <View className="bg-black/60 px-3 py-1 rounded-full border border-white/20">
              <Text className="text-[10px] font-black text-white uppercase tracking-wider">
                {course.category || 'TOEIC'}
              </Text>
            </View>
            <View className="bg-primary px-2.5 py-1 rounded-full flex-row items-center gap-1 shadow-xs">
              <Sparkles size={11} color="#ffffff" />
              <Text className="text-[10px] font-black text-white">
                {isEnrolled ? t('courseDetail.studying') : t('courseDetail.tryFree')}
              </Text>
            </View>
          </View>

          <View className="items-center justify-center z-10 my-auto">
            <View className="w-14 h-14 rounded-full bg-white/90 items-center justify-center shadow-lg border-2 border-white">
              <Play size={24} color={theme.colors.primary} style={{ marginLeft: 3 }} />
            </View>
            <Text className="text-white text-xs font-black mt-2 tracking-wide shadow-sm">
              {isEnrolled ? t('courseDetail.continueWatching') : t('courseDetail.tapToWatchTrial')}
            </Text>
          </View>

          <View className="flex-row items-center justify-between z-10">
            <Text className="text-white/80 text-[11px] font-medium">
              {t('courseDetail.standardLessons', { count: course.total_lessons || modules.length })}
            </Text>
            <View className="bg-black/60 px-2.5 py-0.5 rounded-full border border-white/10">
              <Text className="text-white text-[10px] font-bold">{t('courseDetail.etsStandard')}</Text>
            </View>
          </View>
        </TouchableOpacity>

        <View className="bg-surface rounded-3xl p-5 border border-border mb-4 shadow-sm">
          <View className="flex-row items-center gap-2 mb-2.5">
            <View className="bg-primarySoft px-2.5 py-1 rounded-lg">
              <Text className="text-primary text-[11px] font-extrabold">{course.category || 'TOEIC'}</Text>
            </View>
            {course.target_score ? (
              <View className="flex-row items-center gap-1 bg-primarySoft border border-primary/20 px-2 py-0.5 rounded-full">
                <Award size={12} color={theme.colors.primary} />
                <Text className="text-primary text-[10px] font-bold">{t('courseDetail.targetGoal', { score: course.target_score })}</Text>
              </View>
            ) : null}
          </View>

          <Text className="text-lg font-extrabold text-textPrimary mb-1.5 leading-6">{course.title}</Text>
          <Text className="text-xs text-textSecondary leading-5 mb-4">
            {course.description || t('courseDetail.courseDefaultDesc')}
          </Text>

          <View className="flex-row items-center gap-3 mb-3.5">
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-md">
              <Star size={13} color={theme.colors.warning} fill={theme.colors.warning} />
              <Text className="text-xs font-bold text-textPrimary">{course.rating_avg || 5}</Text>
              <Text className="text-[10px] text-textTertiary">({course.rating_count || 0})</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-md">
              <BookOpen size={13} color={theme.colors.primary} />
              <Text className="text-xs font-medium text-textSecondary">{course.total_lessons} {t('courseDetail.lessons')}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-md">
              <Users size={13} color={theme.colors.textSecondary} />
              <Text className="text-xs font-medium text-textSecondary">{course.students_count || 0} {t('courseDetail.students')}</Text>
            </View>
          </View>

          {course.instructor_name || course.author_name ? (
            <View className="flex-row items-center gap-1.5 pt-3 border-t border-surfaceSubtle">
              <User size={13} color={theme.colors.textTertiary} />
              <Text className="text-xs text-textTertiary">
                {t('courseDetail.instructor')} <Text className="text-textPrimary font-bold">{course.instructor_name || course.author_name}</Text>
              </Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          className={`flex-row items-center bg-surface border rounded-3xl p-4 mb-4 gap-3 shadow-xs ${
            hasAccess ? 'border-primary' : 'border-border'
          }`}
          activeOpacity={0.88}
          onPress={() => {
            if (hasAccess) {
              const hasFinalQuestions = Boolean(
                (Array.isArray(course?.final_test_questions) && course.final_test_questions.length > 0) ||
                ((course?.curriculum || course?.modules || []).some((m) =>
                  (m.lessons || []).some((l: Lesson) => Array.isArray(l.questions) && l.questions.length > 0)
                ))
              )
              if (!hasFinalQuestions) {
                showAlert({
                  title: t('courseDetail.examUpdatingTitle'),
                  message: t('courseDetail.exitExamUpdatingMsg'),
                  type: 'info',
                })
                return
              }
              router.push({
                pathname: '/course/[courseId]/exam',
                params: { courseId, type: 'final-test' },
              })
            } else {
              showConfirm({
                title: t('courseDetail.paidCourseTitle'),
                message: t('courseDetail.exitExamPaidMsg'),
                confirmText: t('courseDetail.buyNow'),
                cancelText: t('courseDetail.close'),
                onConfirm: handleBuyNow,
              })
            }
          }}
        >
          <View
            className={`w-12 h-12 rounded-2xl items-center justify-center border ${
              hasAccess
                ? 'bg-primarySoft border-[#ccfbf1]'
                : 'bg-surfaceSubtle border-borderLight'
            }`}
          >
            <Award size={24} color={hasAccess ? theme.colors.primary : theme.colors.textDisabled} />
          </View>
          <View className="flex-1 mr-2">
            <Text
              className={`text-sm font-extrabold ${
                hasAccess ? 'text-primary' : 'text-textPrimary'
              }`}
            >
              {t('courseDetail.exitExamTitle')}
            </Text>
            <Text className="text-xs text-textSecondary mt-0.5 leading-4">
              {t('courseDetail.exitExamDesc')}
            </Text>
          </View>
          {hasAccess ? (
            <View className="bg-primary px-3 py-1.5 rounded-xl shadow-xs">
              <Text className="text-xs font-bold text-white">{t('courseDetail.enterExam')}</Text>
            </View>
          ) : (
            <View className="bg-surfaceSubtle px-2.5 py-1.5 rounded-xl border border-borderLight flex-row items-center gap-1">
              <Lock size={12} color={theme.colors.textDisabled} />
              <Text className="text-xs font-bold text-textDisabled">{t('courseDetail.locked')}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-surface rounded-3xl p-4 border border-border flex-row items-center justify-between mb-5 shadow-xs"
          activeOpacity={0.8}
          onPress={() => setScheduleModalVisible(true)}
        >
          <View className="flex-row items-center gap-3 flex-1 mr-2">
            <View className="w-11 h-11 rounded-2xl bg-successSoft items-center justify-center border border-success/30">
              <Calendar size={20} color={theme.colors.success} />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-extrabold text-textPrimary">{t('courseDetail.smartSchedule')}</Text>
              <Text className="text-xs text-textTertiary mt-0.5" numberOfLines={1}>
                {schedule?.is_reminder_enabled
                  ? t('courseDetail.remindAt', { time: schedule.reminder_time, days: schedule.reminder_days?.map(d => dayLabelMap[d] || d).join(', ') })
                  : t('courseDetail.setupSchedulePrompt')}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary">{t('courseDetail.syllabusChapters', { count: modules.length })}</Text>
        </View>

        {modules.map((module, mIdx) => {
          const modKey = module._id
          const isExpanded = expandedModules[modKey] !== false
          const lessons: Lesson[] = module.lessons || []

          return (
            <View key={modKey} className="bg-surface rounded-3xl border border-border mb-3 overflow-hidden shadow-xs">
              <TouchableOpacity
                className="flex-row items-center justify-between p-4"
                activeOpacity={0.8}
                onPress={() => toggleModule(modKey)}
              >
                <View className="flex-1 mr-2">
                  <View className="bg-primarySoft self-start px-2 py-0.5 rounded-md mb-1">
                    <Text className="text-[10px] font-bold text-primary">{t('courseDetail.chapterIndex', { index: mIdx + 1 })}</Text>
                  </View>
                  <Text className="text-sm font-extrabold text-textPrimary" numberOfLines={1}>
                    {module.title}
                  </Text>
                </View>
                {isExpanded ? (
                  <ChevronUp size={18} color={theme.colors.textTertiary} />
                ) : (
                  <ChevronDown size={18} color={theme.colors.textTertiary} />
                )}
              </TouchableOpacity>

              {isExpanded && (
                <View className="border-t border-surfaceSubtle bg-surfaceSubtle/40">
                  <TouchableOpacity
                    className="flex-row items-center p-3 bg-warningSoft gap-2.5 border-b border-borderLight"
                    activeOpacity={0.8}
                    onPress={() => {
                      if (hasAccess) {
                        const hasChallengeQuestions = Boolean(
                          (Array.isArray(module.challenge_questions) && module.challenge_questions.length > 0) ||
                          (lessons.some((l: Lesson) => Array.isArray(l.questions) && l.questions.length > 0))
                        )
                        if (!hasChallengeQuestions) {
                          showAlert({
                            title: t('courseDetail.challengeUpdatingTitle'),
                            message: t('courseDetail.challengeUpdatingMsg'),
                            type: 'info',
                          })
                          return
                        }
                        router.push({
                          pathname: '/course/[courseId]/exam',
                          params: { courseId, moduleId: modKey, type: 'challenge' },
                        })
                      } else {
                        showConfirm({
                          title: t('courseDetail.paidCourseTitle'),
                          message: t('courseDetail.challengePaidMsg'),
                          confirmText: t('courseDetail.buyNow'),
                          cancelText: t('courseDetail.close'),
                          onConfirm: handleBuyNow,
                        })
                      }
                    }}
                  >
                    <Zap size={15} color={theme.colors.warning} />
                    <Text className="text-xs font-bold text-warning flex-1">{t('courseDetail.takeChallenge')}</Text>
                    {hasAccess ? (
                      <ArrowRight size={13} color={theme.colors.warning} />
                    ) : (
                      <Lock size={13} color={theme.colors.warning} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="flex-row items-center p-3 bg-primarySoft gap-2.5 border-b border-borderLight"
                    activeOpacity={0.8}
                    onPress={() => {
                      if (hasAccess) {
                        const hasPostMiniQuestions = Boolean(
                          (Array.isArray(module.post_mini_questions) && module.post_mini_questions.length > 0) ||
                          (lessons.some((l: Lesson) => Array.isArray(l.questions) && l.questions.length > 0))
                        )
                        if (!hasPostMiniQuestions) {
                          showAlert({
                            title: t('courseDetail.postMiniTestUpdatingTitle'),
                            message: t('courseDetail.postMiniTestUpdatingMsg'),
                            type: 'info',
                          })
                          return
                        }
                        router.push({
                          pathname: '/course/[courseId]/exam',
                          params: { courseId, moduleId: modKey, type: 'post-mini' },
                        })
                      } else {
                        showConfirm({
                          title: t('courseDetail.paidCourseTitle'),
                          message: t('courseDetail.postMiniTestPaidMsg'),
                          confirmText: t('courseDetail.buyNow'),
                          cancelText: t('courseDetail.close'),
                          onConfirm: handleBuyNow,
                        })
                      }
                    }}
                  >
                    <Award size={15} color={theme.colors.primary} />
                    <Text className="text-xs font-bold text-primary flex-1">{t('courseDetail.takePostMiniTest')}</Text>
                    {hasAccess ? (
                      <ArrowRight size={13} color={theme.colors.primary} />
                    ) : (
                      <Lock size={13} color={theme.colors.primary} />
                    )}
                  </TouchableOpacity>

                  {lessons.map((lesson, lIdx) => {
                    const lesKey = lesson._id
                    const isDone = completedLessons.has(lesKey)

                    return (
                      <TouchableOpacity
                        key={lesKey}
                        className="flex-row items-center p-3.5 border-b border-borderLight gap-3 bg-white"
                        activeOpacity={0.7}
                        onPress={() => {
                          if (hasAccess || lesson.is_free_preview) {
                            handleOpenLesson(lesson, modKey)
                          } else {
                            showConfirm({
                              title: t('courseDetail.paidCourseTitle'),
                              message: t('courseDetail.unlockAllLessonsPrompt'),
                              confirmText: t('courseDetail.buyNow'),
                              cancelText: t('courseDetail.close'),
                              onConfirm: handleBuyNow,
                            })
                          }
                        }}
                      >
                        <View className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-borderLight">
                          {isDone ? (
                            <CheckCircle2 size={16} color={theme.colors.success} />
                          ) : lesson.is_free_preview || isEnrolled ? (
                            <Play size={13} color={theme.colors.primary} />
                          ) : (
                            <Lock size={13} color={theme.colors.textDisabled} />
                          )}
                        </View>
                        <View className="flex-1">
                          <Text className="text-xs font-bold text-textPrimary leading-4" numberOfLines={1}>
                            {lIdx + 1}. {lesson.title}
                          </Text>
                          <View className="flex-row items-center gap-2 mt-1">
                            <View className="flex-row items-center gap-1">
                              <Clock size={11} color={theme.colors.textTertiary} />
                              <Text className="text-[10px] text-textTertiary">
                                {t('courseDetail.minutesUnit', { count: Math.round((lesson.duration_seconds || 600) / 60) })}
                              </Text>
                            </View>
                            {lesson.is_free_preview && (
                              <View className="bg-primarySoft px-1.5 py-0.5 rounded">
                                <Text className="text-[9px] font-bold text-primary">{t('courses.trialLesson')}</Text>
                              </View>
                            )}
                            {isDone && (
                              <View className="bg-successSoft px-1.5 py-0.5 rounded">
                                <Text className="text-[9px] font-bold text-success">{t('courseDetail.completedBadge')}</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    )
                  })}
                </View>
              )}
            </View>
          )
        })}

        <View className="flex-row justify-between items-center mb-2.5 mt-3">
          <Text className="text-base font-extrabold text-textPrimary">{t('courseDetail.studentReviews', { count: reviews.length })}</Text>
          <TouchableOpacity onPress={() => setReviewModalVisible(true)}>
            <Text className="text-xs font-bold text-primary">+ {t('courseDetail.writeReview')}</Text>
          </TouchableOpacity>
        </View>

        {reviews.length > 0 ? (
          reviews.slice(0, 3).map((rev) => (
            <View key={rev._id} className="bg-surface rounded-2xl p-4 border border-border mb-2.5 shadow-xs">
              <View className="flex-row justify-between items-center mb-1">
                <Text className="text-xs font-bold text-textPrimary">{rev.user_name}</Text>
                <View className="flex-row items-center gap-1">
                  <Star size={12} color="#f59e0b" fill="#f59e0b" />
                  <Text className="text-xs font-bold text-textPrimary">{rev.rating}</Text>
                </View>
              </View>
              <Text className="text-xs text-textSecondary leading-4">{rev.content}</Text>
            </View>
          ))
        ) : (
          <Text className="text-xs text-textTertiary italic my-2 text-center">{t('courseDetail.firstToReview')}</Text>
        )}
      </ScrollView>

      <View 
        className="absolute bottom-0 left-0 right-0 bg-surface border-t border-border px-5 pt-3.5 flex-row items-center justify-between shadow-lg"
        style={{ paddingBottom: Math.max(insets.bottom, 16) }}
      >
        <View className="flex-1 mr-2">
          <Text className="text-[10px] font-medium text-textTertiary">
            {isEnrolled ? t('courseDetail.learningStatus') : t('courseDetail.tuitionFee')}
          </Text>
          <Text className={`text-base font-black ${isEnrolled ? 'text-success' : isFree ? 'text-success' : 'text-primary'}`}>
            {isEnrolled ? t('courseDetail.alreadyOwned') : formattedPrice}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          {!isFree && !isEnrolled && (
            <TouchableOpacity
              className="bg-primarySoft px-3.5 py-2.5 rounded-2xl border border-primary/20 flex-row items-center gap-1.5 shadow-xs"
              onPress={handleWatchPreviewVideo}
              activeOpacity={0.8}
            >
              <Play size={13} color={theme.colors.primary} />
              <Text className="text-primary text-xs font-bold">{t('courseDetail.trialVideo')}</Text>
            </TouchableOpacity>
          )}
          {!isFree && !isEnrolled && (
            <TouchableOpacity
              className={`${
                isInCart ? 'bg-emerald-600 border-emerald-700' : 'bg-surfaceSubtle border-border'
              } px-3.5 py-2.5 rounded-2xl border flex-row items-center gap-1.5 shadow-xs`}
              onPress={handleAddToCart}
              activeOpacity={0.8}
            >
              <ShoppingCart size={15} color={isInCart ? '#ffffff' : theme.colors.textSecondary} />
              {isInCart ? (
                <Text className="text-white text-xs font-bold">{t('courses.inCart', { defaultValue: 'Đã trong giỏ' })}</Text>
              ) : null}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            className={`bg-primary px-5 py-2.5 rounded-2xl shadow-xs ${isEnrolling || isProcessingPayment ? 'opacity-70' : ''}`}
            onPress={() => {
              if (isEnrolled) {
                handleWatchPreviewVideo()
              } else if (!isFree) {
                handleBuyNow()
              } else {
                handleEnroll()
              }
            }}
            disabled={isEnrolling || isProcessingPayment}
            activeOpacity={0.85}
          >
            {isEnrolling || isProcessingPayment ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text className="text-primaryForeground text-xs font-bold">
                {isEnrolled ? t('courseDetail.continueLearning') : isFree ? t('courseDetail.enrollFree') : t('courseDetail.buyNow')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <AppModal
        visible={reviewModalVisible}
        onClose={() => setReviewModalVisible(false)}
        title={t("courseDetail.reviewModalTitle")}
        icon={<Star size={18} color="#f59e0b" fill="#f59e0b" />}
      >
        <View className="flex-row justify-center gap-3 my-4">
          {[1, 2, 3, 4, 5].map((st) => (
            <TouchableOpacity key={st} onPress={() => setReviewRating(st)}>
              <Star
                size={28}
                color="#f59e0b"
                fill={st <= reviewRating ? '#f59e0b' : 'transparent'}
              />
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          className="bg-surfaceSubtle border border-border rounded-2xl p-4 h-[90px] text-xs text-textPrimary mb-4"
          placeholder={t("courseDetail.reviewPlaceholder")}
          placeholderTextColor={theme.colors.textDisabled}
          multiline
          numberOfLines={4}
          value={reviewContent}
          onChangeText={setReviewContent}
        />

        <TouchableOpacity
          className="bg-primary rounded-2xl py-3 items-center shadow-xs"
          onPress={handleSubmitReview}
          disabled={submittingReview}
          activeOpacity={0.85}
        >
          {submittingReview ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-primaryForeground text-xs font-bold">{t('courseDetail.submitReview')}</Text>
          )}
        </TouchableOpacity>
      </AppModal>

      <AppModal
        visible={scheduleModalVisible}
        onClose={() => setScheduleModalVisible(false)}
        title={t("courseDetail.scheduleModalTitle")}
        icon={<Calendar size={18} color={theme.colors.primary} />}
      >
        <TouchableOpacity
          onPress={() => setIsReminderEnabled(!isReminderEnabled)}
          className="flex-row justify-between items-center bg-surfaceSubtle p-3.5 rounded-2xl mb-4 border border-border mt-2"
        >
          <Text className="text-xs font-bold text-textPrimary">{t('courseDetail.enableNotification')}</Text>
          <View
            className={`w-5 h-5 rounded-md items-center justify-center ${
              isReminderEnabled ? 'bg-primary' : 'bg-surface border border-border'
            }`}
          >
            {isReminderEnabled && <CheckCircle2 size={16} color="#fff" />}
          </View>
        </TouchableOpacity>

        <Text className="text-xs font-bold text-textSecondary mb-1.5">{t('courseDetail.reminderTimeLabel')}</Text>
        <TextInput
          className="bg-surfaceSubtle border border-border rounded-2xl px-3.5 py-2.5 text-xs text-textPrimary mb-4 font-mono font-bold"
          placeholder={t('courseDetail.timePlaceholder')}
          placeholderTextColor={theme.colors.textDisabled}
          value={reminderTime}
          onChangeText={setReminderTime}
        />

        <Text className="text-xs font-bold text-textSecondary mb-2">{t('courseDetail.weekdaysLabel')}</Text>
        <View className="flex-row justify-between mb-5">
          {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => {
            const isSelected = selectedDays.includes(d)
            return (
              <TouchableOpacity
                key={d}
                onPress={() => {
                  setSelectedDays((prev) =>
                    isSelected ? prev.filter((x) => x !== d) : [...prev, d]
                  )
                }}
                className={`w-9 h-9 rounded-full items-center justify-center border ${
                  isSelected ? 'bg-primary border-primary shadow-xs' : 'bg-surfaceSubtle border-border'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {(dayLabelMap[d] || d)}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <TouchableOpacity
          className="bg-primary rounded-2xl py-3 items-center shadow-xs"
          onPress={handleSaveSchedule}
          disabled={isSavingSchedule}
          activeOpacity={0.85}
        >
          {isSavingSchedule ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-primaryForeground text-xs font-bold">{t('courseDetail.saveSchedule')}</Text>
          )}
        </TouchableOpacity>
      </AppModal>

      {paymentOrder ? (
        <AppModal
          visible={Boolean(paymentOrder)}
          onClose={closePaymentModal}
          title={t("courseDetail.vietQrTitle")}
          subtitle={t("courseDetail.vietQrSubtitle")}
          icon={<QrCode size={18} color={theme.colors.primary} />}
          maxWidth={380}
        >
          {isPaid ? (
            <View className="items-center py-5 gap-2">
              <View className="w-14 h-14 rounded-full bg-successSoft items-center justify-center mb-0.5 border border-success/30">
                <CheckCircle2 size={36} color={theme.colors.success} />
              </View>
              <Text className="text-base font-black text-success">{t('courseDetail.paymentSuccess')}</Text>
              <Text className="text-[11px] text-textSecondary text-center leading-4 max-w-[260px]">
                {t('courseDetail.courseActivatedSuccess')}
              </Text>
              <TouchableOpacity
                className="mt-3 bg-primary px-6 py-2.5 rounded-xl shadow-sm flex-row items-center gap-1.5"
                onPress={() => {
                  closePaymentModal()
                  handleWatchPreviewVideo()
                }}
                activeOpacity={0.85}
              >
                <Text className="text-primaryForeground text-xs font-bold">{t('courseDetail.studyNow')}</Text>
                <ArrowRight size={13} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center gap-2">
              <View className="w-full items-center bg-surfaceSubtle/60 rounded-xl p-2 border border-borderLight">
                <Text className="text-[10px] text-textSecondary font-medium text-center mb-1.5">
                  {t('courseDetail.scanQrInstruction')}
                </Text>
                <View className="bg-white p-1.5 rounded-xl shadow-sm border border-border/80 items-center justify-center">
                  {paymentOrder.qr_url ? (
                    <Image
                      source={{ uri: paymentOrder.qr_url }}
                      style={{ width: 145, height: 175 }}
                      resizeMode="contain"
                    />
                  ) : (
                    <View style={{ width: 145, height: 175 }} className="items-center justify-center">
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    </View>
                  )}
                </View>
              </View>

              <View className="w-full bg-surfaceSubtle rounded-xl p-2.5 border border-border/70 gap-1.5">
                <View className="pb-1.5 border-b border-borderLight/80">
                  <Text className="text-[9px] text-textTertiary font-semibold mb-0.5">{t('courseDetail.registeredCourse')}</Text>
                  <Text className="text-[11px] font-bold text-textPrimary leading-4" numberOfLines={2}>
                    {course?.title}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-[10px] text-textTertiary">{t('courseDetail.bankLabel')}</Text>
                  <Text className="text-[10px] font-bold text-textPrimary text-right flex-1 ml-2" numberOfLines={1}>
                    {paymentOrder.bank_info?.bank_name}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-[10px] text-textTertiary">{t('courseDetail.accountNumber')}</Text>
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-surface px-2 py-0.5 rounded-md border border-borderLight"
                    onPress={() => handleCopyText(paymentOrder.bank_info?.account_number || '', 'account')}
                    activeOpacity={0.7}
                  >
                    <Text className="text-[11px] font-black text-textPrimary font-mono">
                      {paymentOrder.bank_info?.account_number}
                    </Text>
                    {copiedField === 'account' ? (
                      <Check size={11} color={theme.colors.success} />
                    ) : (
                      <Copy size={11} color={theme.colors.textSecondary} />
                    )}
                  </TouchableOpacity>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-[10px] text-textTertiary">{t('courseDetail.accountHolder')}</Text>
                  <Text className="text-[10px] font-bold text-textPrimary uppercase text-right flex-1 ml-2" numberOfLines={1}>
                    {paymentOrder.bank_info?.account_name}
                  </Text>
                </View>

                <View className="flex-row justify-between items-center">
                  <Text className="text-[10px] text-textTertiary">{t('courseDetail.amountLabel')}</Text>
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20"
                    onPress={() => handleCopyText(String(paymentOrder.amount || 0), 'amount')}
                    activeOpacity={0.7}
                  >
                    <Text className="text-xs font-black text-primary">
                      {paymentOrder.amount?.toLocaleString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} {t('common.currency')}
                    </Text>
                    {copiedField === 'amount' ? (
                      <Check size={11} color={theme.colors.primary} />
                    ) : (
                      <Copy size={11} color={theme.colors.primary} />
                    )}
                  </TouchableOpacity>
                </View>

                <View className="flex-row justify-between items-center pt-1 border-t border-borderLight/80">
                  <View>
                    <Text className="text-[10px] text-textTertiary font-semibold">{t('courseDetail.transferNote')}</Text>
                    <Text className="text-[8px] text-error font-medium">{t('courseDetail.exactRequired')}</Text>
                  </View>
                  <TouchableOpacity
                    className="flex-row items-center gap-1 bg-warningSoft px-2 py-1 rounded-md border border-amber-200"
                    onPress={() => handleCopyText(paymentOrder.order_code || '', 'code')}
                    activeOpacity={0.7}
                  >
                    <Text className="text-[11px] font-black text-amber-800 font-mono">
                      {paymentOrder.order_code}
                    </Text>
                    {copiedField === 'code' ? (
                      <Check size={11} color={theme.colors.warning} />
                    ) : (
                      <Copy size={11} color={theme.colors.warning} />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View className="w-full flex-row items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-surfaceSubtle/40 border border-borderLight/60">
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text className="text-[10px] text-textSecondary font-medium text-center">
                  {t('courseDetail.autoActivated')}
                </Text>
              </View>
            </View>
          )}
        </AppModal>
      ) : null}
      <CoursePlacementPromptModal
        open={showPlacementPromptModal}
        onClose={() => setShowPlacementPromptModal(false)}
        onProceedPurchase={() => {
          setShowPlacementPromptModal(false)
          proceedToPurchase()
        }}
        courseTitle={course?.title}
        courseCategory={course?.category}
        courseSkills={course?.skills}
        courseTargetScore={course?.target_score}
      />
    </SafeAreaView>
  )
}
