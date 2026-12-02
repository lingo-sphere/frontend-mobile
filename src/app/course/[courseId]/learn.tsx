// Màn hình học bài giảng chuyên biệt với trình phát video tùy biến hiện đại, giáo trình bài học, ghi chú và thảo luận cho ứng dụng di động
import { useState, useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Linking,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useVideoPlayer } from 'expo-video'
import { LessonVideoPlayer } from '@/features/courses/components/lesson.video.player'
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  MessageSquare,
  Send,
  Plus,
  ThumbsUp,
  Award,
  Zap,
  List,
  Clock,
  Sparkles,
  Check,
  FileText,
  ExternalLink,
  Trash2,
} from 'lucide-react-native'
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
import { useAuthStore } from '@/features/auth/store/auth.store'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { Lesson, CourseModule, LessonQuestion } from '@/types/api.types'
import { theme } from '@/styles/theme'
import { showToast, showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function CourseLearnScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string; lessonId?: string; moduleId?: string; t?: string }>()
  const courseId = params.courseId || ''

  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { data: course, isLoading, isError } = useCourseDetailQuery(courseId)
  const { isEnrolled: checkIsEnrolledByList } = useUserEnrollments(isAuthenticated)
  const isEnrolledInList = checkIsEnrolledByList(courseId) || (course?.slug ? checkIsEnrolledByList(course.slug) : false)

  const { data: enrollmentStatusRes } = useCourseEnrollmentStatusQuery(
    courseId,
    isAuthenticated && !isEnrolledInList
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

  const activeLessonId = selectedLessonId || (allLessons[0]?.lesson._id || '')

  const [activeTab, setActiveTab] = useState<'content' | 'notes' | 'qna' | 'syllabus'>('content')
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

  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  useEffect(() => {
    if (courseId) {
      courseService
        .getCourseProgressDetail(courseId)
        .then((res) => {
          if (res?.completed_lesson_ids) {
            setCompletedLessons(new Set(res.completed_lesson_ids))
          }
        })
        .catch(() => {})
    }
  }, [courseId])

  const currentLessonIndex = useMemo(() => {
    return allLessons.findIndex(
      (item) => item.lesson._id === activeLessonId
    )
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
    return (
      currentLesson.video_url ||
      (currentLesson as { videoUrl?: string }).videoUrl ||
      ''
    ).trim()
  }, [currentLesson?.video_url, (currentLesson as { videoUrl?: string })?.videoUrl])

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
    player.timeUpdateEventInterval = 0.25
    if (currentLoadedUrlRef.current !== effectiveVideoUrl) {
      currentLoadedUrlRef.current = effectiveVideoUrl
      player.replace(effectiveVideoUrl)
      player.play()
    }
  }, [player, effectiveVideoUrl])

  useEffect(() => {
    if (!player || !params.t) return
    const targetSec = Number(params.t)
    if (!isNaN(targetSec) && targetSec >= 0) {
      player.currentTime = targetSec
    }
  }, [player, params.t])

  useEffect(() => {
    const lesId = currentLesson?._id
    if (courseId && lesId) {
      courseService
        .getCourseNotes(courseId, lesId)
        .then(setLessonNotes)
        .catch(() => {})
      courseService
        .getCourseQnA(courseId, lesId)
        .then(setLessonQnA)
        .catch(() => {})
    }
  }, [courseId, currentLesson])

  const handleSelectLesson = (lesson: Lesson, moduleId: string) => {
    const lesId = lesson._id
    setSelectedLessonId(lesId)
    setActiveModuleId(moduleId)
    setQuizAnswers({})
    setQuizSubmitted(false)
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

  const handleCompleteLesson = async () => {
    if (!currentLesson) return
    const lesId = currentLesson._id
    setIsCompleting(true)
    try {
      await courseService.completeLesson({
        course_id: courseId,
        module_id: activeModuleId,
        lesson_id: lesId,
        is_completed: true,
      })
      setCompletedLessons((prev) => new Set(prev).add(lesId))
      showToast({
        type: 'success',
        title: t('courses.lessonCompletedTitle'),
        message: t('courses.lessonCompletedMsg'),
      })
    } catch {
      showAlert({
        title: t('common.notice', { defaultValue: 'Notice' }),
        message: t('courses.progressUpdateError'),
        type: 'error',
      })
    } finally {
      setIsCompleting(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !currentLesson) return
    const lesId = currentLesson._id
    setIsAddingNote(true)
    try {
      const created = await courseService.createCourseNote(courseId, {
        lesson_id: lesId,
        content: newNoteContent.trim(),
        timestamp: Math.floor(player?.currentTime || 0),
      })
      setLessonNotes((prev) => [created, ...prev])
      setNewNoteContent('')
      showToast({
        type: 'success',
        title: t('common.success'),
        message: t('courses.noteAddedSuccess'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('courses.noteAddError'),
        type: 'error',
      })
    } finally {
      setIsAddingNote(false)
    }
  }

  const handleDeleteNote = async (noteId: string) => {
    try {
      await courseService.deleteCourseNote(noteId)
      setLessonNotes((prev) => prev.filter((n) => n._id !== noteId))
      showToast({
        type: 'success',
        title: t('common.success'),
        message: t('courses.noteDeletedSuccess'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('notes.deleteError'),
        type: 'error',
      })
    }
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
      showToast({
        type: 'success',
        title: t('common.success'),
        message: t('courseLearn.qnaSubmitted'),
      })
    } catch {
      showAlert({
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
            ? { ...item, upvotes: res.upvotes ?? (item.upvotes + 1), upvoted: res.upvoted ?? true }
            : item
        )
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
          item._id === qnaId
            ? { ...item, answers: [...(item.answers || []), created] }
            : item
        )
      )
      setReplyText('')
      setReplyingQnAId(null)
      showToast({
        type: 'success',
        title: t('common.success'),
        message: t('courseLearn.replySubmitted'),
      })
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('courseLearn.replySubmitError'),
        type: 'error',
      })
    } finally {
      setIsSubmittingReply(false)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-textSecondary text-xs font-semibold">{t('courseLearn.preparingSpace')}</Text>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <BookOpen size={28} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary text-center mb-1">
          {t('courseLearn.lessonNotFound')}
        </Text>
        <Text className="text-xs text-textSecondary text-center mb-5 leading-5">
          {t('courseLearn.lessonNotFoundDesc')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-primaryForeground text-xs font-bold">{t('courseLearn.backToCourse')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const isCurrentLessonDone = currentLesson
    ? completedLessons.has(currentLesson._id)
    : false

  const completedCount = completedLessons.size
  const totalLessonCount = allLessons.length || 1
  const progressRatio = Math.min(100, Math.round((completedCount / totalLessonCount) * 100))

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 shrink-0"
          style={{ flexShrink: 0 }}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 mx-3 min-w-0 justify-center" style={{ minWidth: 0 }}>
          <View className="flex-row items-center gap-1.5 min-w-0" style={{ minWidth: 0 }}>
            <Text
              className="text-[11px] font-semibold text-textTertiary shrink"
              style={{ flexShrink: 1 }}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {course.title}
            </Text>
            <Text className="text-[10px] text-textTertiary shrink-0" style={{ flexShrink: 0 }}>•</Text>
            <Text className="text-[10px] font-bold text-primary shrink-0" style={{ flexShrink: 0 }}>
              {progressRatio}%
            </Text>
          </View>
          <Text className="text-xs font-bold text-textPrimary" numberOfLines={1} ellipsizeMode="tail">
            {currentLesson?.title || t('courseLearn.loadingLesson')}
          </Text>
        </View>

        <TouchableOpacity
          className={`w-9 h-9 rounded-xl items-center justify-center border shrink-0 ${
            activeTab === 'syllabus'
              ? 'bg-primary border-primary'
              : 'bg-primarySoft/60 border-primary/20'
          }`}
          style={{ flexShrink: 0 }}
          onPress={() => setActiveTab(activeTab === 'syllabus' ? 'content' : 'syllabus')}
          activeOpacity={0.75}
        >
          <List size={17} color={activeTab === 'syllabus' ? '#ffffff' : theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {!isEnrolled && currentLesson?.is_free_preview && (
        <View className="bg-primarySoft/80 px-4 py-2 flex-row items-center justify-between border-b border-primary/20">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={theme.colors.primary} />
            <Text className="text-[11px] font-bold text-primary">{t('courseLearn.trialBanner')}</Text>
          </View>
          <TouchableOpacity
            className="bg-primary px-3 py-1.5 rounded-lg shadow-sm"
            onPress={() => router.push('/cart')}
            activeOpacity={0.85}
          >
            <Text className="text-[11px] font-extrabold text-primaryForeground">{t('courseLearn.enrollCourse')}</Text>
          </TouchableOpacity>
        </View>
      )}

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
        onComplete={() => {
          if (currentLesson) {
            const lesId = currentLesson._id
            if (lesId && !completedLessons.has(lesId)) {
              handleCompleteLesson()
            }
          }
        }}
      />

      <View className="flex-row items-center justify-between px-4 py-2 bg-surface border-b border-border/80 gap-2">
        <TouchableOpacity
          className={`flex-row items-center gap-1 px-3 py-2 rounded-xl border border-border/70 ${
            hasPrevLesson ? 'bg-surfaceSubtle' : 'opacity-30 bg-surface'
          }`}
          disabled={!hasPrevLesson}
          onPress={handlePrevLesson}
          activeOpacity={0.7}
        >
          <ChevronLeft size={15} color={theme.colors.textPrimary} />
          <Text className="text-[11px] font-bold text-textPrimary">{t('courses.reviewLesson')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className={`flex-1 flex-row items-center justify-center gap-1.5 py-2 px-3 rounded-xl shadow-sm ${
            isCurrentLessonDone
              ? 'bg-successSoft border border-success/30'
              : 'bg-primary'
          }`}
          onPress={handleCompleteLesson}
          disabled={isCompleting}
          activeOpacity={0.85}
        >
          {isCompleting ? (
            <ActivityIndicator size="small" color={isCurrentLessonDone ? theme.colors.success : '#ffffff'} />
          ) : isCurrentLessonDone ? (
            <>
              <CheckCircle2 size={15} color={theme.colors.success} />
              <Text className="text-[11px] font-bold text-success">{t('courses.lessonCompletedDefault')}</Text>
            </>
          ) : (
            <>
              <Check size={15} color="#ffffff" strokeWidth={2.5} />
              <Text className="text-[11px] font-extrabold text-primaryForeground">{t('courses.lectureCompleted')}</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          className={`flex-row items-center gap-1 px-3 py-2 rounded-xl border border-border/70 ${
            hasNextLesson ? 'bg-surfaceSubtle' : 'opacity-30 bg-surface'
          }`}
          disabled={!hasNextLesson}
          onPress={handleNextLesson}
          activeOpacity={0.7}
        >
          <Text className="text-[11px] font-bold text-textPrimary">{t('courses.nextLesson')}</Text>
          <ChevronRight size={15} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View className="flex-row bg-surface border-b border-border/80 px-2 pt-1">
        <TouchableOpacity
          className={`flex-1 py-2.5 items-center ${
            activeTab === 'content' ? 'border-b-2 border-primary' : ''
          }`}
          onPress={() => setActiveTab('content')}
        >
          <Text
            className={`text-xs ${
              activeTab === 'content' ? 'font-extrabold text-primary' : 'font-semibold text-textSecondary'
            }`}
          >
            {t('courseLearn.tabContent')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-2.5 items-center ${
            activeTab === 'notes' ? 'border-b-2 border-primary' : ''
          }`}
          onPress={() => setActiveTab('notes')}
        >
          <Text
            className={`text-xs ${
              activeTab === 'notes' ? 'font-extrabold text-primary' : 'font-semibold text-textSecondary'
            }`}
          >
            {t('courseLearn.tabNotes', { count: lessonNotes.length })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-2.5 items-center ${
            activeTab === 'qna' ? 'border-b-2 border-primary' : ''
          }`}
          onPress={() => setActiveTab('qna')}
        >
          <Text
            className={`text-xs ${
              activeTab === 'qna' ? 'font-extrabold text-primary' : 'font-semibold text-textSecondary'
            }`}
          >
            {t('courseLearn.tabQna', { count: lessonQnA.length })}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-2.5 items-center ${
            activeTab === 'syllabus' ? 'border-b-2 border-primary' : ''
          }`}
          onPress={() => setActiveTab('syllabus')}
        >
          <Text
            className={`text-xs ${
              activeTab === 'syllabus' ? 'font-extrabold text-primary' : 'font-semibold text-textSecondary'
            }`}
          >
            {t('courseLearn.tabSyllabus')}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom, 24) }}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'content' && (
          <View className="gap-3.5">
            <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <View className="bg-primarySoft/70 px-2 py-0.5 rounded-md border border-primary/20">
                  <Text className="text-[10px] font-extrabold text-primary uppercase tracking-wide">
                    {t('courseLearn.lessonProgress', { current: currentLessonIndex + 1, total: allLessons.length })}
                  </Text>
                </View>
                {currentLesson?.duration_seconds ? (
                  <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2 py-0.5 rounded-md">
                    <Clock size={11} color={theme.colors.textTertiary} />
                    <Text className="text-[10px] font-semibold text-textTertiary">
                      {t('courseDetail.minutesUnit', { count: Math.round(currentLesson.duration_seconds / 60) })}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-sm font-extrabold text-textPrimary mb-2 leading-5">
                {currentLesson?.title}
              </Text>
              <Text className="text-xs text-textSecondary leading-5">
                {currentLesson?.description ||
                  currentLesson?.content_html ||
                  t('courses.theoryLessonTopic')}
              </Text>

              {currentLesson?.theory_file_url ? (
                <TouchableOpacity
                  className="flex-row items-center gap-2 bg-primarySoft px-3.5 py-2.5 rounded-xl border border-primary/20 mt-3 self-start"
                  onPress={() => {
                    const url = resolveMediaUrl(currentLesson.theory_file_url)
                    if (url) {
                      Linking.openURL(url).catch(() => {
                        showToast({ message: t('courseLearn.cannotOpenDoc'), type: 'error' })
                      })
                    }
                  }}
                  activeOpacity={0.8}
                >
                  <FileText size={16} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">{t('courseLearn.viewTheoryDoc')}</Text>
                  <ExternalLink size={13} color={theme.colors.primary} />
                </TouchableOpacity>
              ) : null}
            </View>

            {currentModule && (
              <View className="flex-row gap-2.5">
                <TouchableOpacity
                  className="flex-1 bg-amber-500/10 border border-amber-500/25 p-3 rounded-2xl flex-row items-center gap-2.5"
                  onPress={() => {
                    const hasChallenge = Boolean(
                      (Array.isArray(currentModule.challenge_questions) && currentModule.challenge_questions.length > 0) ||
                      ((currentModule.lessons || []).some((l: Lesson) => Array.isArray(l.questions) && l.questions.length > 0))
                    )
                    if (!hasChallenge) {
                      showAlert({
                        title: t('courseDetail.challengeUpdatingTitle'),
                        message: t('courseDetail.challengeUpdatingMsg'),
                        type: 'info',
                      })
                      return
                    }
                    showConfirm({
                      title: t('courseExam.startConfirmTitle'),
                      message: t('courseExam.startConfirmMsg', {
                        title: `${t('courseLearn.chapterChallenge')} - ${currentModule.title}`,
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
                            type: 'challenge',
                          },
                        })
                      },
                    })
                  }}
                  activeOpacity={0.8}
                >
                  <View className="w-8 h-8 rounded-xl bg-amber-500/20 items-center justify-center">
                    <Zap size={16} color={theme.colors.warning} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-amber-900">{t('courseLearn.chapterChallenge')}</Text>
                    <Text className="text-[10px] font-semibold text-amber-700">{t('courseLearn.testAbility')}</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 bg-primarySoft border border-primary/20 p-3 rounded-2xl flex-row items-center gap-2.5"
                  onPress={() => {
                    const hasPostMini = Boolean(
                      (Array.isArray(currentModule.post_mini_questions) && currentModule.post_mini_questions.length > 0) ||
                      ((currentModule.lessons || []).some((l: Lesson) => Array.isArray(l.questions) && l.questions.length > 0))
                    )
                    if (!hasPostMini) {
                      showAlert({
                        title: t('courseDetail.postMiniTestUpdatingTitle'),
                        message: t('courseDetail.postMiniTestUpdatingMsg'),
                        type: 'info',
                      })
                      return
                    }
                    showConfirm({
                      title: t('courseExam.startConfirmTitle'),
                      message: t('courseExam.startConfirmMsg', {
                        title: `Post-mini Test - ${currentModule.title}`,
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
                            type: 'post-mini',
                          },
                        })
                      },
                    })
                  }}
                  activeOpacity={0.8}
                >
                  <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center">
                    <Award size={16} color={theme.colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-extrabold text-primary">Post-mini Test</Text>
                    <Text className="text-[10px] font-semibold text-primary/70">{t('courseLearn.endOfChapterReview')}</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {currentLesson?.questions && currentLesson.questions.length > 0 && (
              <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
                <View className="flex-row items-center justify-between mb-3 pb-2 border-b border-border/60">
                  <Text className="text-xs font-extrabold text-textPrimary">
                    {t('courseLearn.reinforceQuestions', { count: currentLesson.questions.length })}
                  </Text>
                  <Text className="text-[10px] font-semibold text-textTertiary">
                    {quizSubmitted ? t('courseLearn.hasResult') : t('courseLearn.notSubmitted')}
                  </Text>
                </View>

                {currentLesson.questions.map((q: LessonQuestion, qIdx: number) => {
                  const qKey = q._id || `q-${qIdx}`
                  const selectedOpt = quizAnswers[qKey]
                  const qTitle = q.prompt || q.question_text || t('courseLearn.questionNumber', { number: qIdx + 1 })
                  const correctTarget = (q.correct_option || q.correct_answer || '').trim()

                  return (
                    <View key={qKey} className="mb-4 pb-3.5 border-b border-border/60 last:border-b-0 last:mb-1">
                      <Text className="text-xs font-bold text-textPrimary mb-2 leading-5">
                        {t('courseLearn.questionHeader', { number: qIdx + 1, title: qTitle })}
                      </Text>
                      <View className="gap-1.5">
                        {q.options?.map((opt, optIdx: number) => {
                          const optLetter = String.fromCharCode(65 + optIdx)
                          const isObj = typeof opt === 'object' && opt !== null
                          const optText = isObj ? (opt as { text?: string }).text || '' : String(opt)
                          const optKey = isObj ? (opt as { key?: string }).key || optLetter : optLetter

                          const isPicked = selectedOpt === optKey || selectedOpt === optText
                          const isCorrect =
                            correctTarget === optKey ||
                            correctTarget.toUpperCase() === optKey.toUpperCase() ||
                            correctTarget === optText

                          let optStyle = 'bg-surfaceSubtle border-border/70'
                          let textStyle = 'text-textPrimary font-medium'
                          let badgeBg = 'bg-surface border-border/70 text-textSecondary'

                          if (quizSubmitted) {
                            if (isCorrect) {
                              optStyle = 'bg-emerald-50 border-emerald-400'
                              textStyle = 'text-emerald-900 font-bold'
                              badgeBg = 'bg-emerald-500 border-emerald-500 text-white'
                            } else if (isPicked && !isCorrect) {
                              optStyle = 'bg-rose-50 border-rose-300'
                              textStyle = 'text-rose-900 font-medium'
                              badgeBg = 'bg-rose-500 border-rose-500 text-white'
                            }
                          } else if (isPicked) {
                            optStyle = 'bg-primarySoft/80 border-primary'
                            textStyle = 'text-primary font-bold'
                            badgeBg = 'bg-primary border-primary text-white'
                          }

                          return (
                            <TouchableOpacity
                              key={optIdx}
                              className={`flex-row items-center p-2.5 rounded-xl border ${optStyle}`}
                              onPress={() => {
                                if (!quizSubmitted) {
                                  setQuizAnswers((prev) => ({ ...prev, [qKey]: optKey }))
                                }
                              }}
                              activeOpacity={0.8}
                            >
                              <View className={`w-5 h-5 rounded-md items-center justify-center mr-2 border ${badgeBg}`}>
                                <Text className="text-[10px] font-extrabold">{optKey}</Text>
                              </View>
                              <Text className={`text-xs flex-1 ${textStyle}`}>{optText}</Text>
                            </TouchableOpacity>
                          )
                        })}
                      </View>
                    </View>
                  )
                })}

                <TouchableOpacity
                  className="bg-primary py-2.5 rounded-xl items-center mt-2 shadow-sm"
                  onPress={() => {
                    const totalCount = currentLesson.questions?.length ?? 0
                    const answeredCount = Object.keys(quizAnswers).length
                    showConfirm({
                      title: t('courseExam.submitQuizTitle'),
                      message: t('courseExam.submitQuizMsg', {
                        answered: answeredCount,
                        total: totalCount,
                      }),
                      confirmText: t('toeicExam.submitExamConfirm'),
                      cancelText: t('toeicExam.continueExam'),
                      variant: 'primary',
                      onConfirm: () => setQuizSubmitted(true),
                    })
                  }}
                  disabled={quizSubmitted}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-extrabold text-primaryForeground">
                    {quizSubmitted ? t('courseLearn.checkedAnswers') : t('courseLearn.submitQuiz')}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {activeTab === 'notes' && (
          <View className="gap-3.5">
            <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-extrabold text-textPrimary">{t('courseLearn.addNoteTitle')}</Text>
                <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                  <Text className="text-[10px] font-bold text-primary">
                    {t('courseLearn.timestampMarker', { time: `${Math.floor((player?.currentTime || 0) / 60)}:${Math.floor((player?.currentTime || 0) % 60).toString().padStart(2, '0')}` })}
                  </Text>
                </View>
              </View>
              <TextInput
                className="bg-surfaceSubtle border border-border/80 rounded-xl p-3 text-xs text-textPrimary h-20 mb-3"
                placeholder={t("courseLearn.notePlaceholder")}
                placeholderTextColor={theme.colors.textDisabled}
                multiline
                value={newNoteContent}
                onChangeText={setNewNoteContent}
              />
              <TouchableOpacity
                className="bg-primary py-2.5 rounded-xl items-center flex-row justify-center gap-1.5 shadow-sm"
                onPress={handleAddNote}
                disabled={isAddingNote || !newNoteContent.trim()}
                activeOpacity={0.85}
              >
                {isAddingNote ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Plus size={15} color="#ffffff" />
                    <Text className="text-xs font-extrabold text-primaryForeground">{t('courseLearn.saveNoteBtn')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View className="gap-2.5">
              {lessonNotes.map((note) => (
                <View key={note._id} className="bg-surface rounded-2xl p-3.5 border border-border/80 shadow-sm">
                  <View className="flex-row items-center justify-between mb-1.5">
                    <TouchableOpacity
                      onPress={() => {
                        if (player) {
                          player.currentTime = note.timestamp
                        }
                      }}
                      className="bg-primarySoft px-2.5 py-1 rounded-md flex-row items-center gap-1"
                      activeOpacity={0.7}
                    >
                      <Clock size={11} color={theme.colors.primary} />
                      <Text className="text-[11px] font-bold text-primary">
                        {Math.floor(note.timestamp / 60)}:{(note.timestamp % 60).toString().padStart(2, '0')}
                      </Text>
                    </TouchableOpacity>

                    <View className="flex-row items-center gap-2">
                      <Text className="text-[10px] text-textTertiary font-medium">
                        {new Date(note.created_at).toLocaleDateString('vi-VN')}
                      </Text>
                      <TouchableOpacity
                        onPress={() => handleDeleteNote(note._id)}
                        className="w-7 h-7 rounded-md bg-error/10 items-center justify-center"
                        activeOpacity={0.7}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Trash2 size={12} color={theme.colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text className="text-xs text-textPrimary leading-5 font-normal">{note.content}</Text>
                </View>
              ))}
              {lessonNotes.length === 0 && (
                <View className="bg-surface rounded-2xl p-6 border border-border/80 items-center justify-center">
                  <Text className="text-xs text-textTertiary font-medium">
                    {t('courseLearn.noNotesYet')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {activeTab === 'qna' && (
          <View className="gap-3.5">
            <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
              <Text className="text-xs font-extrabold text-textPrimary mb-2">{t('courseLearn.askQuestionTitle')}</Text>
              <TextInput
                className="bg-surfaceSubtle border border-border/80 rounded-xl px-3 py-2 text-xs text-textPrimary mb-2"
                placeholder={t("courseLearn.questionTitlePlaceholder")}
                placeholderTextColor={theme.colors.textDisabled}
                value={newQnATitle}
                onChangeText={setNewQnATitle}
              />
              <TextInput
                className="bg-surfaceSubtle border border-border/80 rounded-xl p-3 text-xs text-textPrimary h-16 mb-3"
                placeholder={t("courseLearn.questionDetailPlaceholder")}
                placeholderTextColor={theme.colors.textDisabled}
                multiline
                value={newQnABody}
                onChangeText={setNewQnABody}
              />
              <TouchableOpacity
                className="bg-primary py-2.5 rounded-xl items-center shadow-sm"
                onPress={handleCreateQnA}
                disabled={isAskingQnA || !newQnATitle.trim()}
                activeOpacity={0.85}
              >
                {isAskingQnA ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-xs font-extrabold text-primaryForeground">{t('courseLearn.sendQuestionBtn')}</Text>
                )}
              </TouchableOpacity>
            </View>

            <View className="gap-3">
              {lessonQnA.map((item) => (
                <View key={item._id} className="bg-surface rounded-2xl p-3.5 border border-border/80 shadow-sm">
                  <View className="flex-row items-center justify-between mb-1.5">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-6 h-6 rounded-full bg-primarySoft items-center justify-center">
                        <Text className="text-[10px] font-extrabold text-primary">
                          {(item.author_name || 'H').charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <Text className="text-xs font-bold text-textPrimary">{item.author_name}</Text>
                    </View>
                    <TouchableOpacity
                      className={`flex-row items-center gap-1 px-2 py-0.5 rounded-full border ${
                        item.upvoted ? 'bg-primarySoft border-primary' : 'bg-surfaceSubtle border-border'
                      }`}
                      onPress={() => handleUpvoteQnA(item._id)}
                      activeOpacity={0.7}
                    >
                      <ThumbsUp size={11} color={item.upvoted ? theme.colors.primary : theme.colors.textTertiary} />
                      <Text className="text-[10px] font-bold text-textSecondary">{item.upvotes}</Text>
                    </TouchableOpacity>
                  </View>
                  <Text className="text-xs font-extrabold text-textPrimary mb-1">{item.title}</Text>
                  <Text className="text-xs text-textSecondary leading-5 mb-2">{item.body}</Text>

                  {item.answers && item.answers.length > 0 && (
                    <View className="bg-surfaceSubtle rounded-xl p-3 gap-2 mt-1 border border-border/60">
                      {item.answers.map((ans, aIdx) => (
                        <View key={ans._id || aIdx} className="border-b border-border/60 pb-1.5 last:border-b-0 last:pb-0">
                          <Text className="text-[11px] font-extrabold text-primary">
                            {ans.author || t('courseLearn.tutorOrStudent')}
                          </Text>
                          <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">{ans.body}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <TouchableOpacity
                    className="mt-2.5 pt-2 border-t border-border/60 flex-row items-center gap-1.5"
                    onPress={() => setReplyingQnAId(replyingQnAId === item._id ? null : item._id)}
                    activeOpacity={0.7}
                  >
                    <MessageSquare size={12} color={theme.colors.primary} />
                    <Text className="text-[11px] font-bold text-primary">
                      {replyingQnAId === item._id ? t('courseLearn.closeReply') : t('courseLearn.replyDiscussion')}
                    </Text>
                  </TouchableOpacity>

                  {replyingQnAId === item._id && (
                    <View className="mt-2 flex-row gap-2">
                      <TextInput
                        className="flex-1 bg-surfaceSubtle border border-border rounded-xl px-3 py-2 text-xs text-textPrimary"
                        placeholder={t("courseLearn.replyPlaceholder")}
                        placeholderTextColor={theme.colors.textDisabled}
                        value={replyText}
                        onChangeText={setReplyText}
                      />
                      <TouchableOpacity
                        className="bg-primary px-3.5 rounded-xl items-center justify-center shadow-sm"
                        onPress={() => handleAddQnAAnswer(item._id)}
                        disabled={isSubmittingReply || !replyText.trim()}
                        activeOpacity={0.85}
                      >
                        {isSubmittingReply ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Send size={13} color="#ffffff" />
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
              {lessonQnA.length === 0 && (
                <View className="bg-surface rounded-2xl p-6 border border-border/80 items-center justify-center">
                  <Text className="text-xs text-textTertiary font-medium">
                    {t('courseLearn.noQuestionsYet')}
                  </Text>
                </View>
              )}
            </View>
          </View>
        )}

        {activeTab === 'syllabus' && (
          <View className="gap-3">
            {modules.map((mod, mIdx) => {
              const modKey = mod._id
              const modLessons = mod.lessons || []
              return (
                <View key={modKey} className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-xs font-extrabold text-primary">
                      {t('courseLearn.chapterTitle', { number: mIdx + 1, title: mod.title })}
                    </Text>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-semibold text-textTertiary">
                        {t('courseLearn.lessonsCount', { count: modLessons.length })}
                      </Text>
                    </View>
                  </View>
                  <View className="gap-1.5 mt-2.5">
                    {modLessons.map((les, lIdx) => {
                      const lesKey = les._id
                      const isCurrent = lesKey === activeLessonId
                      const isDone = completedLessons.has(lesKey)
                      return (
                        <TouchableOpacity
                          key={lesKey}
                          className={`flex-row items-center justify-between p-3 rounded-xl border ${
                            isCurrent
                              ? 'bg-primarySoft/80 border-primary'
                              : 'bg-surfaceSubtle border-border/70'
                          }`}
                          onPress={() => handleSelectLesson(les, modKey)}
                          activeOpacity={0.75}
                        >
                          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                            {isDone ? (
                              <View className="w-6 h-6 rounded-full bg-successSoft items-center justify-center">
                                <CheckCircle2 size={14} color={theme.colors.success} />
                              </View>
                            ) : isCurrent ? (
                              <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
                                <Play size={12} color="#ffffff" />
                              </View>
                            ) : (
                              <View className="w-6 h-6 rounded-full bg-surface items-center justify-center border border-border">
                                <BookOpen size={12} color={theme.colors.textTertiary} />
                              </View>
                            )}
                            <Text
                              className={`text-xs ${
                                isCurrent ? 'font-extrabold text-primary' : 'font-semibold text-textPrimary'
                              }`}
                              numberOfLines={1}
                            >
                              {lIdx + 1}. {les.title}
                            </Text>
                          </View>
                          {les.duration_seconds ? (
                            <Text className="text-[10px] font-semibold text-textTertiary">
                              {Math.round(les.duration_seconds / 60)}p
                            </Text>
                          ) : null}
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
