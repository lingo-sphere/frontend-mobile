import { useQuery } from '@tanstack/react-query'
import { Linking } from 'react-native'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { RichTextContent } from '@/components/ui/rich.text.content'
// Màn hình chi tiết khóa học và thanh toán trực tiếp cho ứng dụng di động
import { courseEffectivePrice, courseRatingValue } from '@/features/courses/lib/course.display'
import {
  getChapterTestStatus,
  isChapterLocked,
  isFinalTestUnlocked,
  type ChapterTestStatus,
  type ModuleProgressLike,
} from '@/features/courses/lib/course.test.lock'
import { type RefObject, useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  type ViewInstance,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  StyleSheet,
  RefreshControl,
  Platform,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router'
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
  ArrowRight,
  User,
  Sparkles,
  QrCode,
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
import {
  checkPaymentOrderOnce,
  mergePaymentOrderStatus,
} from '@/features/upgrade/lib/payment.order'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useCartQuery } from '@/features/cart/hooks/use.cart.query'
import { useAddToCartWithFly } from '@/features/cart/hooks/use.add.to.cart.with.fly'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { Lesson, CourseModule } from '@/types/api.types'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { VietQrPaymentContent } from '@/features/upgrade/components/vietqr.payment.content'
import { AppModal } from '@/components/ui/modal/app.modal'
import { AnimatedHeartButton } from '@/components/ui/animated.heart.button'
import { AnimatedCartButton } from '@/components/ui/animated.cart.button'
import { AnimatedHeaderCartButton } from '@/components/ui/animated.header.cart.button'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import { uiLocale } from '@/i18n/ui.text'

