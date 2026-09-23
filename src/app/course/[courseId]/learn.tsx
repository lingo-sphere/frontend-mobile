// Màn hình học bài giảng chuyên biệt với trình phát video native, giáo trình bài học, ghi chú và thảo luận cho ứng dụng di động
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { useVideoPlayer, VideoView } from 'expo-video'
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
import { API_CONFIG } from '@/config/api.config'
import type { Lesson, CourseModule, LessonQuestion } from '@/types/api.types'
import { theme } from '@/styles/theme'

export default function CourseLearnScreen() {
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ courseId: string; lessonId?: string; moduleId?: string }>()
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
      const modId = mod._id || mod.id || ''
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

  const activeLessonId = selectedLessonId || (allLessons[0]?.lesson._id || allLessons[0]?.lesson.id || '')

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
      (item) => (item.lesson._id || item.lesson.id) === activeLessonId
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
      return modules.find((m) => (m._id || m.id) === modId) || null
    }
    return modules[0] || null
  }, [allLessons, currentLessonIndex, modules])

  const hasPrevLesson = currentLessonIndex > 0
  const hasNextLesson = currentLessonIndex >= 0 && currentLessonIndex < allLessons.length - 1

  const effectiveVideoUrl = useMemo(() => {
    if (!currentLesson) return ''
    const raw = (
      currentLesson.video_url ||
      (currentLesson as { videoUrl?: string }).videoUrl ||
      ''
    ).trim()
    if (!raw) return ''

    const apiBase = (API_CONFIG.BASE_URL ?? '').replace(/\/+$/, '')
    if (raw.startsWith('/')) {
      return `${apiBase}${raw}`
    }
    if (
      raw.includes('pub-') ||
      raw.includes('r2.cloudflarestorage.com') ||
      raw.includes('.r2.dev')
    ) {
      try {
        const parsed = new URL(raw)
        return `${apiBase}/media/stream${parsed.pathname}`
      } catch {
        return raw
      }
    }
    return raw
  }, [currentLesson])

  const player = useVideoPlayer(effectiveVideoUrl || null, (p) => {
    p.loop = false
    if (effectiveVideoUrl) {
      p.play()
    }
  })

  useEffect(() => {
    if (player && effectiveVideoUrl) {
      player.replace(effectiveVideoUrl)
      player.play()
    }
  }, [player, effectiveVideoUrl])

  useEffect(() => {
    const lesId = currentLesson?._id || currentLesson?.id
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
    const lesId = lesson._id || lesson.id || ''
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
    const lesId = currentLesson._id || currentLesson.id || ''
    setIsCompleting(true)
    try {
      await courseService.completeLesson({
        course_id: courseId,
        module_id: activeModuleId,
        lesson_id: lesId,
        is_completed: true,
      })
      setCompletedLessons((prev) => new Set(prev).add(lesId))
      Alert.alert('Chúc mừng!', 'Bạn đã hoàn thành bài học này.')
    } catch {
      Alert.alert('Thông báo', 'Không thể cập nhật tiến độ bài học. Vui lòng thử lại.')
    } finally {
      setIsCompleting(false)
    }
  }

  const handleAddNote = async () => {
    if (!newNoteContent.trim() || !currentLesson) return
    const lesId = currentLesson._id || currentLesson.id || ''
    setIsAddingNote(true)
    try {
      const created = await courseService.createCourseNote(courseId, {
        lesson_id: lesId,
        content: newNoteContent.trim(),
        timestamp: Math.floor(player?.currentTime || 0),
      })
      setLessonNotes((prev) => [created, ...prev])
      setNewNoteContent('')
    } catch {
      Alert.alert('Lỗi', 'Không thể thêm ghi chú. Vui lòng thử lại.')
    } finally {
      setIsAddingNote(false)
    }
  }

  const handleCreateQnA = async () => {
    if (!newQnATitle.trim() || !currentLesson) return
    const lesId = currentLesson._id || currentLesson.id || ''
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
      Alert.alert('Lỗi', 'Không thể đăng câu hỏi. Vui lòng thử lại.')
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
    } catch {
      Alert.alert('Lỗi', 'Không thể gửi câu trả lời. Vui lòng thử lại.')
    } finally {
      setIsSubmittingReply(false)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="text-textSecondary text-sm mt-3 font-semibold">Đang chuẩn bị bài học...</Text>
      </SafeAreaView>
    )
  }

  if (isError || !course) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <Text className="text-base font-bold text-textPrimary text-center mb-2">
          Không tìm thấy bài giảng
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-2.5 rounded-lg mt-3"
          onPress={() => router.back()}
        >
          <Text className="text-primaryForeground font-semibold">Quay lại khóa học</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const isCurrentLessonDone = currentLesson
    ? completedLessons.has(currentLesson._id || currentLesson.id || '')
    : false

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border">
        <TouchableOpacity
          className="p-1"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 mx-3">
          <Text className="text-xs text-textTertiary" numberOfLines={1}>
            {course.title}
          </Text>
          <Text className="text-sm font-bold text-textPrimary" numberOfLines={1}>
            {currentLesson?.title || 'Đang tải bài giảng...'}
          </Text>
        </View>
        <TouchableOpacity
          className="p-2 rounded-lg bg-surfaceSubtle border border-border"
          onPress={() => setActiveTab('syllabus')}
        >
          <List size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {!isEnrolled && currentLesson?.is_free_preview && (
        <View className="bg-primarySoft px-4 py-2 flex-row items-center justify-between border-b border-primary/20">
          <Text className="text-xs font-semibold text-primary">✨ Đang học thử bài giảng mẫu</Text>
          <TouchableOpacity
            className="bg-primary px-3 py-1 rounded-md"
            onPress={() => router.push('/cart')}
          >
            <Text className="text-[11px] font-bold text-primaryForeground">Mua khóa học</Text>
          </TouchableOpacity>
        </View>
      )}

      <View className="bg-black w-full aspect-video justify-center items-center">
        {effectiveVideoUrl ? (
          <VideoView
            style={{ width: '100%', height: '100%' }}
            player={player}
            allowsPictureInPicture
            contentFit="contain"
            nativeControls
          />
        ) : (
          <View className="items-center justify-center p-6">
            <BookOpen size={48} color="#94a3b8" />
            <Text className="text-white text-sm font-bold mt-3 text-center">
              Bài học lý thuyết & Giáo trình chuyên đề
            </Text>
            <Text className="text-slate-400 text-xs mt-1 text-center">
              Đọc tóm tắt lý thuyết và làm bài tập thực hành bên dưới
            </Text>
          </View>
        )}
      </View>

      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border">
        <TouchableOpacity
          className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border border-border ${
            hasPrevLesson ? 'bg-surfaceSubtle' : 'opacity-40'
          }`}
          disabled={!hasPrevLesson}
          onPress={handlePrevLesson}
        >
          <ChevronLeft size={16} color={theme.colors.textPrimary} />
          <Text className="text-xs font-semibold text-textPrimary">Bài trước</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className={`flex-row items-center gap-1.5 px-4 py-2 rounded-lg ${
            isCurrentLessonDone ? 'bg-successSoft border border-success/30' : 'bg-primary'
          }`}
          onPress={handleCompleteLesson}
          disabled={isCompleting}
        >
          {isCompleting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : isCurrentLessonDone ? (
            <>
              <CheckCircle2 size={16} color={theme.colors.success} />
              <Text className="text-xs font-bold text-success">Đã hoàn thành</Text>
            </>
          ) : (
            <>
              <CheckCircle2 size={16} color="#ffffff" />
              <Text className="text-xs font-bold text-primaryForeground">Đánh dấu hoàn thành</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          className={`flex-row items-center gap-1 px-3 py-1.5 rounded-lg border border-border ${
            hasNextLesson ? 'bg-surfaceSubtle' : 'opacity-40'
          }`}
          disabled={!hasNextLesson}
          onPress={handleNextLesson}
        >
          <Text className="text-xs font-semibold text-textPrimary">Bài sau</Text>
          <ChevronRight size={16} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <View className="flex-row border-b border-border bg-surfaceSubtle">
        <TouchableOpacity
          className={`flex-1 py-3 items-center ${activeTab === 'content' ? 'border-b-2 border-primary bg-surface' : ''}`}
          onPress={() => setActiveTab('content')}
        >
          <Text
            className={`text-xs font-bold ${
              activeTab === 'content' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Nội dung
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-3 items-center ${activeTab === 'notes' ? 'border-b-2 border-primary bg-surface' : ''}`}
          onPress={() => setActiveTab('notes')}
        >
          <Text
            className={`text-xs font-bold ${
              activeTab === 'notes' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Ghi chú ({lessonNotes.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-3 items-center ${activeTab === 'qna' ? 'border-b-2 border-primary bg-surface' : ''}`}
          onPress={() => setActiveTab('qna')}
        >
          <Text
            className={`text-xs font-bold ${
              activeTab === 'qna' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Hỏi đáp ({lessonQnA.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-3 items-center ${activeTab === 'syllabus' ? 'border-b-2 border-primary bg-surface' : ''}`}
          onPress={() => setActiveTab('syllabus')}
        >
          <Text
            className={`text-xs font-bold ${
              activeTab === 'syllabus' ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            Giáo trình
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom, 24) }}
      >
        {activeTab === 'content' && (
          <View className="gap-4">
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center gap-2 mb-2">
                <View className="bg-primarySoft px-2 py-0.5 rounded">
                  <Text className="text-[11px] font-bold text-primary">
                    Bài {currentLessonIndex + 1} / {allLessons.length}
                  </Text>
                </View>
                {currentLesson?.duration_seconds ? (
                  <View className="flex-row items-center gap-1">
                    <Clock size={12} color={theme.colors.textTertiary} />
                    <Text className="text-[11px] text-textTertiary">
                      {Math.round(currentLesson.duration_seconds / 60)} phút
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text className="text-base font-bold text-textPrimary mb-2">
                {currentLesson?.title}
              </Text>
              <Text className="text-[13px] text-textSecondary leading-5">
                {currentLesson?.description ||
                  currentLesson?.content_html ||
                  'Nội dung lý thuyết chuyên sâu và bài tập củng cố được đính kèm trong bài giảng.'}
              </Text>
            </View>

            {currentModule && (
              <View className="flex-row gap-2">
                <TouchableOpacity
                  className="flex-1 bg-amber-50 border border-amber-200 p-3 rounded-xl flex-row items-center gap-2"
                  onPress={() =>
                    router.push({
                      pathname: '/course/[courseId]/exam',
                      params: {
                        courseId,
                        moduleId: currentModule._id || currentModule.id,
                        type: 'challenge',
                      },
                    })
                  }
                >
                  <Zap size={16} color="#d97706" />
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-amber-900">Thử thách vượt cấp</Text>
                    <Text className="text-[10px] text-amber-700">Kiểm tra năng lực chương</Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-1 bg-indigo-50 border border-indigo-200 p-3 rounded-xl flex-row items-center gap-2"
                  onPress={() =>
                    router.push({
                      pathname: '/course/[courseId]/exam',
                      params: {
                        courseId,
                        moduleId: currentModule._id || currentModule.id,
                        type: 'post-mini',
                      },
                    })
                  }
                >
                  <Award size={16} color="#4f46e5" />
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-indigo-900">Post-mini Test</Text>
                    <Text className="text-[10px] text-indigo-700">Đánh giá cuối chương</Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {currentLesson?.questions && currentLesson.questions.length > 0 && (
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-sm font-bold text-textPrimary mb-3">
                  Câu hỏi củng cố ({currentLesson.questions.length} câu)
                </Text>
                {currentLesson.questions.map((q: LessonQuestion, qIdx: number) => {
                  const qKey = q._id || `q-${qIdx}`
                  const selectedOpt = quizAnswers[qKey]
                  return (
                    <View key={qKey} className="mb-4 pb-4 border-b border-border">
                      <Text className="text-xs font-bold text-textPrimary mb-2">
                        Câu {qIdx + 1}: {q.question_text}
                      </Text>
                      <View className="gap-1.5">
                        {q.options?.map((opt: string, optIdx: number) => {
                          const isPicked = selectedOpt === opt
                          const isCorrect = q.correct_answer === opt
                          let optBg = 'bg-surfaceSubtle border-border'
                          if (quizSubmitted) {
                            if (isCorrect) optBg = 'bg-emerald-50 border-emerald-400'
                            else if (isPicked && !isCorrect) optBg = 'bg-rose-50 border-rose-400'
                          } else if (isPicked) {
                            optBg = 'bg-primarySoft border-primary'
                          }

                          return (
                            <TouchableOpacity
                              key={optIdx}
                              className={`p-2.5 rounded-lg border ${optBg}`}
                              onPress={() => {
                                if (!quizSubmitted) {
                                  setQuizAnswers((prev) => ({ ...prev, [qKey]: opt }))
                                }
                              }}
                            >
                              <Text className="text-xs text-textPrimary">{opt}</Text>
                            </TouchableOpacity>
                          )
                        })}
                      </View>
                    </View>
                  )
                })}
                <TouchableOpacity
                  className="bg-primary py-2.5 rounded-lg items-center mt-1"
                  onPress={() => setQuizSubmitted(true)}
                  disabled={quizSubmitted}
                >
                  <Text className="text-xs font-bold text-primaryForeground">
                    {quizSubmitted ? 'Đã kiểm tra đáp án' : 'Nộp bài kiểm tra'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {activeTab === 'notes' && (
          <View className="gap-4">
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-xs font-bold text-textPrimary mb-2">Thêm ghi chú bài học</Text>
              <TextInput
                className="bg-surfaceSubtle border border-border rounded-lg p-3 text-xs text-textPrimary h-20 mb-3"
                placeholder="Nhập nội dung ghi nhớ cho bài học này..."
                placeholderTextColor={theme.colors.textDisabled}
                multiline
                value={newNoteContent}
                onChangeText={setNewNoteContent}
              />
              <TouchableOpacity
                className="bg-primary py-2.5 rounded-lg items-center flex-row justify-center gap-1"
                onPress={handleAddNote}
                disabled={isAddingNote || !newNoteContent.trim()}
              >
                {isAddingNote ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Plus size={16} color="#ffffff" />
                    <Text className="text-xs font-bold text-primaryForeground">Lưu ghi chú</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View className="gap-2">
              {lessonNotes.map((note) => (
                <View key={note._id} className="bg-surface rounded-xl p-3.5 border border-border">
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="bg-primarySoft px-2 py-0.5 rounded">
                      <Text className="text-[10px] font-bold text-primary">
                        {Math.floor(note.timestamp / 60)}:{(note.timestamp % 60).toString().padStart(2, '0')}
                      </Text>
                    </View>
                    <Text className="text-[10px] text-textTertiary">
                      {new Date(note.created_at).toLocaleDateString('vi-VN')}
                    </Text>
                  </View>
                  <Text className="text-xs text-textPrimary leading-5">{note.content}</Text>
                </View>
              ))}
              {lessonNotes.length === 0 && (
                <Text className="text-xs text-textTertiary italic text-center py-4">
                  Chưa có ghi chú nào cho bài học này.
                </Text>
              )}
            </View>
          </View>
        )}

        {activeTab === 'qna' && (
          <View className="gap-4">
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-xs font-bold text-textPrimary mb-2">Đặt câu hỏi thảo luận</Text>
              <TextInput
                className="bg-surfaceSubtle border border-border rounded-lg p-2.5 text-xs text-textPrimary mb-2"
                placeholder="Tiêu đề câu hỏi..."
                placeholderTextColor={theme.colors.textDisabled}
                value={newQnATitle}
                onChangeText={setNewQnATitle}
              />
              <TextInput
                className="bg-surfaceSubtle border border-border rounded-lg p-2.5 text-xs text-textPrimary h-16 mb-3"
                placeholder="Chi tiết câu hỏi thắc mắc..."
                placeholderTextColor={theme.colors.textDisabled}
                multiline
                value={newQnABody}
                onChangeText={setNewQnABody}
              />
              <TouchableOpacity
                className="bg-primary py-2 rounded-lg items-center"
                onPress={handleCreateQnA}
                disabled={isAskingQnA || !newQnATitle.trim()}
              >
                {isAskingQnA ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text className="text-xs font-bold text-primaryForeground">Gửi câu hỏi</Text>
                )}
              </TouchableOpacity>
            </View>

            <View className="gap-3">
              {lessonQnA.map((item) => (
                <View key={item._id} className="bg-surface rounded-xl p-4 border border-border">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-xs font-bold text-textPrimary">{item.author_name}</Text>
                    <TouchableOpacity
                      className={`flex-row items-center gap-1 px-2 py-0.5 rounded-full border ${
                        item.upvoted ? 'bg-primarySoft border-primary' : 'bg-surfaceSubtle border-border'
                      }`}
                      onPress={() => handleUpvoteQnA(item._id)}
                    >
                      <ThumbsUp size={11} color={item.upvoted ? theme.colors.primary : theme.colors.textTertiary} />
                      <Text className="text-[10px] font-bold text-textSecondary">{item.upvotes}</Text>
                    </TouchableOpacity>
                  </View>
                  <Text className="text-xs font-bold text-textPrimary mb-1">{item.title}</Text>
                  <Text className="text-xs text-textSecondary leading-5 mb-2">{item.body}</Text>

                  {item.answers && item.answers.length > 0 && (
                    <View className="bg-surfaceSubtle rounded-lg p-3 gap-2 mt-2">
                      {item.answers.map((ans, aIdx) => (
                        <View key={ans._id || aIdx} className="border-b border-border pb-1.5 last:border-b-0">
                          <Text className="text-[11px] font-bold text-textPrimary">
                            {ans.author || 'Gia sư / Học viên'}
                          </Text>
                          <Text className="text-[11px] text-textSecondary leading-4">{ans.body}</Text>
                        </View>
                      ))}
                    </View>
                  )}

                  <TouchableOpacity
                    className="mt-2 pt-2 border-t border-border flex-row items-center gap-1"
                    onPress={() => setReplyingQnAId(replyingQnAId === item._id ? null : item._id)}
                  >
                    <MessageSquare size={12} color={theme.colors.primary} />
                    <Text className="text-[11px] font-semibold text-primary">
                      {replyingQnAId === item._id ? 'Đóng phản hồi' : 'Trả lời thảo luận'}
                    </Text>
                  </TouchableOpacity>

                  {replyingQnAId === item._id && (
                    <View className="mt-2 flex-row gap-2">
                      <TextInput
                        className="flex-1 bg-surfaceSubtle border border-border rounded-lg px-2.5 py-1.5 text-xs text-textPrimary"
                        placeholder="Nhập câu trả lời..."
                        placeholderTextColor={theme.colors.textDisabled}
                        value={replyText}
                        onChangeText={setReplyText}
                      />
                      <TouchableOpacity
                        className="bg-primary px-3 rounded-lg items-center justify-center"
                        onPress={() => handleAddQnAAnswer(item._id)}
                        disabled={isSubmittingReply || !replyText.trim()}
                      >
                        {isSubmittingReply ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Send size={14} color="#ffffff" />
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))}
              {lessonQnA.length === 0 && (
                <Text className="text-xs text-textTertiary italic text-center py-4">
                  Chưa có câu hỏi thảo luận nào.
                </Text>
              )}
            </View>
          </View>
        )}

        {activeTab === 'syllabus' && (
          <View className="gap-3">
            {modules.map((mod, mIdx) => {
              const modKey = mod._id || mod.id || `mod-${mIdx}`
              const modLessons = mod.lessons || []
              return (
                <View key={modKey} className="bg-surface rounded-2xl p-4 border border-border">
                  <Text className="text-xs font-bold text-primary mb-1">
                    Chương {mIdx + 1}: {mod.title}
                  </Text>
                  <Text className="text-[11px] text-textTertiary mb-3">
                    {modLessons.length} bài học
                  </Text>
                  <View className="gap-1.5">
                    {modLessons.map((les, lIdx) => {
                      const lesKey = les._id || les.id || `les-${lIdx}`
                      const isCurrent = lesKey === activeLessonId
                      const isDone = completedLessons.has(lesKey)
                      return (
                        <TouchableOpacity
                          key={lesKey}
                          className={`flex-row items-center justify-between p-3 rounded-xl border ${
                            isCurrent
                              ? 'bg-primarySoft border-primary'
                              : 'bg-surfaceSubtle border-border'
                          }`}
                          onPress={() => handleSelectLesson(les, modKey)}
                        >
                          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                            {isDone ? (
                              <CheckCircle2 size={16} color={theme.colors.success} />
                            ) : isCurrent ? (
                              <Play size={16} color={theme.colors.primary} />
                            ) : (
                              <BookOpen size={16} color={theme.colors.textTertiary} />
                            )}
                            <Text
                              className={`text-xs ${
                                isCurrent ? 'font-bold text-primary' : 'font-semibold text-textPrimary'
                              }`}
                              numberOfLines={1}
                            >
                              {lIdx + 1}. {les.title}
                            </Text>
                          </View>
                          {les.duration_seconds ? (
                            <Text className="text-[10px] text-textTertiary">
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
