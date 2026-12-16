// Màn hình học bài giảng khóa học với trình phát video toàn màn hình ổn định và bố cục thẻ hiện đại.
import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Platform,
  KeyboardAvoidingView,
} from 'react-native'
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useVideoPlayer, type VideoPlayer } from 'expo-video'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Award,
  Zap,
  List,
  Clock,
  Sparkles,
  Check,
  FileText,
  ExternalLink,
} from 'lucide-react-native'
import { LessonVideoPlayer } from '@/features/courses/components/lesson.video.player'
import {
  CourseLearnNotesPanel,
  CourseLearnQnaPanel,
  CourseLearnSyllabusPanel,
} from '@/features/courses/components/course.learn.panels'
import {
  useCourseDetailQuery,
  useCourseEnrollmentStatusQuery,
  useUserEnrollments,
} from '@/features/courses/hooks/use.courses.query'
import {
  courseService,
  type CourseNoteItem,
  type CourseQnAItem,
  type QnAAnswer,
} from '@/features/courses/services/course.service'
import {
  isChapterLocked,
  type CourseChapterLockState,
  type ModuleProgressLike,
} from '@/features/courses/lib/course.test.lock'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { resolveMediaUrl } from '@/lib/media.utils'
import { useTheme } from '@/contexts/theme.context'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import type { Lesson, CourseModule } from '@/types/api.types'

type LearnTabKey = 'content' | 'notes' | 'qna' | 'syllabus'

function syncVideoPlayerSource(target: VideoPlayer, url: string, shouldReplace: boolean) {
  Object.assign(target, { timeUpdateEventInterval: 0.25 })
  if (shouldReplace) {
    target.replace(url)
    target.play()
  }
}

function seekVideoPlayer(target: VideoPlayer, seconds: number) {
  Object.assign(target, { currentTime: seconds })
}

