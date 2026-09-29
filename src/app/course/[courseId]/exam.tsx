// Màn hình thi tốt nghiệp, kiểm tra vượt cấp và làm bài Post-mini Test cuối chương kèm trợ lý AI giải thích lỗi sai
import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native'
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bot,
  X,
  BookOpen,
} from 'lucide-react-native'
import { useCourseDetailQuery } from '@/features/courses/hooks/use.courses.query'
import { courseService } from '@/features/courses/services/course.service'
import { theme } from '@/styles/theme'

interface QuestionItem {
  id: string
  questionNumber: number
  questionText: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
  category?: string
}

function parseOption(opt: unknown, optIdx: number): { key: string; text: string } {
  const fallbackKey = String.fromCharCode(65 + optIdx)
  if (typeof opt === 'string') {
    return { key: fallbackKey, text: opt }
  }
  if (opt && typeof opt === 'object') {
    const o = opt as Record<string, unknown>
    const key = typeof o.key === 'string' && o.key.trim() ? o.key.trim() : fallbackKey
    let text = ''
    if (typeof o.text === 'string') {
      text = o.text
    } else if (typeof o.text_en === 'string') {
      text = o.text_en
    } else if (typeof o.text_vi === 'string') {
      text = o.text_vi
    } else if (typeof o.content === 'string') {
      text = o.content
    } else if (typeof o.title === 'string') {
      text = o.title
    } else if (typeof o.label === 'string') {
      text = o.label
    } else if (typeof o.value === 'string') {
      text = o.value
    } else if (o.text && typeof o.text === 'object') {
      const sub = o.text as Record<string, unknown>
      text = String(sub.en || sub.vi || sub.text || '')
    } else {
      text = String(o.text ?? '')
    }
    return { key, text }
  }
  return { key: fallbackKey, text: String(opt ?? '') }
}

function parseQuestionText(raw: unknown, defaultIndex: number): string {
  if (typeof raw === 'string') return raw
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    return String(o.text || o.title || o.content || o.question_text || o.question || `Câu hỏi ${defaultIndex}`)
  }
  return `Câu hỏi ${defaultIndex}`
}