export default function CourseDetailScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string }>()
  const courseId = params.courseId || ''
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const user = useAuthStore((s) => s.user)
  const [showPlacementPromptModal, setShowPlacementPromptModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [isScreenFocused, setIsScreenFocused] = useState(true)

  const { data: course, isLoading, isError, refetch } = useCourseDetailQuery(
    courseId,
    true,
    isScreenFocused ? 5000 : false,
  )
  const { data: cartData, refetch: refetchCart } = useCartQuery(Boolean(isAuthenticated))
  const { addToCartWithFly } = useAddToCartWithFly()
  const isInCart = Boolean(courseId && cartData?.items?.some((item) => item.course_id === courseId))
  const { isInWishlist, toggleWishlist } = useWishlist()
  const isWishlisted = isInWishlist(courseId)

  const { isEnrolled: checkIsEnrolledByList, refetch: refetchEnrollments } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)

  const { data: enrollmentStatusRes, refetch: refetchEnrollmentStatus } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
  )

  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({})
  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollSuccess, setEnrollSuccess] = useState(false)
  const isEnrolled =
    isEnrolledInList ||
    Boolean(enrollmentStatusRes?.is_enrolled) ||
    enrollSuccess

  const [detailTab, setDetailTab] = useState<'syllabus' | 'materials' | 'qna' | 'notes' | 'reviews'>('syllabus')
  const progressQuery = useQuery({
    queryKey: progressKeys.courseDetail(courseId),
    queryFn: () => courseService.getCourseProgressDetail(courseId),
    enabled: Boolean(courseId && isAuthenticated && isEnrolled),
    staleTime: 15 * 1000,
  })
  const refetchProgress = progressQuery.refetch
  useFocusEffect(useCallback(() => {
    setIsScreenFocused(true)
    void refetch()
    if (courseId && isAuthenticated && isEnrolled) void refetchProgress()
    return () => setIsScreenFocused(false)
  }, [courseId, isAuthenticated, isEnrolled, refetch, refetchProgress]))
  const reviewsQuery = useQuery({
    queryKey: ['course-reviews', courseId],
    queryFn: () => courseService.getCourseReviews(courseId),
    enabled: Boolean(courseId),
    staleTime: 30 * 1000,
  })
  const scheduleQuery = useQuery({
    queryKey: ['course-schedule', courseId],
    queryFn: () => courseService.getCourseSchedule(courseId),
    enabled: Boolean(courseId && isAuthenticated && isEnrolled),
    staleTime: 30 * 1000,
  })
  const qnaQuery = useQuery({
    queryKey: ['course-qna', courseId],
    queryFn: () => courseService.getCourseQnA(courseId),
    enabled: Boolean(courseId && detailTab === 'qna'),
    staleTime: 30 * 1000,
  })
  const notesQuery = useQuery({
    queryKey: courseKeys.notes(courseId),
    queryFn: () => courseService.getCourseNotes(courseId),
    enabled: Boolean(courseId && isAuthenticated && detailTab === 'notes'),
    staleTime: 30 * 1000,
  })

  const handleRefresh = useCallback(async () => {
    if (!courseId) return
    setRefreshing(true)
    try {
      const tasks: Promise<unknown>[] = [refetch(), reviewsQuery.refetch()]
      if (isAuthenticated) {
        tasks.push(refetchCart(), refetchEnrollments())
        if (isEnrolled) {
          tasks.push(progressQuery.refetch(), scheduleQuery.refetch())
        }
        if (!isEnrolledInList) {
          tasks.push(refetchEnrollmentStatus())
        }
      }
      if (detailTab === 'qna') {
        tasks.push(qnaQuery.refetch())
      }
      if (detailTab === 'notes' && isAuthenticated) {
        tasks.push(notesQuery.refetch())
      }
      await Promise.all(tasks)
    } finally {
      setRefreshing(false)
    }
  }, [
    courseId,
    isAuthenticated,
    isEnrolled,
    isEnrolledInList,
    detailTab,
    refetch,
    reviewsQuery,
    refetchCart,
    refetchEnrollments,
    refetchEnrollmentStatus,
    progressQuery,
    scheduleQuery,
    qnaQuery,
    notesQuery,
  ])

  const completedLessons = useMemo(
    () => new Set<string>(progressQuery.data?.completed_lesson_ids || []),
    [progressQuery.data?.completed_lesson_ids],
  )
  const modulesProgress: ModuleProgressLike[] | null = Array.isArray(progressQuery.data?.modules_progress)
    ? progressQuery.data.modules_progress
    : null
  const lockState =
    progressQuery.data?.lock_state || progressQuery.data?.course_progress?.lock_state || null
  const finalProgress = {
    score: progressQuery.data?.course_progress?.final_test_score,
    attempts: progressQuery.data?.course_progress?.final_test_attempts,
  }
  const reviews: CourseReviewItem[] = reviewsQuery.data?.reviews || []
  const ratingDistribution = reviewsQuery.data?.distribution || [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => Math.round(r.rating) === stars).length
    const percent = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0
    return { stars, count, percent }
  })
  // Mỗi tài khoản chỉ được đánh giá một khóa học một lần
  const hasReviewed = Boolean(
    user?.user_id && reviews.some((r) => r.user_id && String(r.user_id) === String(user.user_id)),
  )
  const setReviews = (_updater: CourseReviewItem[] | ((prev: CourseReviewItem[]) => CourseReviewItem[])) => {
    void reviewsQuery.refetch()
  }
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
    const sch = scheduleQuery.data?.schedule
    if (sch) {
      setSchedule(sch)
      setIsReminderEnabled(sch.is_reminder_enabled)
      setReminderTime(sch.reminder_time || '20:00')
      if (sch.reminder_days) {
        setSelectedDays(sch.reminder_days)
      }
    }
  }, [scheduleQuery.data])

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }))
  }

  const [paymentOrder, setPaymentOrder] = useState<PaymentOrderResponse | null>(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [isCheckingPayment, setIsCheckingPayment] = useState(false)
  const [isPaid, setIsPaid] = useState(false)
  const [isPaymentExpired, setIsPaymentExpired] = useState(false)
  const paymentPollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const finalizeDirectPurchase = () => {
    setIsPaid(true)
    if (paymentPollRef.current) clearInterval(paymentPollRef.current)
    setEnrollSuccess(true)
    const qc = getQueryClient()
    qc.invalidateQueries({ queryKey: courseKeys.enrollments() })
    qc.invalidateQueries({ queryKey: courseKeys.enrollmentStatus(courseId) })
    qc.invalidateQueries({ queryKey: courseKeys.detail(courseId) })
  }

  useEffect(() => {
    if (paymentOrder && !isPaid && !isPaymentExpired) {
      paymentPollRef.current = setInterval(async () => {
        try {
          const statusRes = await subscriptionService.getPaymentOrderStatus(paymentOrder.order_code)
          if (statusRes.status === 'PAID') {
            finalizeDirectPurchase()
          } else if (statusRes.status === 'UNDERPAID') {
            setPaymentOrder((prev) => mergePaymentOrderStatus(prev, statusRes))
          } else if (statusRes.status === 'EXPIRED' || statusRes.status === 'CANCELLED') {
            setIsPaymentExpired(true)
            if (paymentPollRef.current) clearInterval(paymentPollRef.current)
          }
        } catch {}
      }, 3000)
    }

    return () => {
      if (paymentPollRef.current) clearInterval(paymentPollRef.current)
    }
  }, [paymentOrder, isPaid, isPaymentExpired, courseId])

  const handleCheckDirectPaymentStatus = async () => {
    if (!paymentOrder || isCheckingPayment) return
    setIsCheckingPayment(true)
    try {
      await checkPaymentOrderOnce({
        order: paymentOrder,
        locale: i18n.language === 'en' ? 'en-US' : 'vi-VN',
        currencyLabel: t('common.currency'),
        translate: t,
        fetchStatus: (code) => subscriptionService.getPaymentOrderStatus(code),
        onPaid: finalizeDirectPurchase,
        onUpdateOrder: setPaymentOrder,
        onExpired: () => {
          setIsPaymentExpired(true)
          if (paymentPollRef.current) clearInterval(paymentPollRef.current)
        },
        onNotify: (toast) => showToast(toast),
      })
    } finally {
      setIsCheckingPayment(false)
    }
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
    } catch (error) {
      showToast({
        type: 'error',
        message: error instanceof Error && error.message ? error.message : t('courseDetail.enrollFailed'),
      })
    } finally {
      setIsEnrolling(false)
    }
  }

  const proceedToPurchase = async () => {
    if (!course || !courseId) return
    try {
      setIsProcessingPayment(true)
      setIsPaymentExpired(false)
      const amount = courseEffectivePrice(course).price
      const order = await subscriptionService.createPaymentOrder({
        order_type: 'COURSE',
        course_ids: [courseId],
        amount,
        billing_cycle: 'ONCE',
      })
      setPaymentOrder(order)
    } catch {
      showToast({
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
    setIsPaymentExpired(false)
  }

  const [newQnATitle, setNewQnATitle] = useState('')
  const [newQnABody, setNewQnABody] = useState('')
  const [isAskingQnA, setIsAskingQnA] = useState(false)

  const handleCreateQnA = async () => {
    const title = newQnATitle.trim()
    if (!title || isAskingQnA) return
    setIsAskingQnA(true)
    try {
      await courseService.createCourseQnA(courseId, { title, body: newQnABody.trim() || undefined })
      setNewQnATitle('')
      setNewQnABody('')
      await qnaQuery.refetch()
      showToast({ type: 'success', message: isVi ? 'Đã gửi câu hỏi' : 'Question posted' })
    } catch (err: unknown) {
      showToast({
        type: 'error',
        message: err instanceof Error ? err.message : isVi ? 'Không thể gửi câu hỏi' : 'Failed to post question',
      })
    } finally {
      setIsAskingQnA(false)
    }
  }

  // Ghi chú gắn với bài học + mốc thời gian video nên phải tạo trong màn hình học
  const handleOpenLearnTab = (tab: 'notes' | 'qna', lessonId?: string, timestamp?: number) => {
    router.push({
      pathname: '/course/[courseId]/learn',
      params: {
        courseId,
        tab,
        ...(lessonId ? { lessonId } : {}),
        ...(timestamp != null ? { t: String(Math.floor(timestamp)) } : {}),
      },
    })
  }

  const handleOpenLesson = (lesson: Lesson, moduleId: string) => {
    const lesId = lesson._id
    router.push({
      pathname: '/course/[courseId]/learn',
      params: { courseId, lessonId: lesId, moduleId },
    })
  }

  const handleAddToCart = async (sourceRef?: RefObject<ViewInstance | null>): Promise<boolean> => {
    return addToCartWithFly({
      courseId,
      thumbnailUrl: course?.thumbnail_url,
      sourceRef,
      isInCart,
      onRequireAuth: () => router.push('/(auth)/login'),
      onAlreadyInCart: () => {
        showConfirm({
          title: t('courseDetail.inCartTitle', { defaultValue: 'Khóa học đã có trong giỏ' }),
          message: t('courseDetail.alreadyInCart', { defaultValue: 'Khóa học này đã có trong giỏ hàng của bạn. Bạn có muốn xem giỏ hàng ngay không?' }),
          confirmText: t('courseDetail.viewCart'),
          cancelText: t('courseDetail.stay'),
          onConfirm: () => router.push('/cart'),
        })
      },
      onError: (msg) => {
        showToast({
          title: t('common.error'),
          message: msg || t('courseDetail.cannotAddToCart'),
          type: 'error',
        })
      },
    })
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
    } catch {
      showToast({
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
    if (hasReviewed) {
      showToast({ type: 'info', message: t('courseDetail.reviewAlreadySubmitted') })
      setReviewModalVisible(false)
      return
    }
    setSubmittingReview(true)
    try {
      const res = await courseService.createCourseReview(courseId, {
        rating: reviewRating,
        content: reviewContent.trim(),
      })
      if (res?.review) {
        setReviews((prev) => {
          const index = prev.findIndex((item) => item._id === res.review._id)
          if (index < 0) return [res.review, ...prev]
          const next = [...prev]
          next[index] = res.review
          return next
        })
      }
      setReviewModalVisible(false)
      setReviewContent('')
    } catch (error) {
      showToast({
        type: 'error',
        message: error instanceof Error && error.message ? error.message : t('courseDetail.reviewFailed'),
      })
    } finally {
      setSubmittingReview(false)
    }
  }

  const modules: CourseModule[] = course?.curriculum || course?.modules || []
  const finalUnlocked = isFinalTestUnlocked({
    isEnrolled,
    chapters: modules,
    progress: modulesProgress,
    finalTestScore: finalProgress.score,
    finalTestAttempts: finalProgress.attempts,
    completedLessonIds: completedLessons,
  })
  const effectivePrice = courseEffectivePrice(course ?? {})
  const formatMoney = (value: number) =>
    i18n.language === 'en'
      ? `${(value / 25000).toFixed(0)} USD`
      : value.toLocaleString(uiLocale()) + ' ' + t('common.currency')
  const formattedPrice = effectivePrice.isFree ? t('courses.freeCourse') : formatMoney(effectivePrice.price)
  const originalPriceLabel = effectivePrice.discounted ? formatMoney(effectivePrice.original) : ''
  const isFree = effectivePrice.isFree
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
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}>
      <View className="flex-row items-center justify-between px-5 py-3 bg-surface border-b border-border shadow-xs">
        <TouchableOpacity
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-borderLight shadow-xs"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text className="text-sm font-extrabold text-textPrimary flex-1 text-center mx-2" numberOfLines={1}>
          {course.title}
        </Text>
        <View className="flex-row items-center gap-2.5">
          <AnimatedHeartButton
            isLiked={isWishlisted}
            onPress={() => toggleWishlist(courseId)}
            size={18}
            activeColor="#F43F5E"
            inactiveColor={theme.colors.textSecondary}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              backgroundColor: isWishlisted ? '#FFF1F5' : theme.colors.surfaceSubtle,
              borderWidth: 1.2,
              borderColor: isWishlisted ? '#FECDD3' : theme.colors.borderLight,
              shadowColor: isWishlisted ? '#F43F5E' : '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: isWishlisted ? 0.18 : 0.06,
              shadowRadius: 6,
              elevation: 3,
            }}
          />
          <AnimatedHeaderCartButton
            count={cartData?.total_items || 0}
            onPress={() => router.push(isAuthenticated ? '/cart' : '/(auth)/login')}
            variant="elevated"
            iconSize={18}
            iconColor={theme.colors.primary}
            badgeColor={theme.colors.primary}
            accessibilityLabel={t('cart.title')}
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
            }}
          />
        </View>
      </View>

      <View className="flex-1 bg-background">
      <ScrollView
        contentContainerClassName="px-5 pt-4 pb-[110px]"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <TouchableOpacity
          className="relative w-full rounded-3xl overflow-hidden mb-4 bg-slate-950 shadow-md border border-border/60"
          style={{ aspectRatio: 16 / 9 }}
          activeOpacity={0.9}
          onPress={handleWatchPreviewVideo}
        >
          {course.thumbnail_url ? (
            <ExpoImage
              source={{ uri: resolveMediaUrl(course.thumbnail_url) }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
            />
          ) : null}
          <View style={StyleSheet.absoluteFill} className="bg-black/40" />

          <View style={StyleSheet.absoluteFill} className="justify-between p-4 z-10">
            <View className="flex-row items-center justify-between">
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

            <View className="items-center justify-center my-auto">
              <View className="w-14 h-14 rounded-full bg-white/90 items-center justify-center shadow-lg border-2 border-white">
                <Play size={24} color={theme.colors.primary} style={{ marginLeft: 3 }} />
              </View>
              <Text className="text-white text-xs font-black mt-2 tracking-wide shadow-sm">
                {isEnrolled ? t('courseDetail.continueWatching') : t('courseDetail.tapToWatchTrial')}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-white/80 text-[11px] font-medium">
                {t('courseDetail.standardLessons', { count: course.total_lessons || modules.length })}
              </Text>
              <View className="bg-black/60 px-2.5 py-0.5 rounded-full border border-white/10">
                <Text className="text-white text-[10px] font-bold">{t('courseDetail.etsStandard')}</Text>
              </View>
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
          <View className="mb-4">
            <RichTextContent
              html={course.description}
              fallback={t('courseDetail.courseDefaultDesc')}
              baseFontSize={12.5}
            />
          </View>

          <View className="flex-row items-center gap-3 mb-3.5">
            <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-md">
              <Star size={13} color={theme.colors.warning} fill={theme.colors.warning} />
              <Text className="text-xs font-bold text-textPrimary">{courseRatingValue(course).toFixed(1)}</Text>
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
            isEnrolled ? 'border-primary' : 'border-border'
          }`}
          activeOpacity={0.88}
          onPress={() => {
            if (isEnrolled) {
              if (!finalUnlocked) {
                showToast({ title: t('courseDetail.finalLockedTitle'), message: t('courseDetail.finalLockedMsg'), type: 'info' })
                return
              }
              const hasFinalQuestions = Boolean(
                Array.isArray(course?.final_test_questions) && course.final_test_questions.length > 0
              )
              const editLocks = (course as { test_edit_locks?: { all?: boolean; final?: boolean } } | undefined)?.test_edit_locks
              if (editLocks?.all || editLocks?.final) {
                showToast({
                  title: t('toeic.beingEditedBadge'),
                  message: t('toeic.beingEditedNotice'),
                  type: 'warning',
                })
                return
              }
              if (!hasFinalQuestions) {
                showToast({
                  title: t('courseDetail.examUpdatingTitle'),
                  message: t('courseDetail.exitExamUpdatingMsg'),
                  type: 'info',
                })
                return
              }
              showConfirm({
                title: t('courseExam.startConfirmTitle'),
                message: t('courseExam.startConfirmMsg', {
                  title: t('courseDetail.exitExamTitle'),
                }),
                confirmText: t('courseExam.startConfirmBtn'),
                cancelText: t('courseExam.startCancelBtn'),
                variant: 'primary',
                onConfirm: () => {
                  router.push({
                    pathname: '/course/[courseId]/exam',
                    params: { courseId, type: 'final-test' },
                  })
                },
              })
            } else if (isFree) {
              showConfirm({
                title: t('courseDetail.enrollFree'),
                message: t('courseDetail.freeExamNeedEnrollMsg', { defaultValue: 'Bạn cần ghi danh khóa học miễn phí trước khi làm bài kiểm tra.' }),
                confirmText: t('courseDetail.enrollFreeConfirm', { defaultValue: 'Ghi danh miễn phí' }),
                cancelText: t('courseDetail.close'),
                variant: 'primary',
                onConfirm: handleBuyNow,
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
              isEnrolled
                ? 'bg-primarySoft border-[#ccfbf1]'
                : 'bg-surfaceSubtle border-borderLight'
            }`}
          >
            <Award size={24} color={isEnrolled ? theme.colors.primary : theme.colors.textDisabled} />
          </View>
          <View className="flex-1 mr-2">
            <Text
              className={`text-sm font-extrabold ${
                isEnrolled ? 'text-primary' : 'text-textPrimary'
              }`}
            >
              {t('courseDetail.exitExamTitle')}
            </Text>
            <Text className="text-xs text-textSecondary mt-0.5 leading-4">
              {t('courseDetail.exitExamDesc')}
            </Text>
          </View>
          {isEnrolled ? (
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

        {lockState?.is_locked ? (
          <View className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-4 mb-3 gap-2">
            <Text className="text-xs font-black text-rose-700">
              {isVi ? `Chương học đang tạm khóa do vi phạm lịch nhắc học (${lockState.violation_count || 0}/5)` : `Chapter temporarily locked due to schedule violations (${lockState.violation_count || 0}/5)`}
            </Text>
            {lockState.reason ? (
              <Text className="text-xs text-rose-800">{lockState.reason}</Text>
            ) : null}
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/course/[courseId]/exam',
                  params: {
                    courseId,
                    moduleId: lockState.retest_module_id || modules[0]?._id || '',
                    type: 'challenge',
                    retry: 'true',
                  },
                })
              }
              className="self-start bg-rose-600 px-3.5 py-2 rounded-xl"
            >
              <Text className="text-xs font-black text-white">
                {isVi ? `Thi lại chương ${lockState.retest_chapter_order || 1} để mở khóa` : `Retake chapter ${lockState.retest_chapter_order || 1} to unlock`}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-3">
          <View className="flex-row gap-2">
            {(
              [
                { id: 'syllabus', label: t('courseDetail.syllabusChapters', { count: modules.length }) },
                { id: 'materials', label: isVi ? 'Tài liệu' : 'Materials' },
                { id: 'qna', label: isVi ? 'Hỏi đáp' : 'Q&A' },
                { id: 'notes', label: isVi ? 'Ghi chú' : 'Notes' },
                { id: 'reviews', label: isVi ? `Đánh giá (${reviews.length})` : `Reviews (${reviews.length})` },
              ] as const
            ).map((tabItem) => (
              <TouchableOpacity
                key={tabItem.id}
                onPress={() => setDetailTab(tabItem.id)}
                className={`px-3.5 py-2 rounded-xl border ${detailTab === tabItem.id ? 'bg-primary border-primary' : 'bg-surface border-border'}`}
              >
                <Text className={`text-xs font-bold ${detailTab === tabItem.id ? 'text-white' : 'text-textSecondary'}`}>
                  {tabItem.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {detailTab === 'materials' ? (
          <View className="bg-surface rounded-3xl p-4 border border-border mb-4 gap-2.5">
            {(() => {
              const mats: Array<{ title: string; url: string; tag: string }> = []
              const rawCourse = course as unknown as Record<string, unknown>
              if (typeof rawCourse?.document_url === 'string' && rawCourse.document_url) {
                mats.push({ title: String(rawCourse.document_name || (isVi ? 'Tài liệu khóa học' : 'Course material')), url: rawCourse.document_url, tag: isVi ? 'Khóa học' : 'Course' })
              }
              modules.forEach((m, idx) => {
                const rm = m as unknown as Record<string, unknown>
                if (typeof rm.theory_file_url === 'string' && rm.theory_file_url) {
                  mats.push({ title: String(rm.theory_file_name || (isVi ? `Tài liệu chương ${idx + 1}` : `Chapter ${idx + 1} material`)), url: rm.theory_file_url, tag: isVi ? `Chương ${idx + 1}` : `Chapter ${idx + 1}` })
                }
              })
              if (!mats.length) {
                return <Text className="text-xs text-textTertiary text-center py-4">{isVi ? 'Chưa có tài liệu đính kèm.' : 'No attached materials yet.'}</Text>
              }
              return mats.map((m, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => {
                    // URL tài liệu lưu dạng đường dẫn tương đối, cần ghép với host media trước khi mở
                    const url = resolveMediaUrl(m.url)
                    if (!url) return
                    Linking.openURL(url).catch(() => {
                      showToast({ message: t('courseLearn.cannotOpenDoc'), type: 'error' })
                    })
                  }}
                  className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-border/60"
                >
                  <View className="flex-1 mr-2">
                    <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>{m.title}</Text>
                    <Text className="text-[10px] text-textTertiary mt-0.5">{m.tag}</Text>
                  </View>
                  <Text className="text-xs font-black text-primary">{isVi ? 'Mở →' : 'Open →'}</Text>
                </TouchableOpacity>
              ))
            })()}
          </View>
        ) : null}

        {detailTab === 'qna' ? (
          <View className="bg-surface rounded-3xl p-4 border border-border mb-4 gap-2.5">
            {isEnrolled ? (
              <View className="gap-2 pb-2.5 mb-0.5 border-b border-border/60">
                <TextInput
                  value={newQnATitle}
                  onChangeText={setNewQnATitle}
                  placeholder={isVi ? 'Tiêu đề câu hỏi...' : 'Question title...'}
                  placeholderTextColor={theme.colors.textDisabled}
                  maxLength={200}
                  className="px-3 py-2.5 rounded-xl bg-surfaceSubtle border border-border text-xs text-textPrimary"
                />
                <TextInput
                  value={newQnABody}
                  onChangeText={setNewQnABody}
                  placeholder={isVi ? 'Mô tả chi tiết (không bắt buộc)' : 'Details (optional)'}
                  placeholderTextColor={theme.colors.textDisabled}
                  multiline
                  textAlignVertical="top"
                  className="px-3 py-2.5 rounded-xl bg-surfaceSubtle border border-border text-xs text-textPrimary min-h-[72px]"
                />
                <TouchableOpacity
                  onPress={() => void handleCreateQnA()}
                  disabled={!newQnATitle.trim() || isAskingQnA}
                  className={`self-end px-4 py-2 rounded-xl bg-primary ${!newQnATitle.trim() || isAskingQnA ? 'opacity-50' : ''}`}
                >
                  {isAskingQnA ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text className="text-xs font-bold text-white">{isVi ? 'Gửi câu hỏi' : 'Post question'}</Text>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <Text className="text-[11px] text-textTertiary text-center pb-1">
                {isVi ? 'Đăng ký khóa học để đặt câu hỏi.' : 'Enroll in this course to ask questions.'}
              </Text>
            )}
            {(qnaQuery.data || []).length === 0 ? (
              <Text className="text-xs text-textTertiary text-center py-4">{isVi ? 'Chưa có câu hỏi thảo luận nào.' : 'No discussion questions yet.'}</Text>
            ) : (
              (qnaQuery.data || []).slice(0, 15).map((q) => (
                <View key={q._id} className="p-3 rounded-2xl bg-surfaceSubtle border border-border/60 gap-1">
                  <Text className="text-xs font-bold text-textPrimary">{q.title}</Text>
                  {q.body ? <RichTextContent html={q.body} baseFontSize={12} /> : null}
                  <Text className="text-[10px] text-textTertiary">
                    {q.answers?.length || 0} {isVi ? 'phản hồi' : 'replies'}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : null}

        {detailTab === 'notes' ? (
          <View className="bg-surface rounded-3xl p-4 border border-border mb-4 gap-2.5">
            {isEnrolled ? (
              <TouchableOpacity
                onPress={() => handleOpenLearnTab('notes')}
                className="flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primarySoft border border-primary/20"
              >
                <Text className="text-xs font-bold text-primary">
                  {isVi ? '+ Thêm ghi chú khi học video' : '+ Add a note while watching'}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text className="text-[11px] text-textTertiary text-center pb-1">
                {isVi ? 'Đăng ký khóa học để ghi chú bài học.' : 'Enroll in this course to take notes.'}
              </Text>
            )}
            {(notesQuery.data || []).length === 0 ? (
              <Text className="text-xs text-textTertiary text-center py-4">{isVi ? 'Chưa có ghi chú nào trong khóa học này.' : 'No notes in this course yet.'}</Text>
            ) : (
              (notesQuery.data || []).map((n) => (
                <TouchableOpacity
                  key={n._id}
                  onPress={() => handleOpenLearnTab('notes', n.lesson_id, n.timestamp)}
                  className="p-3 rounded-2xl bg-surfaceSubtle border border-border/60 gap-1"
                >
                  <Text className="text-xs font-bold text-textPrimary">{n.lesson_title || (isVi ? 'Ghi chú bài học' : 'Lesson note')}</Text>
                  <RichTextContent html={n.content} baseFontSize={12} />
                </TouchableOpacity>
              ))
            )}
          </View>
        ) : null}

        {modules.map((module, mIdx) => {
          const modKey = module._id
          const isExpanded = expandedModules[modKey] === true
          const lessons: Lesson[] = module.lessons || []
          const chapterLocked = isChapterLocked(modules, mIdx, modulesProgress, isEnrolled, completedLessons, lockState)
          const challengeStatus = isEnrolled ? getChapterTestStatus(module, mIdx, modulesProgress, 'challenge') : null
          const postMiniStatus = isEnrolled ? getChapterTestStatus(module, mIdx, modulesProgress, 'post-mini') : null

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
                      if (isEnrolled) {
                        if (chapterLocked) {
                          showToast({ title: t('courseDetail.chapterLockedTitle'), message: t('courseDetail.chapterLockedMsg'), type: 'info' })
                          return
                        }
                        const hasChallengeQuestions = Boolean(
                          Array.isArray(module.challenge_questions) && module.challenge_questions.length > 0
                        )
                        const modEditLocks = (course as { test_edit_locks?: { all?: boolean; modules?: Record<string, boolean> } } | undefined)?.test_edit_locks
                        if (modEditLocks?.all || modEditLocks?.modules?.[modKey]) {
                          showToast({
                            title: t('toeic.beingEditedBadge'),
                            message: t('toeic.beingEditedNotice'),
                            type: 'warning',
                          })
                          return
                        }
                        if (!hasChallengeQuestions) {
                          showToast({
                            title: t('courseDetail.challengeUpdatingTitle'),
                            message: t('courseDetail.challengeUpdatingMsg'),
                            type: 'info',
                          })
                          return
                        }
                        showConfirm({
                          title: t('courseExam.startConfirmTitle'),
                          message: t('courseExam.startConfirmMsg', {
                            title: `${t('courseDetail.takeChallenge')} - ${module.title}`,
                          }),
                          confirmText: t('courseExam.startConfirmBtn'),
                          cancelText: t('courseExam.startCancelBtn'),
                          variant: 'primary',
                          onConfirm: () => {
                            router.push({
                              pathname: '/course/[courseId]/exam',
                              params: { courseId, moduleId: modKey, type: 'challenge' },
                            })
                          },
                        })
                      } else if (isFree) {
                        showConfirm({
                          title: t('courseDetail.enrollFree'),
                          message: t('courseDetail.freeExamNeedEnrollMsg', { defaultValue: 'Bạn cần ghi danh khóa học miễn phí trước khi làm bài kiểm tra.' }),
                          confirmText: t('courseDetail.enrollFreeConfirm', { defaultValue: 'Ghi danh miễn phí' }),
                          cancelText: t('courseDetail.close'),
                          variant: 'primary',
                          onConfirm: handleBuyNow,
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
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-warning">{t('courseDetail.takeChallenge')}</Text>
                      <ChapterTestStatusLine status={challengeStatus} />
                    </View>
                    <ChapterTestStatusBadge status={challengeStatus} />
                    {isEnrolled ? (
                      <ArrowRight size={13} color={theme.colors.warning} />
                    ) : (
                      <Lock size={13} color={theme.colors.warning} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    className="flex-row items-center p-3 bg-primarySoft gap-2.5 border-b border-borderLight"
                    activeOpacity={0.8}
                    onPress={() => {
                      if (isEnrolled) {
                        if (chapterLocked) {
                          showToast({ title: t('courseDetail.chapterLockedTitle'), message: t('courseDetail.chapterLockedMsg'), type: 'info' })
                          return
                        }
                        const hasPostMiniQuestions = Boolean(
                          Array.isArray(module.post_mini_questions) && module.post_mini_questions.length > 0
                        )
                        if (!hasPostMiniQuestions) {
                          showToast({
                            title: t('courseDetail.postMiniTestUpdatingTitle'),
                            message: t('courseDetail.postMiniTestUpdatingMsg'),
                            type: 'info',
                          })
                          return
                        }
                        showConfirm({
                          title: t('courseExam.startConfirmTitle'),
                          message: t('courseExam.startConfirmMsg', {
                            title: `${t('courseDetail.takePostMiniTest')} - ${module.title}`,
                          }),
                          confirmText: t('courseExam.startConfirmBtn'),
                          cancelText: t('courseExam.startCancelBtn'),
                          variant: 'primary',
                          onConfirm: () => {
                            router.push({
                              pathname: '/course/[courseId]/exam',
                              params: { courseId, moduleId: modKey, type: 'post-mini' },
                            })
                          },
                        })
                      } else if (isFree) {
                        showConfirm({
                          title: t('courseDetail.enrollFree'),
                          message: t('courseDetail.freeExamNeedEnrollMsg', { defaultValue: 'Bạn cần ghi danh khóa học miễn phí trước khi làm bài kiểm tra.' }),
                          confirmText: t('courseDetail.enrollFreeConfirm', { defaultValue: 'Ghi danh miễn phí' }),
                          cancelText: t('courseDetail.close'),
                          variant: 'primary',
                          onConfirm: handleBuyNow,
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
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-primary">{t('courseDetail.takePostMiniTest')}</Text>
                      <ChapterTestStatusLine status={postMiniStatus} />
                    </View>
                    <ChapterTestStatusBadge status={postMiniStatus} />
                    {isEnrolled ? (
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
                          if (chapterLocked && !lesson.is_free_preview) {
                            showToast({
                              type: 'info',
                              message: isVi ? 'Chương này đang bị khóa. Hãy hoàn thành bài kiểm tra mở khóa trước.' : 'This chapter is locked. Complete the unlock test first.',
                            })
                            return
                          }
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
          <TouchableOpacity
                onPress={() => {
                  if (!isEnrolled) {
                    showToast({ type: 'info', message: t('courseDetail.reviewNeedEnroll') })
                    return
                  }
                  if (hasReviewed) {
                    showToast({ type: 'info', message: t('courseDetail.reviewAlreadySubmitted') })
                    return
                  }
                  setReviewModalVisible(true)
                }}
              >
            <Text className={`text-xs font-bold ${hasReviewed ? 'text-emerald-600' : 'text-primary'}`}>
              {hasReviewed ? `✓ ${t('courseDetail.reviewedBadge')}` : `+ ${t('courseDetail.writeReview')}`}
            </Text>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-2xl p-3.5 border border-border mb-3 gap-1.5">
          {ratingDistribution.map((bar) => (
            <View key={bar.stars} className="flex-row items-center gap-2">
              <Text className="text-[11px] font-bold text-textSecondary w-8">{bar.stars}★</Text>
              <View className="flex-1 h-2 bg-surfaceSubtle rounded-full overflow-hidden">
                <View className="h-full bg-amber-400 rounded-full" style={{ width: `${bar.percent}%` }} />
              </View>
              <Text className="text-[10px] font-semibold text-textTertiary w-9 text-right">{bar.percent}%</Text>
            </View>
          ))}
        </View>

        {reviews.length > 0 ? (
          (detailTab === 'reviews' ? reviews : reviews.slice(0, 3)).map((rev) => (
            <View key={rev._id} className="bg-surface rounded-2xl p-4 border border-border mb-2.5 shadow-xs">
              <View className="flex-row justify-between items-center mb-1">
                <Text className="text-xs font-bold text-textPrimary">{rev.user_name}</Text>
                <View className="flex-row items-center gap-1">
                  <Star size={12} color="#f59e0b" fill="#f59e0b" />
                  <Text className="text-xs font-bold text-textPrimary">{rev.rating}</Text>
                </View>
              </View>
              {rev.content ? <RichTextContent html={rev.content} baseFontSize={12} /> : null}
            </View>
          ))
        ) : (
          <Text className="text-xs text-textTertiary italic my-2 text-center">{t('courseDetail.firstToReview')}</Text>
        )}
      </ScrollView>
      </View>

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
            {!isEnrolled && originalPriceLabel ? <Text className="text-xs font-medium text-textTertiary line-through">  {originalPriceLabel}</Text> : null}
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
            <AnimatedCartButton
              isInCart={isInCart}
              onPress={handleAddToCart}
              variant={isInCart ? 'pill' : 'icon'}
              size={16}
              buttonSize={42}
              successLabel={t('courses.inCart', { defaultValue: 'Đã trong giỏ' })}
            />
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
            <VietQrPaymentContent
              order={paymentOrder}
              instructionText={t('courseDetail.scanQrInstruction')}
              waitingText={t('courseDetail.autoActivated')}
              itemLabel={t('courseDetail.registeredCourse')}
              itemTitle={course?.title}
              isExpiredFromServer={isPaymentExpired}
              isRecreating={isProcessingPayment}
              isCheckingStatus={isCheckingPayment}
              onRecreateOrder={proceedToPurchase}
              onCheckStatus={handleCheckDirectPaymentStatus}
              onExpired={() => setIsPaymentExpired(true)}
            />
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

// Dòng phụ dưới tên bài kiểm tra chương: điểm cao nhất và số lần đã làm
function ChapterTestStatusLine({ status }: { status: ChapterTestStatus | null }) {
  const { t } = useTranslation()
  if (!status?.taken) return null
  return (
    <Text className="text-[10.5px] font-semibold text-textSecondary mt-0.5">
      {status.bestScore !== null
        ? t('courseDetail.testBestScore', { score: status.bestScore })
        : t('courseDetail.testTaken')}
      {status.attemptCount > 0 ? ` · ${t('courseDetail.testAttempts', { count: status.attemptCount })}` : ''}
    </Text>
  )
}

// Huy hiệu Đạt / Chưa đạt cho bài kiểm tra chương đã làm
function ChapterTestStatusBadge({ status }: { status: ChapterTestStatus | null }) {
  const { t } = useTranslation()
  if (!status?.taken) return null
  return status.passed ? (
    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-successSoft border border-success/30">
      <CheckCircle2 size={11} color={theme.colors.success} />
      <Text className="text-[10px] font-extrabold text-success">{t('courseDetail.testPassed')}</Text>
    </View>
  ) : (
    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-errorSoft border border-error/30">
      <Text className="text-[10px] font-extrabold text-error">{t('courseDetail.testNotPassed')}</Text>
    </View>
  )
}