export default function CourseLearnScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const router = useRouter()
  const queryClient = useQueryClient()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string; lessonId?: string; moduleId?: string; t?: string; tab?: string }>()
  const courseId = params.courseId || ''

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const [isScreenFocused, setIsScreenFocused] = useState(true)
  const { data: course, isLoading, isError, refetch: refetchCourse } = useCourseDetailQuery(
    courseId,
    true,
    isScreenFocused ? 5000 : false,
  )

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true)
      void refetchCourse()
      return () => setIsScreenFocused(false)
    }, [refetchCourse]),
  )
  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList =
    checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)

  const { data: enrollmentStatusRes } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList,
  )
  const isEnrolled = isEnrolledInList || Boolean(enrollmentStatusRes?.is_enrolled)

  const modules: CourseModule[] = useMemo(() => {
    return course?.curriculum || course?.modules || []
  }, [course])

  const allLessons = useMemo(() => {
    const list: Array<{ lesson: Lesson; moduleId: string }> = []
    modules.forEach((mod) => {
      const modId = mod._id
      ;(mod.lessons || []).forEach((les) => {
        list.push({ lesson: les, moduleId: modId })
      })
    })
    return list
  }, [modules])

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(params.lessonId || null)
  const [activeModuleId, setActiveModuleId] = useState<string>(params.moduleId || '')
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set())
  const [isCompleting, setIsCompleting] = useState(false)
  const lessonOpenedAtRef = useRef<number>(0)
  const initialLessonResolvedRef = useRef(false)

  useEffect(() => {
    lessonOpenedAtRef.current = Date.now()
  }, [])

  const progressDetailQuery = useQuery({
    queryKey: progressKeys.courseDetail(courseId),
    queryFn: () => courseService.getCourseProgressDetail(courseId),
    enabled: Boolean(courseId),
    staleTime: 15 * 1000,
  })
  const modulesProgress: ModuleProgressLike[] | null = Array.isArray(progressDetailQuery.data?.modules_progress)
    ? progressDetailQuery.data.modules_progress
    : null
  const lockState: CourseChapterLockState | null =
    progressDetailQuery.data?.lock_state || progressDetailQuery.data?.course_progress?.lock_state || null

  const activeLessonId = selectedLessonId || allLessons[0]?.lesson._id || ''

  const [activeTab, setActiveTab] = useState<LearnTabKey>(() =>
    params.tab === 'notes' || params.tab === 'qna' || params.tab === 'syllabus' ? params.tab : 'content'
  )
  const [lessonNotes, setLessonNotes] = useState<CourseNoteItem[]>([])
  const [newNoteContent, setNewNoteContent] = useState('')
  const [isAddingNote, setIsAddingNote] = useState(false)

  const [lessonQnA, setLessonQnA] = useState<CourseQnAItem[]>([])
  const [newQnATitle, setNewQnATitle] = useState('')
  const [newQnABody, setNewQnABody] = useState('')
  const [isAskingQnA, setIsAskingQnA] = useState(false)
  const [replyingQnAId, setReplyingQnAId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [isSubmittingReply, setIsSubmittingReply] = useState(false)

  useEffect(() => {
    const ids = progressDetailQuery.data?.completed_lesson_ids
    if (Array.isArray(ids)) {
      const doneSet = new Set(ids)
      setCompletedLessons(doneSet)
      if (!params.lessonId && !initialLessonResolvedRef.current && allLessons.length > 0) {
        initialLessonResolvedRef.current = true
        const firstIncomplete = allLessons.find((entry) => !doneSet.has(entry.lesson._id)) || allLessons[0]
        if (firstIncomplete) {
          setSelectedLessonId(firstIncomplete.lesson._id)
          setActiveModuleId(firstIncomplete.moduleId)
        }
      }
    } else if (!params.lessonId && !initialLessonResolvedRef.current && allLessons.length > 0) {
      setActiveModuleId((cur) => cur || allLessons[0].moduleId)
    }
  }, [progressDetailQuery.data, params.lessonId, allLessons])

  const currentLessonIndex = useMemo(() => {
    return allLessons.findIndex((item) => item.lesson._id === activeLessonId)
  }, [allLessons, activeLessonId])

  const currentLesson = useMemo(() => {
    if (currentLessonIndex >= 0) {
      return allLessons[currentLessonIndex].lesson
    }
    return allLessons[0]?.lesson || null
  }, [allLessons, currentLessonIndex])

  const currentModule = useMemo(() => {
    if (currentLessonIndex >= 0) {
      const modId = allLessons[currentLessonIndex].moduleId
      return modules.find((m) => m._id === modId) || null
    }
    return modules[0] || null
  }, [allLessons, currentLessonIndex, modules])

  const hasPrevLesson = currentLessonIndex > 0
  const hasNextLesson = currentLessonIndex >= 0 && currentLessonIndex < allLessons.length - 1

  const rawVideoUrl = useMemo(() => {
    if (!currentLesson) return ''
    return (currentLesson.video_url || (currentLesson as { videoUrl?: string }).videoUrl || '').trim()
  }, [currentLesson])

  const effectiveVideoUrl = useMemo(() => {
    if (!rawVideoUrl) return ''
    return resolveMediaUrl(rawVideoUrl)
  }, [rawVideoUrl])

  const player = useVideoPlayer(effectiveVideoUrl || null, (p) => {
    p.loop = false
    p.timeUpdateEventInterval = 0.25
    if (effectiveVideoUrl) {
      p.play()
    }
  })

  const currentLoadedUrlRef = useRef<string>(effectiveVideoUrl)

  useEffect(() => {
    if (!player || !effectiveVideoUrl) return
    const shouldReplace = currentLoadedUrlRef.current !== effectiveVideoUrl
    if (shouldReplace) {
      currentLoadedUrlRef.current = effectiveVideoUrl
    }
    syncVideoPlayerSource(player, effectiveVideoUrl, shouldReplace)
  }, [player, effectiveVideoUrl])

  useEffect(() => {
    if (!player || !params.t) return
    const targetSec = Number(params.t)
    if (!isNaN(targetSec) && targetSec >= 0) {
      seekVideoPlayer(player, targetSec)
    }
  }, [player, params.t])

  useEffect(() => {
    const lesId = currentLesson?._id
    if (courseId && lesId) {
      courseService
        .getCourseNotes(courseId, lesId)
        .then(setLessonNotes)
        .catch(() => undefined)
      courseService
        .getCourseQnA(courseId, lesId)
        .then(setLessonQnA)
        .catch(() => undefined)
    }
  }, [courseId, currentLesson])

  const isModuleLockedById = (modId: string) => {
    const idx = modules.findIndex((m, i) => String(m._id || `mod-${i}`) === modId)
    if (idx < 0) return false
    return isChapterLocked(modules, idx, modulesProgress, isEnrolled, completedLessons, lockState)
  }

  const handleSelectLesson = (lesson: Lesson, moduleId: string) => {
    if (isModuleLockedById(moduleId) && !lesson.is_free_preview) {
      showToast({
        type: 'info',
        message: isVi
          ? 'Chương này đang bị khóa. Hãy hoàn thành bài kiểm tra chương trước để mở khóa.'
          : 'This chapter is locked. Complete the previous chapter test to unlock it.',
      })
      return
    }
    const lesId = lesson._id
    lessonOpenedAtRef.current = Date.now()
    setSelectedLessonId(lesId)
    setActiveModuleId(moduleId)
  }

  const handlePrevLesson = () => {
    if (hasPrevLesson) {
      const prev = allLessons[currentLessonIndex - 1]
      handleSelectLesson(prev.lesson, prev.moduleId)
    }
  }

  const handleNextLesson = () => {
    if (hasNextLesson) {
      const next = allLessons[currentLessonIndex + 1]
      handleSelectLesson(next.lesson, next.moduleId)
    }
  }

  const completionInFlightRef = useRef<Set<string>>(new Set())
  const lastHeartbeatRef = useRef(0)

  const handleCompleteLesson = async (allowToggle = false) => {
    if (!currentLesson || !isEnrolled) return
    const lesId = currentLesson._id
    const resolvedModId = activeModuleId || allLessons[currentLessonIndex]?.moduleId || ''
    if (!lesId || isModuleLockedById(resolvedModId)) return
    const currentlyDone = completedLessons.has(lesId)
    if (currentlyDone && !allowToggle) return
    if (completionInFlightRef.current.has(lesId)) return
    const nextCompleted = !currentlyDone
    const spentSeconds = Math.max(
      1,
      Math.round(player?.currentTime || (Date.now() - lessonOpenedAtRef.current) / 1000),
    )
    completionInFlightRef.current.add(lesId)
    setIsCompleting(true)
    try {
      await courseService.completeLesson({
        course_id: courseId,
        module_id: resolvedModId,
        lesson_id: lesId,
        is_completed: nextCompleted,
        score: nextCompleted ? 100 : 0,
        time_spent_seconds: spentSeconds,
      })
      void queryClient.invalidateQueries({ queryKey: progressKeys.courseDetail(courseId) })
      refreshAfterActivity(queryClient)
      setCompletedLessons((prev) => {
        const next = new Set(prev)
        if (nextCompleted) next.add(lesId)
        else next.delete(lesId)
        return next
      })
      if (nextCompleted && hasNextLesson) {
        const nextItem = allLessons[currentLessonIndex + 1]
        if (nextItem && !isModuleLockedById(nextItem.moduleId)) {
          handleSelectLesson(nextItem.lesson, nextItem.moduleId)
        }
      }
    } catch (error) {
      showToast({
        title: t('common.notice', { defaultValue: 'Notice' }),
        message: error instanceof Error && error.message ? error.message : t('courses.progressUpdateError'),
        type: 'error',
      })
    } finally {
      completionInFlightRef.current.delete(lesId)
      setIsCompleting(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !currentLesson) return
    const lesId = currentLesson._id
    setIsAddingNote(true)
    try {
      const ts = Math.floor(player?.currentTime || 0)
      const formattedTime = `${Math.floor(ts / 60)}:${String(ts % 60).padStart(2, '0')}`
      const created = await courseService.createCourseNote(courseId, {
        lesson_id: lesId,
        lesson_title: currentLesson.title,
        content: newNoteContent.trim(),
        timestamp: ts,
        formatted_time: formattedTime,
      })
      setLessonNotes((prev) => [created, ...prev])
      setNewNoteContent('')
      void queryClient.invalidateQueries({ queryKey: courseKeys.notes(courseId) })
      void queryClient.invalidateQueries({ queryKey: courseKeys.myNotes() })
    } catch {
      showToast({
        title: t('common.error'),
        message: t('courses.noteAddError'),
        type: 'error',
      })
    } finally {
      setIsAddingNote(false)
    }
  }

  const handleDeleteNote = (noteId: string) => {
    showConfirm({
      title: t('notes.deleteConfirmTitle', { defaultValue: 'Xóa ghi chú?' }),
      message: t('notes.deleteConfirmMsg', { defaultValue: 'Bạn có chắc muốn xóa ghi chú này không?' }),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: () => {
        void (async () => {
          try {
            await courseService.deleteCourseNote(noteId)
            setLessonNotes((prev) => prev.filter((n) => n._id !== noteId))
            void queryClient.invalidateQueries({ queryKey: courseKeys.notes(courseId) })
            void queryClient.invalidateQueries({ queryKey: courseKeys.myNotes() })
            showToast({ type: 'success', message: t('notes.deleteSuccess', { defaultValue: 'Đã xóa ghi chú' }) })
          } catch {
            showToast({
              title: t('common.error'),
              message: t('notes.deleteError'),
              type: 'error',
            })
          }
        })()
      },
    })
  }

  const handleCreateQnA = async () => {
    if (!newQnATitle.trim() || !currentLesson) return
    const lesId = currentLesson._id
    setIsAskingQnA(true)
    try {
      const created = await courseService.createCourseQnA(courseId, {
        lesson_id: lesId,
        title: newQnATitle.trim(),
        body: newQnABody.trim() || newQnATitle.trim(),
      })
      setLessonQnA((prev) => [created, ...prev])
      setNewQnATitle('')
      setNewQnABody('')
    } catch {
      showToast({
        title: t('common.error'),
        message: t('courseLearn.qnaSubmitError'),
        type: 'error',
      })
    } finally {
      setIsAskingQnA(false)
    }
  }

  const handleUpvoteQnA = async (qnaId: string) => {
    try {
      const res = (await courseService.toggleQnAUpvote(qnaId)) as { upvotes?: number; upvoted?: boolean }
      setLessonQnA((prev) =>
        prev.map((item) =>
          item._id === qnaId
            ? { ...item, upvotes: res.upvotes ?? item.upvotes + 1, upvoted: res.upvoted ?? true }
            : item,
        ),
      )
    } catch {}
  }

  const handleAddQnAAnswer = async (qnaId: string) => {
    if (!replyText.trim()) return
    setIsSubmittingReply(true)
    try {
      const created = (await courseService.addQnAAnswer(qnaId, {
        body: replyText.trim(),
      })) as unknown as QnAAnswer
      setLessonQnA((prev) =>
        prev.map((item) =>
          item._id === qnaId ? { ...item, answers: [...(item.answers || []), created] } : item,
        ),
      )
      setReplyText('')
      setReplyingQnAId(null)
    } catch {
      showToast({
        title: t('common.error'),
        message: t('courseLearn.replySubmitError'),
        type: 'error',
      })
    } finally {
      setIsSubmittingReply(false)
    }
  }

  const handleOpenModuleAssessment = (type: 'challenge' | 'post-mini') => {
    if (!currentModule) return
    const isChallenge = type === 'challenge'
    const hasQuestions = Boolean(
      isChallenge
        ? Array.isArray(currentModule.challenge_questions) && currentModule.challenge_questions.length > 0
        : Array.isArray(currentModule.post_mini_questions) && currentModule.post_mini_questions.length > 0,
    )

    const learnEditLocks = (course as { test_edit_locks?: { all?: boolean; modules?: Record<string, boolean> } } | undefined)?.test_edit_locks
    if (learnEditLocks?.all || (currentModule._id && learnEditLocks?.modules?.[currentModule._id])) {
      showToast({
        title: t('toeic.beingEditedBadge'),
        message: t('toeic.beingEditedNotice'),
        type: 'warning',
      })
      return
    }

    if (!hasQuestions) {
      showToast({
        title: isChallenge ? t('courseDetail.challengeUpdatingTitle') : t('courseDetail.postMiniTestUpdatingTitle'),
        message: isChallenge ? t('courseDetail.challengeUpdatingMsg') : t('courseDetail.postMiniTestUpdatingMsg'),
        type: 'info',
      })
      return
    }

    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmMsg', {
        title: `${isChallenge ? t('courseLearn.chapterChallenge') : 'Post-mini Test'} - ${currentModule.title}`,
      }),
      confirmText: t('courseExam.startConfirmBtn'),
      cancelText: t('courseExam.startCancelBtn'),
      variant: 'primary',
      onConfirm: () => {
        router.push({
          pathname: '/course/[courseId]/exam',
          params: {
            courseId,
            moduleId: currentModule._id,
            type,
          },
        })
      },
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 mb-3">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
        <Text className="text-textSecondary text-xs font-semibold">{t('courseLearn.preparingSpace')}</Text>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <BookOpen size={28} color={colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary text-center mb-1">
          {t('courseLearn.lessonNotFound')}
        </Text>
        <Text className="text-xs text-textSecondary text-center mb-5 leading-5">
          {t('courseLearn.lessonNotFoundDesc')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-primaryForeground text-xs font-bold">{t('courseLearn.backToCourse')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const isCurrentLessonDone = currentLesson ? completedLessons.has(currentLesson._id) : false
  const completedCount = completedLessons.size
  const totalLessonCount = allLessons.length || 1
  const progressRatio = Math.min(100, Math.round((completedCount / totalLessonCount) * 100))

  const tabs: Array<{ key: LearnTabKey; label: string; badge?: number }> = [
    { key: 'content', label: t('courseLearn.tabContent') },
    {
      key: 'notes',
      label: isVi ? 'Ghi chú' : 'Notes',
      badge: lessonNotes.length > 0 ? lessonNotes.length : undefined,
    },
    {
      key: 'qna',
      label: isVi ? 'Hỏi đáp' : 'Q&A',
      badge: lessonQnA.length > 0 ? lessonQnA.length : undefined,
    },
    { key: 'syllabus', label: t('courseLearn.tabSyllabus') },
  ]

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top', 'left', 'right']}
    >
      <View className="bg-surface border-b border-border/75">
        <View className="flex-row items-center justify-between px-4 py-2.5 gap-2.5">
          <TouchableOpacity
            accessibilityRole="button"
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/75 shrink-0"
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            activeOpacity={0.75}
          >
            <ArrowLeft size={17} color={colors.textPrimary} />
          </TouchableOpacity>

          <View className="flex-1 min-w-0 justify-center">
            <View className="flex-row items-center gap-1.5 min-w-0">
              <Text
                className="text-[10.5px] font-semibold text-textTertiary flex-shrink"
                numberOfLines={1}
                ellipsizeMode="tail"
              >
                {course.title}
              </Text>
              <View className="bg-primarySoft px-1.5 py-0.5 rounded-full">
                <Text
                  className="text-[9.5px] font-extrabold text-primary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {progressRatio}%
                </Text>
              </View>
            </View>
            <Text
              className="text-[13px] font-extrabold text-textPrimary mt-0.5"
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {currentLesson?.title || t('courseLearn.loadingLesson')}
            </Text>
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            className={`w-9 h-9 rounded-full items-center justify-center border shrink-0 ${
              activeTab === 'syllabus'
                ? 'bg-primary border-primary'
                : 'bg-surfaceSubtle border-border/75'
            }`}
            onPress={() => setActiveTab(activeTab === 'syllabus' ? 'content' : 'syllabus')}
            activeOpacity={0.75}
          >
            <List size={16} color={activeTab === 'syllabus' ? '#FFFFFF' : colors.primary} />
          </TouchableOpacity>
        </View>

        <View className="h-[2.5px] w-full bg-border/45">
          <View className="h-full bg-primary" style={{ width: `${progressRatio}%` }} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <View className="flex-1 bg-background">
          {!isEnrolled && currentLesson?.is_free_preview ? (
            <View className="bg-primarySoft/90 px-4 py-2 flex-row items-center justify-between gap-2 border-b border-primary/15">
              <View className="flex-row items-center gap-2 flex-1 min-w-0">
                <View className="w-6 h-6 rounded-full bg-primary/15 items-center justify-center shrink-0">
                  <Sparkles size={12} color={colors.primary} />
                </View>
                <Text className="text-[11px] font-bold text-primary flex-1" numberOfLines={1}>
                  {t('courseLearn.trialBanner')}
                </Text>
              </View>
              <TouchableOpacity
                className="bg-primary px-3.5 py-1.5 rounded-full shrink-0"
                onPress={() => router.push('/cart')}
                activeOpacity={0.85}
              >
                <Text className="text-[11px] font-extrabold text-primaryForeground">
                  {t('courseLearn.enrollCourse')}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <LessonVideoPlayer
            player={player}
            videoUrl={effectiveVideoUrl}
            lessonTitle={currentLesson?.title}
            lessonNumber={currentLessonIndex >= 0 ? currentLessonIndex + 1 : 1}
            totalLessons={allLessons.length}
            fallbackDuration={currentLesson?.duration_seconds || 0}
            isFreePreview={Boolean(!isEnrolled && currentLesson?.is_free_preview)}
            hasNextLesson={hasNextLesson}
            onNextLesson={handleNextLesson}
            onProgress={() => {
              if (!isEnrolled || !courseId) return
              const now = Date.now()
              if (now - lastHeartbeatRef.current < 60000) return
              lastHeartbeatRef.current = now
              void courseService.recordVideoWatchHeartbeat(courseId).catch(() => undefined)
            }}
            onComplete={() => {
              if (currentLesson) {
                const lesId = currentLesson._id
                if (lesId && !completedLessons.has(lesId)) {
                  void handleCompleteLesson()
                }
              }
            }}
          />

          <View className="bg-surface px-4 py-2.5 border-b border-border/75">
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('courses.reviewLesson')}
                className={`w-10 h-10 rounded-xl border border-border/80 items-center justify-center ${
                  hasPrevLesson ? 'bg-surfaceSubtle' : 'opacity-35 bg-surface'
                }`}
                disabled={!hasPrevLesson}
                onPress={handlePrevLesson}
                activeOpacity={0.75}
              >
                <ChevronLeft size={18} color={colors.textPrimary} />
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                className={`flex-1 h-10 flex-row items-center justify-center gap-1.5 px-3 rounded-xl ${
                  isCurrentLessonDone
                    ? 'bg-successSoft border border-success/35'
                    : 'bg-primary'
                }`}
                style={
                  !isCurrentLessonDone
                    ? {
                        shadowColor: colors.primary,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: isDark ? 0.3 : 0.2,
                        shadowRadius: 8,
                        elevation: 3,
                      }
                    : undefined
                }
                onPress={() => void handleCompleteLesson(true)}
                disabled={isCompleting}
                activeOpacity={0.85}
              >
                {isCompleting ? (
                  <ActivityIndicator size="small" color={isCurrentLessonDone ? colors.success : '#FFFFFF'} />
                ) : isCurrentLessonDone ? (
                  <>
                    <CheckCircle2 size={15} color={colors.success} />
                    <Text className="text-xs font-extrabold text-success" numberOfLines={1}>
                      {t('courses.lessonCompletedDefault')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Check size={15} color="#FFFFFF" strokeWidth={2.75} />
                    <Text className="text-xs font-extrabold text-primaryForeground" numberOfLines={1}>
                      {t('courses.lectureCompleted')}
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                className={`h-10 flex-row items-center gap-1 px-3 rounded-xl border border-border/80 ${
                  hasNextLesson ? 'bg-surfaceSubtle' : 'opacity-35 bg-surface'
                }`}
                disabled={!hasNextLesson}
                onPress={handleNextLesson}
                activeOpacity={0.75}
              >
                <Text className="text-[11.5px] font-bold text-textPrimary" numberOfLines={1}>
                  {t('courses.nextLesson')}
                </Text>
                <ChevronRight size={15} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          </View>

          <View className="px-4 pt-3 pb-1 bg-background">
            <View className="flex-row bg-surfaceSubtle p-1 rounded-2xl border border-border/65">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.key
                return (
                  <TouchableOpacity
                    key={tab.key}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    className={`flex-1 py-2 px-1.5 rounded-xl flex-row items-center justify-center gap-1 ${
                      isActive ? 'bg-surface' : ''
                    }`}
                    style={
                      isActive
                        ? {
                            shadowColor: '#0F172A',
                            shadowOffset: { width: 0, height: 1 },
                            shadowOpacity: isDark ? 0.25 : 0.06,
                            shadowRadius: 4,
                            elevation: 2,
                          }
                        : undefined
                    }
                    onPress={() => setActiveTab(tab.key)}
                    activeOpacity={0.8}
                  >
                    <Text
                      className={`text-[11.5px] ${
                        isActive ? 'font-extrabold text-primary' : 'font-semibold text-textSecondary'
                      }`}
                      numberOfLines={1}
                    >
                      {tab.label}
                    </Text>
                    {tab.badge !== undefined ? (
                      <View
                        className={`px-1.5 py-0.5 rounded-full ${
                          isActive ? 'bg-primarySoft' : 'bg-surface'
                        }`}
                      >
                        <Text
                          className={`text-[9.5px] font-extrabold ${
                            isActive ? 'text-primary' : 'text-textTertiary'
                          }`}
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {tab.badge}
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          <ScrollView
            className="flex-1 bg-background"
            contentContainerStyle={{ padding: 16, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 24) }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          >
            {activeTab === 'content' ? (
              <View className="gap-4">
                <View
                  className="bg-surface rounded-3xl p-4 border border-border/80"
                  style={{
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: isDark ? 0.22 : 0.04,
                    shadowRadius: 12,
                    elevation: 2,
                  }}
                >
                  <View className="flex-row items-center justify-between gap-2 mb-2.5">
                    <View className="flex-row items-center gap-1.5">
                      <View className="bg-primarySoft px-2.5 py-1 rounded-full border border-primary/20">
                        <Text className="text-[10px] font-extrabold text-primary uppercase tracking-wider">
                          {t('courseLearn.lessonProgress', {
                            current: currentLessonIndex + 1,
                            total: allLessons.length,
                          })}
                        </Text>
                      </View>
                      {isCurrentLessonDone ? (
                        <View className="flex-row items-center gap-1 bg-successSoft px-2 py-1 rounded-full border border-success/25">
                          <CheckCircle2 size={10} color={colors.success} />
                          <Text className="text-[10px] font-extrabold text-success">
                            {isVi ? 'Đã học' : 'Done'}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {currentLesson?.duration_seconds ? (
                      <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-full border border-border/60">
                        <Clock size={11} color={colors.textTertiary} />
                        <Text
                          className="text-[10.5px] font-bold text-textSecondary"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {t('courseDetail.minutesUnit', {
                            count: Math.max(1, Math.round(currentLesson.duration_seconds / 60)),
                          })}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <Text className="text-[15.5px] font-black text-textPrimary leading-[22px] mb-1.5">
                    {currentLesson?.title}
                  </Text>
                  <Text className="text-[12.5px] text-textSecondary leading-5">
                    {currentLesson?.description ||
                      currentLesson?.content_html ||
                      t('courses.theoryLessonTopic')}
                  </Text>
                </View>

                {currentModule ? (
                  <View className="gap-2.5">
                    <View className="flex-row items-center justify-between px-0.5">
                      <Text className="text-[11px] font-extrabold uppercase tracking-wider text-textTertiary">
                        {isVi ? 'Tài liệu & kiểm tra chương' : 'Chapter materials & assessments'}
                      </Text>
                      <Text className="text-[11px] font-semibold text-textSecondary max-w-[55%]" numberOfLines={1}>
                        {currentModule.title}
                      </Text>
                    </View>

                    {currentModule.theory_file_url ? (
                      <TouchableOpacity
                        className="flex-row items-center justify-between gap-3 bg-primarySoft/70 px-3.5 py-3 rounded-2xl border border-primary/20"
                        onPress={() => {
                          const url = resolveMediaUrl(currentModule.theory_file_url)
                          if (url) {
                            Linking.openURL(url).catch(() => {
                              showToast({ message: t('courseLearn.cannotOpenDoc'), type: 'error' })
                            })
                          }
                        }}
                        activeOpacity={0.8}
                      >
                        <View className="flex-row items-center gap-3 flex-1 min-w-0">
                          <View className="w-9 h-9 rounded-xl bg-primary/15 items-center justify-center shrink-0">
                            <FileText size={17} color={colors.primary} />
                          </View>
                          <View className="flex-1 min-w-0">
                            <Text className="text-xs font-extrabold text-primary" numberOfLines={1}>
                              {currentModule.theory_file_name || t('courseLearn.viewTheoryDoc')}
                            </Text>
                            <Text className="text-[10.5px] font-medium text-textSecondary mt-0.5" numberOfLines={1}>
                              {isVi ? 'Tài liệu lý thuyết tổng hợp của chương' : 'Chapter theory & study guide'}
                            </Text>
                          </View>
                        </View>
                        <View className="w-7 h-7 rounded-full bg-surface items-center justify-center border border-primary/15 shrink-0">
                          <ExternalLink size={13} color={colors.primary} />
                        </View>
                      </TouchableOpacity>
                    ) : null}

                    <View className="flex-row gap-3">
                      <TouchableOpacity
                        className="flex-1 rounded-2xl p-3.5 border"
                        style={{
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : '#FFFBEB',
                          borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
                        }}
                        onPress={() => handleOpenModuleAssessment('challenge')}
                        activeOpacity={0.82}
                      >
                        <View className="flex-row items-center justify-between mb-2.5">
                          <View
                            className="w-9 h-9 rounded-xl items-center justify-center"
                            style={{
                              backgroundColor: isDark ? 'rgba(245, 158, 11, 0.24)' : '#FEF3C7',
                            }}
                          >
                            <Zap size={17} color="#D97706" />
                          </View>
                          <ChevronRight size={15} color="#D97706" />
                        </View>
                        <Text
                          className="text-[12.5px] font-extrabold leading-4"
                          style={{ color: isDark ? '#FCD34D' : '#92400E' }}
                          numberOfLines={2}
                        >
                          {t('courseLearn.chapterChallenge')}
                        </Text>
                        <Text
                          className="text-[10.5px] font-semibold mt-1"
                          style={{ color: isDark ? '#FBBF24' : '#B45309' }}
                          numberOfLines={1}
                        >
                          {t('courseLearn.testAbility')}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        className="flex-1 rounded-2xl p-3.5 border"
                        style={{
                          backgroundColor: isDark ? 'rgba(99, 102, 241, 0.14)' : '#EEF2FF',
                          borderColor: isDark ? 'rgba(129, 140, 248, 0.32)' : '#C7D2FE',
                        }}
                        onPress={() => handleOpenModuleAssessment('post-mini')}
                        activeOpacity={0.82}
                      >
                        <View className="flex-row items-center justify-between mb-2.5">
                          <View
                            className="w-9 h-9 rounded-xl items-center justify-center"
                            style={{
                              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : '#E0E7FF',
                            }}
                          >
                            <Award size={17} color={colors.primary} />
                          </View>
                          <ChevronRight size={15} color={colors.primary} />
                        </View>
                        <Text
                          className="text-[12.5px] font-extrabold text-primary leading-4"
                          numberOfLines={2}
                        >
                          Post-mini Test
                        </Text>
                        <Text
                          className="text-[10.5px] font-semibold text-textSecondary mt-1"
                          numberOfLines={1}
                        >
                          {t('courseLearn.endOfChapterReview')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}

            {activeTab === 'notes' ? (
              <CourseLearnNotesPanel
                notes={lessonNotes}
                currentTimestampSec={player?.currentTime || 0}
                newNoteContent={newNoteContent}
                isAddingNote={isAddingNote}
                onChangeNote={setNewNoteContent}
                onAddNote={() => void handleAddNote()}
                onDeleteNote={handleDeleteNote}
                onSeekToTimestamp={(seconds) => {
                  if (player) {
                    seekVideoPlayer(player, seconds)
                  }
                }}
              />
            ) : null}

            {activeTab === 'qna' ? (
              <CourseLearnQnaPanel
                items={lessonQnA}
                newTitle={newQnATitle}
                newBody={newQnABody}
                isAsking={isAskingQnA}
                replyingId={replyingQnAId}
                replyText={replyText}
                isSubmittingReply={isSubmittingReply}
                onChangeTitle={setNewQnATitle}
                onChangeBody={setNewQnABody}
                onCreateQnA={() => void handleCreateQnA()}
                onUpvote={(id) => void handleUpvoteQnA(id)}
                onToggleReply={(id) => setReplyingQnAId(replyingQnAId === id ? null : id)}
                onChangeReplyText={setReplyText}
                onSubmitReply={(id) => void handleAddQnAAnswer(id)}
              />
            ) : null}

            {activeTab === 'syllabus' ? (
              <CourseLearnSyllabusPanel
                modules={modules}
                activeLessonId={activeLessonId}
                completedLessons={completedLessons}
                isModuleLockedById={isModuleLockedById}
                onSelectLesson={(les, modId) => {
                  handleSelectLesson(les, modId)
                  setActiveTab('content')
                }}
              />
            ) : null}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