export default function CourseExamScreen() {
  const router = useRouter()
  const navigation = useNavigation()
  const params = useLocalSearchParams<{ courseId: string; moduleId?: string; type?: string }>()
  const courseId = params.courseId || ''
  const moduleId = params.moduleId || ''
  const examType = params.type || 'final-test'

  const { data: course, isLoading } = useCourseDetailQuery(courseId)

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [timeLeft, setTimeLeft] = useState(45 * 60)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [examResult, setExamResult] = useState<{
    score: number
    passed: boolean
    correctCount: number
    totalQuestions: number
  } | null>(null)

  const [isLoadingAi, setIsLoadingAi] = useState(false)
  const [aiExplanations, setAiExplanations] = useState<{
    summary?: string
    overall_advice?: string
    explanations: Array<{
      question_number: number
      question_text: string
      user_selected: string
      correct_answer: string
      why_wrong: string
      why_correct: string
      recommended_topic: string
      study_focus?: string
      trap_identified?: string
    }>
  } | null>(null)
  const [isAiModalVisible, setIsAiModalVisible] = useState(false)

  const questions: QuestionItem[] = useMemo(() => {
    if (!course) return []
    const rawList: QuestionItem[] = []
    let qCount = 1

    if (
      examType === 'final-test' &&
      Array.isArray(course.final_test_questions) &&
      course.final_test_questions.length > 0
    ) {
      const finalQuestions = course.final_test_questions
      finalQuestions.forEach((q) => {
        const qText = parseQuestionText(q.question_text || (q as Record<string, unknown>).text, qCount)
        const rawOpts = q.options
        const opts = Array.isArray(rawOpts)
          ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
          : [
              { key: 'A', text: 'Đáp án A' },
              { key: 'B', text: 'Đáp án B' },
              { key: 'C', text: 'Đáp án C' },
              { key: 'D', text: 'Đáp án D' },
            ]

        rawList.push({
          id: String(q._id || q.id || qCount),
          questionNumber: qCount,
          questionText: qText,
          options: opts,
          correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
          explanation: q.explanation ? String(q.explanation) : undefined,
          category: q.category ? String(q.category) : undefined,
        })
        qCount++
      })
      if (rawList.length > 0) return rawList
    }

    const allModules = course.curriculum || course.modules || []
    const targetModules = moduleId
      ? allModules.filter((m) => (m._id || m.id) === moduleId)
      : allModules

    targetModules.forEach((m) => {
      const specificQuestions =
        examType === 'post-mini'
          ? m.post_mini_questions
          : examType === 'challenge'
            ? m.challenge_questions
            : undefined

      if (Array.isArray(specificQuestions) && specificQuestions.length > 0) {
        specificQuestions.forEach((q) => {
          const qText = parseQuestionText(q.question_text || q.text, qCount)
          const rawOpts = q.options
          const opts = Array.isArray(rawOpts)
            ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
            : [
                { key: 'A', text: 'Đáp án A' },
                { key: 'B', text: 'Đáp án B' },
                { key: 'C', text: 'Đáp án C' },
                { key: 'D', text: 'Đáp án D' },
              ]

          rawList.push({
            id: String(q._id || q.id || qCount),
            questionNumber: qCount,
            questionText: qText,
            options: opts,
            correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
            explanation: q.explanation ? String(q.explanation) : undefined,
            category: q.category ? String(q.category) : undefined,
          })
          qCount++
        })
      } else {
        (m.lessons || []).forEach((l) => {
          if (l.questions && l.questions.length > 0) {
            l.questions.forEach((q) => {
              const qText = parseQuestionText(q.question_text, qCount)
              const rawOpts = q.options
              const opts = Array.isArray(rawOpts)
                ? rawOpts.map((opt, optIdx) => parseOption(opt, optIdx))
                : [
                    { key: 'A', text: 'Đáp án A' },
                    { key: 'B', text: 'Đáp án B' },
                    { key: 'C', text: 'Đáp án C' },
                    { key: 'D', text: 'Đáp án D' },
                  ]

              rawList.push({
                id: `${qCount}`,
                questionNumber: qCount,
                questionText: qText,
                options: opts,
                correctAnswer: q.correct_answer ? String(q.correct_answer) : 'A',
                explanation: q.explanation || undefined,
              })
              qCount++
            })
          }
        })
      }
    })

    return rawList
  }, [course, moduleId, examType])

  const currentQuestion = questions[currentIndex]

  const handleSelectAnswer = (key: string) => {
    if (!currentQuestion) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: key,
    }))
  }

  const handleSubmit = async () => {
    if (questions.length === 0) return
    setIsSubmitting(true)
    try {
      let correct = 0
      questions.forEach((q) => {
        if (answers[q.questionNumber] === (q.correctAnswer || 'A')) {
          correct++
        }
      })
      const score = Math.round((correct / questions.length) * 100)
      const passed = score >= 70

      if (examType === 'challenge' && moduleId) {
        await courseService.submitModuleChallenge(courseId, moduleId, {
          score,
          correct_count: correct,
          total_questions: questions.length,
        })
      } else if (examType === 'post-mini' && moduleId) {
        await courseService.submitModulePostMini(courseId, moduleId, {
          score,
          correct_count: correct,
          total_questions: questions.length,
          time_spent_seconds: 45 * 60 - timeLeft,
        })
      } else {
        await courseService.submitCourseFinalTest(courseId, {
          score,
          correct_count: correct,
          total_questions: questions.length,
        })
      }

      setExamResult({
        score,
        passed,
        correctCount: correct,
        totalQuestions: questions.length,
      })
    } catch {
      let correct = 0
      questions.forEach((q) => {
        if (answers[q.questionNumber] === (q.correctAnswer || 'A')) {
          correct++
        }
      })
      const score = Math.round((correct / questions.length) * 100)
      setExamResult({
        score,
        passed: score >= 70,
        correctCount: correct,
        totalQuestions: questions.length,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  useEffect(() => {
    if (examResult || questions.length === 0) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleSubmit()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [examResult, questions.length])

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (examResult) {
        return
      }
      e.preventDefault()
      Alert.alert(
        'Thoát bài thi?',
        'Bài thi đang diễn ra. Nếu rời khỏi phòng thi bây giờ, tiến trình làm bài của bạn sẽ không được bảo lưu. Bạn có chắc chắn muốn thoát?',
        [
          { text: 'Tiếp tục làm bài', style: 'cancel' },
          {
            text: 'Rời phòng thi',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      )
    })

    return unsubscribe
  }, [navigation, examResult])

  const handleExplainMistakes = async () => {
    const wrongList = questions
      .filter((q) => answers[q.questionNumber] !== (q.correctAnswer || 'A'))
      .map((q) => ({
        question_number: q.questionNumber,
        question_text: q.questionText,
        user_selected_answer: answers[q.questionNumber] || 'Không chọn',
        correct_answer: q.correctAnswer || 'A',
        category: q.category || 'Ngữ pháp & Từ vựng',
      }))

    if (wrongList.length === 0) {
      Alert.alert('Hoàn hảo', 'Bạn đã làm đúng tất cả các câu hỏi!')
      return
    }

    setIsLoadingAi(true)
    try {
      const title =
        examType === 'post-mini'
          ? 'Post-mini Test cuối chương'
          : examType === 'challenge'
            ? 'Thử thách vượt cấp'
            : 'Thi tốt nghiệp kết khóa'

      const data = await courseService.explainTestMistakes(courseId, {
        test_title: title,
        test_type: examType,
        wrong_questions: wrongList,
      })
      setAiExplanations(data)
      setIsAiModalVisible(true)
    } catch {
      Alert.alert('Thông báo', 'Không thể kết nối với gia sư AI lúc này. Vui lòng thử lại sau.')
    } finally {
      setIsLoadingAi(false)
    }
  }

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm text-textSecondary mt-2.5">Đang tải đề thi khóa học...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (questions.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center px-4 py-3 border-b border-border bg-surface">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text className="text-base font-bold text-textPrimary ml-2">Bài kiểm tra khóa học</Text>
        </View>
        <View className="flex-1 items-center justify-center p-8">
          <BookOpen size={48} color={theme.colors.textTertiary} />
          <Text className="text-base font-bold text-textPrimary mt-4">Chưa có câu hỏi kiểm tra</Text>
          <Text className="text-xs text-textSecondary text-center mt-2">
            Nội dung bài thi cho phần này đang được ban học thuật cập nhật.
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary px-5 py-2.5 rounded-xl"
            onPress={() => router.back()}
          >
            <Text className="text-white text-sm font-bold">Quay lại khóa học</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (examResult) {
    const wrongCount = examResult.totalQuestions - examResult.correctCount

    return (
      <SafeAreaView className="flex-1 bg-background">
        <ScrollView contentContainerClassName="p-6 flex-grow justify-center">
          <View className="bg-surface rounded-2xl p-8 items-center border border-border">
            <View
              className={`w-20 h-20 rounded-full items-center justify-center mb-4 ${
                examResult.passed ? 'bg-successSoft' : 'bg-errorSoft'
              }`}
            >
              {examResult.passed ? (
                <CheckCircle2 size={44} color={theme.colors.success} />
              ) : (
                <XCircle size={44} color={theme.colors.error} />
              )}
            </View>

            <Text className="text-xl font-bold text-textPrimary mb-1">
              {examResult.passed ? 'Chúc mừng bạn đã hoàn thành!' : 'Chưa đạt điểm mục tiêu'}
            </Text>
            <Text className="text-[13px] text-textSecondary mb-6">
              {examType === 'post-mini'
                ? 'Bài kiểm tra Post-mini Test cuối chương'
                : examType === 'challenge'
                  ? 'Bài kiểm tra thử thách vượt cấp chương'
                  : 'Bài thi tốt nghiệp kết khóa học'}
            </Text>

            <View className="flex-row w-full bg-surfaceSubtle rounded-xl py-4 mb-6">
              <View className="flex-1 items-center">
                <Text className="text-[22px] font-bold text-primary">{examResult.score}%</Text>
                <Text className="text-xs text-textSecondary mt-0.5">Điểm số</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="flex-1 items-center">
                <Text className="text-[22px] font-bold text-primary">
                  {examResult.correctCount}/{examResult.totalQuestions}
                </Text>
                <Text className="text-xs text-textSecondary mt-0.5">Số câu đúng</Text>
              </View>
            </View>

            {wrongCount > 0 && (
              <TouchableOpacity
                className="flex-row items-center justify-center bg-indigo-600 px-5 py-3 rounded-xl w-full mb-3 gap-2"
                onPress={handleExplainMistakes}
                disabled={isLoadingAi}
                activeOpacity={0.8}
              >
                {isLoadingAi ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Sparkles size={18} color="#ffffff" />
                    <Text className="text-white text-sm font-bold">
                      Gia sư AI giải thích {wrongCount} câu sai
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            <TouchableOpacity
              className="bg-primary px-6 py-3 rounded-xl w-full items-center"
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Text className="text-primaryForeground text-[15px] font-semibold">Quay lại khóa học</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {aiExplanations && (
          <Modal
            visible={isAiModalVisible}
            animationType="slide"
            onRequestClose={() => setIsAiModalVisible(false)}
          >
            <SafeAreaView className="flex-1 bg-[#f8fafc]">
              <View className="flex-row items-center justify-between px-4 py-3 bg-white border-b border-border">
                <View className="flex-row items-center gap-2">
                  <Bot size={22} color="#4f46e5" />
                  <Text className="text-base font-bold text-textPrimary">Phân tích lỗi sai từ Gia sư AI</Text>
                </View>
                <TouchableOpacity onPress={() => setIsAiModalVisible(false)} className="p-1">
                  <X size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerClassName="p-4 gap-4">
                {aiExplanations.overall_advice && (
                  <View className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4">
                    <Text className="text-xs font-bold text-indigo-900 mb-1">Lời khuyên cải thiện:</Text>
                    <Text className="text-xs text-indigo-800 leading-5">
                      {aiExplanations.overall_advice}
                    </Text>
                  </View>
                )}

                {aiExplanations.explanations?.map((item, idx) => (
                  <View key={idx} className="bg-white rounded-2xl p-4 border border-border gap-2">
                    <Text className="text-xs font-bold text-primary">
                      Câu {item.question_number}: {item.question_text}
                    </Text>
                    <View className="flex-row gap-3 py-1">
                      <Text className="text-xs text-red-600 font-semibold">
                        Bạn chọn: {item.user_selected}
                      </Text>
                      <Text className="text-xs text-emerald-600 font-semibold">
                        Đáp án đúng: {item.correct_answer}
                      </Text>
                    </View>
                    <View className="bg-red-50 p-2.5 rounded-lg border border-red-100">
                      <Text className="text-[11px] text-red-800">
                        <Text className="font-bold">Vì sao sai: </Text>
                        {item.why_wrong}
                      </Text>
                    </View>
                    <View className="bg-emerald-50 p-2.5 rounded-lg border border-emerald-100">
                      <Text className="text-[11px] text-emerald-800">
                        <Text className="font-bold">Giải thích đúng: </Text>
                        {item.why_correct}
                      </Text>
                    </View>
                    {item.recommended_topic ? (
                      <Text className="text-[11px] text-textTertiary italic">
                        Chủ đề cần ôn: {item.recommended_topic}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            </SafeAreaView>
          </Modal>
        )}
      </SafeAreaView>
    )
  }

  const examTitle =
    examType === 'post-mini'
      ? 'Post-mini Test'
      : examType === 'challenge'
        ? 'Kiểm tra vượt cấp'
        : 'Thi kết khóa'

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 py-2 bg-surface border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-1.5">
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="items-center">
          <Text className="text-base font-bold text-textPrimary" numberOfLines={1}>
            {examTitle}
          </Text>
          <View className="flex-row items-center mt-0.5 gap-1">
            <Clock size={13} color={theme.colors.warning} />
            <Text className="text-xs font-semibold text-warning">{formatTimer(timeLeft)}</Text>
          </View>
        </View>
        <TouchableOpacity
          className="bg-primary px-3 py-1.5 rounded-lg"
          onPress={() => {
            Alert.alert('Nộp bài thi', 'Bạn có chắc chắn muốn nộp bài thi ngay?', [
              { text: 'Làm tiếp', style: 'cancel' },
              { text: 'Nộp bài', style: 'destructive', onPress: handleSubmit },
            ])
          }}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <Text className="text-primaryForeground text-xs font-bold">Nộp bài</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="p-6">
        <View className="flex-row items-center justify-between mb-4">
          <Text className="text-xs font-semibold text-textTertiary">
            Câu {currentIndex + 1} / {questions.length}
          </Text>
          <Text className="text-xs font-semibold text-primary">
            Đã làm: {Object.keys(answers).length}/{questions.length}
          </Text>
        </View>

        <View className="bg-surface rounded-2xl p-6 border border-border mb-6">
          <Text className="text-base font-bold text-textPrimary leading-6 mb-6">
            {currentQuestion?.questionText}
          </Text>

          <View className="gap-3">
            {currentQuestion?.options.map((opt) => {
              const isSelected = answers[currentQuestion.questionNumber] === opt.key
              return (
                <TouchableOpacity
                  key={opt.key}
                  className={`flex-row items-center p-4 rounded-xl border ${
                    isSelected ? 'border-primary bg-primarySoft' : 'border-border bg-surfaceSubtle'
                  }`}
                  onPress={() => handleSelectAnswer(opt.key)}
                  activeOpacity={0.8}
                >
                  <View
                    className={`w-6 h-6 rounded-full items-center justify-center mr-3 border ${
                      isSelected ? 'border-primary bg-primary' : 'border-border bg-surface'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                      }`}
                    >
                      {opt.key}
                    </Text>
                  </View>
                  <Text
                    className={`text-[13px] flex-1 ${
                      isSelected ? 'font-bold text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {typeof opt.text === 'string' ? opt.text : String(opt.text ?? '')}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center justify-between p-4 bg-surface border-t border-border">
        <TouchableOpacity
          className={`flex-row items-center px-4 py-2 rounded-lg bg-surfaceSubtle border border-border ${
            currentIndex === 0 ? 'opacity-50' : ''
          }`}
          onPress={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
        >
          <ChevronLeft size={16} color={theme.colors.textPrimary} />
          <Text className="text-xs font-semibold text-textPrimary ml-1">Câu trước</Text>
        </TouchableOpacity>

        {currentIndex === questions.length - 1 ? (
          <TouchableOpacity
            className="flex-row items-center px-6 py-2 rounded-lg bg-primary"
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text className="text-xs font-bold text-primaryForeground">Nộp bài thi</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="flex-row items-center px-4 py-2 rounded-lg bg-primary"
            onPress={() => setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))}
          >
            <Text className="text-xs font-bold text-primaryForeground mr-1">Câu tiếp theo</Text>
            <ChevronRight size={16} color="#ffffff" />
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  )
}
