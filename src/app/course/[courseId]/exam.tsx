// Màn hình thi tốt nghiệp khóa học và kiểm tra thử thách vượt cấp chương cho học viên
import { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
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
}

export default function CourseExamScreen() {
  const router = useRouter()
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

  const questions: QuestionItem[] = useMemo(() => {
    if (!course) return []
    const rawList: QuestionItem[] = []
    const targetModules = moduleId
      ? (course.curriculum || course.modules || []).filter((m) => (m._id || m.id) === moduleId)
      : (course.curriculum || course.modules || [])

    let qCount = 1
    targetModules.forEach((m) => {
      (m.lessons || []).forEach((l) => {
        if (l.questions && l.questions.length > 0) {
          l.questions.forEach((q) => {
            rawList.push({
              id: `${qCount}`,
              questionNumber: qCount,
              questionText: q.question_text || `Câu hỏi ${qCount}`,
              options: Array.isArray(q.options)
                ? q.options.map((opt, optIdx) => ({
                    key: String.fromCharCode(65 + optIdx),
                    text: opt,
                  }))
                : [
                    { key: 'A', text: 'Đáp án A' },
                    { key: 'B', text: 'Đáp án B' },
                    { key: 'C', text: 'Đáp án C' },
                    { key: 'D', text: 'Đáp án D' },
                  ],
              correctAnswer: q.correct_answer,
              explanation: q.explanation || undefined,
            })
            qCount++
          })
        }
      })
    })

    if (rawList.length === 0) {
      for (let i = 1; i <= 10; i++) {
        rawList.push({
          id: `sample-${i}`,
          questionNumber: i,
          questionText: `Câu hỏi kiểm tra kiến thức số ${i}: Lựa chọn phương án chính xác nhất để hoàn thành câu.`,
          options: [
            { key: 'A', text: 'Phương án A' },
            { key: 'B', text: 'Phương án B' },
            { key: 'C', text: 'Phương án C' },
            { key: 'D', text: 'Phương án D' },
          ],
          correctAnswer: 'A',
          explanation: 'Giải thích chi tiết cho câu hỏi dựa trên nội dung bài giảng.',
        })
      }
    }

    return rawList
  }, [course, moduleId])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const currentQuestion = questions[currentIndex] || null

  const handleSelect = (key: string) => {
    if (!currentQuestion) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: key,
    }))
  }

  const handleSubmit = async () => {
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

  if (examResult) {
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
              {examResult.passed ? 'Chúc mừng bạn đã vượt qua!' : 'Chưa đạt điểm yêu cầu'}
            </Text>
            <Text className="text-[13px] text-textSecondary mb-6">
              {examType === 'challenge'
                ? 'Bài kiểm tra thử thách vượt cấp chương'
                : 'Bài thi tốt nghiệp kết khóa học'}
            </Text>

            <View className="flex-row w-full bg-surfaceSubtle rounded-xl py-4 mb-8">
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

            <TouchableOpacity
              className="bg-primary px-6 py-3 rounded-lg w-full items-center"
              onPress={() => router.back()}
              activeOpacity={0.8}
            >
              <Text className="text-primaryForeground text-[15px] font-semibold">Quay lại khóa học</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-6 py-2 bg-surface border-b border-border">
        <TouchableOpacity onPress={() => router.back()} className="p-1.5">
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="items-center">
          <Text className="text-base font-bold text-textPrimary" numberOfLines={1}>
            {examType === 'challenge' ? 'Kiểm tra vượt cấp' : 'Thi kết khóa'}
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
            <Text className="text-primaryForeground text-[13px] font-semibold">Nộp bài</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="p-6">
        <View className="flex-row justify-between mb-4">
          <Text className="text-sm font-semibold text-textPrimary">
            Câu {currentIndex + 1} / {questions.length}
          </Text>
          <Text className="text-[13px] text-textSecondary">
            Đã làm: {Object.keys(answers).length}
          </Text>
        </View>

        {currentQuestion && (
          <View className="bg-surface rounded-2xl p-6 border border-border mb-6">
            <Text className="text-[15px] leading-[22px] text-textPrimary font-semibold mb-6">{currentQuestion.questionText}</Text>

            <View className="gap-2.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.questionNumber] === opt.key
                return (
                  <TouchableOpacity
                    key={opt.key}
                    className={`flex-row items-center border rounded-lg p-3 ${
                      isSelected ? 'border-primary bg-primarySoft' : 'border-border bg-surfaceSubtle'
                    }`}
                    onPress={() => handleSelect(opt.key)}
                    activeOpacity={0.8}
                  >
                    <View
                      className={`w-7 h-7 rounded-full items-center justify-center mr-2.5 ${
                        isSelected ? 'bg-primary' : 'bg-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-primaryForeground' : 'text-textPrimary'
                        }`}
                      >
                        {opt.key}
                      </Text>
                    </View>
                    <Text
                      className={`text-sm flex-1 ${
                        isSelected ? 'font-semibold text-primary' : 'text-textPrimary'
                      }`}
                    >
                      {opt.text}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        )}

        <View className="flex-row justify-between">
          <TouchableOpacity
            className={`flex-row items-center bg-surface px-4 py-2.5 rounded-lg border border-border gap-1 ${
              currentIndex === 0 ? 'opacity-40' : ''
            }`}
            onPress={() => setCurrentIndex((idx) => Math.max(0, idx - 1))}
            disabled={currentIndex === 0}
          >
            <ChevronLeft size={18} color={theme.colors.textPrimary} />
            <Text className="text-[13px] font-semibold text-textPrimary">Câu trước</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-row items-center bg-surface px-4 py-2.5 rounded-lg border border-border gap-1 ${
              currentIndex === questions.length - 1 ? 'opacity-40' : ''
            }`}
            onPress={() => setCurrentIndex((idx) => Math.min(questions.length - 1, idx + 1))}
            disabled={currentIndex === questions.length - 1}
          >
            <Text className="text-[13px] font-semibold text-textPrimary">Câu tiếp</Text>
            <ChevronRight size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
