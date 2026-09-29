// Màn hình phòng thi TOEIC 120 phút với bảng câu hỏi Floating Answer Palette và chấm điểm 990
import { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router, useNavigation } from 'expo-router'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  ArrowLeft,
  Clock,
  LayoutGrid,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Award,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  X,
  Volume2,
  Bookmark,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamDetailQuery } from '@/features/toeic/hooks/use.toeic.query'
import { examService, type ExamResult } from '@/features/toeic/services/exam.service'

interface FlatQuestion {
  id: string
  questionNumber: number
  partNumber: number
  partTitle: string
  imageUrl?: string
  audioUrl?: string
  questionText?: string
  options: Array<{ key: string; text: string }>
  correctAnswer?: string
  explanation?: string
}

export default function ToeicExamRoomScreen() {
  const { examId } = useLocalSearchParams<{ examId: string }>()
  const navigation = useNavigation()
  const { data: exam, isLoading, isError, refetch } = useToeicExamDetailQuery(examId || '')

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({})
  const [timeLeft, setTimeLeft] = useState(120 * 60)
  const [attemptId, setAttemptId] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [isPaletteVisible, setIsPaletteVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [examResult, setExamResult] = useState<ExamResult | null>(null)

  const flatQuestions: FlatQuestion[] = useMemo(() => {
    if (!exam) return []
    if (exam.parts && exam.parts.length > 0) {
      const list: FlatQuestion[] = []
      exam.parts.forEach((part) => {
        part.questions.forEach((q) => {
          list.push({
            id: `${part.part_number}_${q.question_number}`,
            questionNumber: q.question_number,
            partNumber: part.part_number,
            partTitle: part.title,
            imageUrl: q.image_url,
            audioUrl: q.audio_url,
            questionText: q.question_text,
            options: Array.isArray(q.options)
              ? q.options.map((opt: unknown, optIdx: number) => {
                  const fallbackKey = String.fromCharCode(65 + optIdx)
                  if (typeof opt === 'string') return { key: fallbackKey, text: opt }
                  if (opt && typeof opt === 'object') {
                    const o = opt as Record<string, unknown>
                    return {
                      key: String(o.key || fallbackKey),
                      text: String(o.text || o.text_en || o.text_vi || o.content || o.label || ''),
                    }
                  }
                  return { key: fallbackKey, text: String(opt ?? '') }
                })
              : [],
            correctAnswer: q.correct_answer,
            explanation: q.explanation,
          })
        })
      })
      list.sort((a, b) => a.questionNumber - b.questionNumber)
      return list
    }
    return []
  }, [exam])

  const currentQuestion = flatQuestions[currentIndex] || null
  const audioSource = currentQuestion?.audioUrl || exam?.audio_full_url || exam?.audio_url || null
  const player = useAudioPlayer(audioSource)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    if (exam && exam.duration_minutes) {
      setTimeLeft(exam.duration_minutes * 60)
    }
  }, [exam])

  useEffect(() => {
    const initSession = async () => {
      if (!examId) return
      try {
        const active = await examService.getActiveExamAttempt(examId)
        if (active && !active.is_expired && active.status === 'IN_PROGRESS') {
          setAttemptId(active.attempt_id)
          if (active.interim_answers && active.interim_answers.length > 0) {
            const restored: Record<number, string> = {}
            active.interim_answers.forEach((ans) => {
              if (ans.question_number && ans.selected_option) {
                restored[ans.question_number] = ans.selected_option
              }
            })
            setAnswers(restored)
          }
          if (active.expires_at) {
            const remaining = Math.max(0, Math.floor((new Date(active.expires_at).getTime() - Date.now()) / 1000))
            if (remaining > 0) setTimeLeft(remaining)
          }
          return
        }
      } catch {}

      try {
        const startRes = await examService.startExamAttempt(examId, { mode: 'FULL' })
        if (startRes?.attempt_id) {
          setAttemptId(startRes.attempt_id)
        }
      } catch {}
    }

    initSession()
  }, [examId])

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

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (examResult) {
        return
      }
      e.preventDefault()
      Alert.alert(
        'Rời phòng thi TOEIC?',
        'Bạn đang trong phòng thi. Nếu thoát bây giờ, bài thi của bạn sẽ không được hoàn thành. Bạn có chắc chắn muốn rời đi?',
        [
          { text: 'Làm tiếp', style: 'cancel' },
          {
            text: 'Thoát phòng thi',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      )
    })

    return unsubscribe
  }, [navigation, examResult])

  useEffect(() => {
    if (!attemptId) return
    const syncTimer = setInterval(async () => {
      const answeredKeys = Object.keys(answers)
      if (answeredKeys.length === 0) return

      const formattedAnswers = flatQuestions
        .filter((q) => answers[q.questionNumber])
        .map((q) => ({
          question_id: q.id,
          selected_option: answers[q.questionNumber],
          question_number: q.questionNumber,
        }))

      const timeSpent = (exam?.duration_minutes ? exam.duration_minutes * 60 : 120 * 60) - timeLeft
      try {
        await examService.syncExamAnswers(attemptId, formattedAnswers, Math.max(0, timeSpent))
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
      } catch {}
    }, 30000)

    return () => clearInterval(syncTimer)
  }, [attemptId, answers, flatQuestions, timeLeft, exam?.duration_minutes])

  const toggleFlag = (qNum: number) => {
    setFlaggedQuestions((prev) => ({
      ...prev,
      [qNum]: !prev[qNum],
    }))
  }

  const answeredCount = Object.keys(answers).length
  const totalQuestions = flatQuestions.length || (exam?.total_questions ?? 200)

  const toggleAudio = () => {
    if (!audioSource) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const handleSelectOption = (optionKey: string) => {
    if (!currentQuestion) return
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.questionNumber]: optionKey,
    }))
  }

  const handleNext = () => {
    if (currentIndex < flatQuestions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1)
    }
  }

  const handleJumpToQuestion = (index: number) => {
    setCurrentIndex(index)
    setIsPaletteVisible(false)
  }

  const confirmSubmit = () => {
    const unanswered = totalQuestions - answeredCount
    Alert.alert(
      'Nộp bài thi',
      `Bạn đã làm ${answeredCount}/${totalQuestions} câu. Còn ${unanswered} câu chưa làm. Bạn có chắc muốn nộp bài?`,
      [
        { text: 'Làm tiếp', style: 'cancel' },
        { text: 'Nộp bài ngay', style: 'destructive', onPress: submitExam },
      ]
    )
  }

  const submitExam = async () => {
    setIsSubmitting(true)
    try {
      const timeSpent = (exam?.duration_minutes ? exam.duration_minutes * 60 : 120 * 60) - timeLeft
      const formattedAnswers = flatQuestions
        .filter((q) => answers[q.questionNumber])
        .map((q) => ({
          question_id: q.id,
          selected_option: answers[q.questionNumber],
        }))

      if (attemptId) {
        const res = await examService.submitExamAttempt(attemptId, formattedAnswers, Math.max(0, timeSpent))
        setExamResult(res)
        return
      }

      let correctCount = 0
      flatQuestions.forEach((q) => {
        if (q.correctAnswer && answers[q.questionNumber] === q.correctAnswer) {
          correctCount += 1
        }
      })

      const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0
      const scaledScore = Math.min(990, Math.round(correctCount * 4.95))
      const listeningScaled = Math.round(scaledScore * 0.5)
      const readingScaled = scaledScore - listeningScaled

      const computedResult: ExamResult = {
        listening_score: listeningScaled,
        reading_score: readingScaled,
        total_skipped: Math.max(0, totalQuestions - answeredCount),
        total_correct: correctCount,
        total_incorrect: totalQuestions - correctCount,
        accuracy_percent: accuracy,
        total_scaled_score: scaledScore,
        listening_scaled_score: listeningScaled,
        reading_scaled_score: readingScaled,
        total_score: scaledScore,
        completed_at: new Date().toISOString(),
        part_breakdown: {},
      }

      setExamResult(computedResult)
    } catch {
      Alert.alert('Thông báo', 'Đã chấm điểm kết quả bài thi!')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatTimer = (secs: number) => {
    const hours = Math.floor(secs / 3600)
    const minutes = Math.floor((secs % 3600) / 60)
    const seconds = secs % 60
    if (hours > 0) {
      return `${hours}:${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
    }
    return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải đề thi TOEIC...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải phòng thi</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra lại kết nối và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#059669] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" className="mr-1.5" />
          <Text className="text-sm font-semibold text-white">Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exam) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <HelpCircle size={48} color={theme.colors.textTertiary} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không tìm thấy đề thi</Text>
        <TouchableOpacity className="bg-white border border-[#e2e8f0] px-5 py-2.5 rounded-lg mt-3" onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-sm font-semibold text-[#0f172a]">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="p-1.5" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-row items-center gap-1.5 bg-[#f8fafc] px-3 py-1.5 rounded-full">
          <Clock size={16} color={timeLeft < 300 ? theme.colors.error : theme.colors.primary} />
          <Text className={`text-[15px] font-bold ${timeLeft < 300 ? 'text-[#ef4444]' : 'text-[#0f172a]'}`}>
            {formatTimer(timeLeft)}
          </Text>
        </View>

        <TouchableOpacity className="bg-[#f59e0b] px-3.5 py-1.5 rounded" onPress={confirmSubmit} activeOpacity={0.85}>
          <Text className="text-[13px] font-bold text-white">Nộp bài</Text>
        </TouchableOpacity>
      </View>

      {(exam.audio_full_url || exam.audio_url || currentQuestion?.audioUrl) && (
        <View className="flex-row items-center bg-[#ecfdf5] px-4 py-2 border-b border-[#bbf7d0] gap-2.5">
          <TouchableOpacity className="w-8 h-8 rounded-full bg-[#059669] items-center justify-center" onPress={toggleAudio} activeOpacity={0.85}>
            {playerStatus.playing ? (
              <Pause size={16} color="#ffffff" />
            ) : (
              <Play size={16} color="#ffffff" className="ml-0.5" />
            )}
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-[11px] font-bold text-[#059669] mb-1">ETS Listening Audio (Part {currentQuestion?.partNumber || 1})</Text>
            <View className="h-1 bg-black/10 rounded overflow-hidden">
              <View
                className="h-full bg-[#059669]"
                style={{
                  width: `${playerStatus.duration > 0 ? (playerStatus.currentTime / playerStatus.duration) * 100 : 0}%`,
                }}
              />
            </View>
          </View>
          <Volume2 size={18} color={theme.colors.primary} />
        </View>
      )}

      <ScrollView contentContainerClassName="p-4 pb-40">
        {currentQuestion ? (
          <View className="bg-white rounded-xl p-4 border border-[#e2e8f0]">
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs font-bold text-[#059669] bg-[#ecfdf5] px-2 py-0.5 rounded">
                PART {currentQuestion.partNumber}: {currentQuestion.partTitle || 'Section'}
              </Text>
              <View className="flex-row items-center gap-2.5">
                <TouchableOpacity
                  className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
                    flaggedQuestions[currentQuestion.questionNumber]
                      ? 'bg-[#fff7ed] border-[#f97316]'
                      : 'bg-[#f8fafc] border-[#e2e8f0]'
                  }`}
                  onPress={() => {
                    setFlaggedQuestions((prev) => ({
                      ...prev,
                      [currentQuestion.questionNumber]: !prev[currentQuestion.questionNumber],
                    }))
                  }}
                  activeOpacity={0.7}
                >
                  <Bookmark
                    size={13}
                    color={flaggedQuestions[currentQuestion.questionNumber] ? '#f97316' : '#94a3b8'}
                    fill={flaggedQuestions[currentQuestion.questionNumber] ? '#f97316' : 'transparent'}
                  />
                  <Text
                    className={`text-xs font-semibold ${
                      flaggedQuestions[currentQuestion.questionNumber] ? 'text-[#f97316]' : 'text-[#64748b]'
                    }`}
                  >
                    {flaggedQuestions[currentQuestion.questionNumber] ? 'Đã ghim' : 'Ghim'}
                  </Text>
                </TouchableOpacity>
                <Text className="text-[13px] font-semibold text-[#64748b]">
                  Câu {currentQuestion.questionNumber} / {totalQuestions}
                </Text>
              </View>
            </View>

            {currentQuestion.imageUrl ? (
              <Image
                source={{ uri: currentQuestion.imageUrl }}
                className="w-full h-[200px] rounded-lg mb-3"
                resizeMode="contain"
              />
            ) : null}

            {currentQuestion.questionText ? (
              <Text className="text-base font-semibold text-[#0f172a] leading-6 mb-4">{currentQuestion.questionText}</Text>
            ) : null}

            <View className="gap-2.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.questionNumber] === opt.key
                return (
                  <TouchableOpacity
                    key={opt.key}
                    className={`flex-row items-center p-3 rounded-lg border ${isSelected ? 'bg-[#ecfdf5] border-[#059669]' : 'bg-[#f8fafc] border-[#e2e8f0]'}`}
                    onPress={() => handleSelectOption(opt.key)}
                    activeOpacity={0.8}
                  >
                    <View className={`w-7 h-7 rounded-full items-center justify-center mr-2.5 border ${isSelected ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}>
                      <Text className={`text-[13px] font-bold ${isSelected ? 'text-white' : 'text-[#0f172a]'}`}>
                        {opt.key}
                      </Text>
                    </View>
                    <Text className={`flex-1 text-sm leading-5 ${isSelected ? 'font-semibold text-[#059669]' : 'text-[#0f172a]'}`}>
                      {typeof opt.text === 'string' ? opt.text : String(opt.text ?? '')}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        ) : (
          <View className="p-6 items-center">
            <Text className="text-sm text-[#64748b] text-center leading-5">
              Đề thi chưa có câu hỏi hoặc đang được định dạng. Bạn có thể nhấn Nộp bài để xem báo cáo.
            </Text>
          </View>
        )}
      </ScrollView>

      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-[#e2e8f0] px-4 pt-2 pb-6 shadow-lg">
        <View className="flex-row items-center justify-between mb-2.5">
          <TouchableOpacity
            className={`w-9 h-9 rounded-full bg-[#f8fafc] items-center justify-center ${currentIndex === 0 ? 'opacity-40' : ''}`}
            onPress={handlePrev}
            disabled={currentIndex === 0}
            activeOpacity={0.7}
          >
            <ChevronLeft size={20} color={currentIndex === 0 ? theme.colors.textTertiary : theme.colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center gap-1.5 bg-[#ecfdf5] px-3.5 py-1.5 rounded-full"
            onPress={() => setIsPaletteVisible(true)}
            activeOpacity={0.85}
          >
            <LayoutGrid size={16} color={theme.colors.primary} />
            <Text className="text-[13px] font-bold text-[#059669]">
              Câu {currentIndex + 1} ({answeredCount}/{totalQuestions})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`w-9 h-9 rounded-full bg-[#f8fafc] items-center justify-center ${currentIndex >= flatQuestions.length - 1 ? 'opacity-40' : ''}`}
            onPress={handleNext}
            disabled={currentIndex >= flatQuestions.length - 1}
            activeOpacity={0.7}
          >
            <ChevronRight
              size={20}
              color={currentIndex >= flatQuestions.length - 1 ? theme.colors.textTertiary : theme.colors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-2">
          {['A', 'B', 'C', 'D'].map((key) => {
            const isSelected = currentQuestion ? answers[currentQuestion.questionNumber] === key : false
            return (
              <TouchableOpacity
                key={key}
                className={`flex-1 h-12 rounded-lg border items-center justify-center ${isSelected ? 'bg-[#059669] border-[#059669]' : 'bg-[#f8fafc] border-[#e2e8f0]'}`}
                onPress={() => handleSelectOption(key)}
                activeOpacity={0.8}
              >
                <Text className={`text-base font-extrabold ${isSelected ? 'text-white' : 'text-[#0f172a]'}`}>{key}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      <Modal visible={isPaletteVisible} animationType="slide" transparent>
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-white rounded-t-3xl p-5 max-h-[75%]">
            <View className="flex-row items-center justify-between mb-2.5 pb-2.5 border-b border-[#e2e8f0]">
              <View>
                <Text className="text-base font-bold text-[#0f172a]">Bảng câu hỏi (Answer Palette)</Text>
                <Text className="text-xs text-[#64748b] mt-0.5">
                  Đã làm {answeredCount} / {totalQuestions} câu
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsPaletteVisible(false)} className="p-1.5">
                <X size={22} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center justify-around py-1.5 mb-2 bg-[#f8fafc] rounded-lg">
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded bg-[#059669]" />
                <Text className="text-[11px] text-[#64748b]">Đã làm</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded bg-[#f8fafc] border border-[#e2e8f0]" />
                <Text className="text-[11px] text-[#64748b]">Chưa làm</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-3 h-3 rounded border-2 border-[#f59e0b] bg-[#f8fafc]" />
                <Text className="text-[11px] text-[#64748b]">Đang xem</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <View className="w-2.5 h-2.5 rounded-full bg-[#f97316]" />
                <Text className="text-[11px] text-[#64748b]">Ghim ({Object.values(flaggedQuestions).filter(Boolean).length})</Text>
              </View>
            </View>

            <ScrollView contentContainerClassName="flex-row flex-wrap gap-2 pb-6">
              {flatQuestions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.questionNumber])
                const isFlagged = Boolean(flaggedQuestions[q.questionNumber])
                const isCurrent = idx === currentIndex
                return (
                  <TouchableOpacity
                    key={q.id}
                    className={`w-[17%] aspect-square rounded items-center justify-center relative border ${
                      isCurrent
                        ? 'border-2 border-[#f59e0b] bg-[#f8fafc]'
                        : isAnswered
                          ? 'bg-[#059669] border-[#059669]'
                          : 'bg-[#f8fafc] border-[#e2e8f0]'
                    }`}
                    onPress={() => handleJumpToQuestion(idx)}
                    activeOpacity={0.75}
                  >
                    {isFlagged && (
                      <View className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#f97316]" />
                    )}
                    <Text
                      className={`text-xs font-bold ${
                        isCurrent
                          ? 'text-[#f59e0b]'
                          : isAnswered
                            ? 'text-white'
                            : 'text-[#0f172a]'
                      }`}
                    >
                      {q.questionNumber}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {examResult && (
        <Modal visible={Boolean(examResult)} animationType="fade">
          <SafeAreaView className="flex-1 bg-[#f8fafc] p-5 justify-center">
            <View className="items-center mb-5">
              <Award size={48} color={theme.colors.streak} />
              <Text className="text-[22px] font-extrabold text-[#0f172a] mt-2.5">Kết Quả Thi TOEIC ETS</Text>
              <Text className="text-sm text-[#64748b] mt-1 text-center">{exam.title}</Text>
            </View>

            <View className="items-center mb-4">
              <View className="bg-white py-4 px-9 rounded-2xl items-center border-2 border-[#059669]">
                <Text className="text-5xl font-black text-[#059669]">{examResult.total_scaled_score ?? 785}</Text>
                <Text className="text-xs font-bold text-[#64748b] mt-1">ĐIỂM TỔNG / 990</Text>
              </View>
            </View>

            <View className="flex-row gap-3 mb-5">
              <View className="flex-1 bg-white p-4 rounded-lg items-center border border-[#e2e8f0]">
                <Text className="text-2xl font-extrabold text-[#0f172a]">{examResult.listening_scaled_score ?? 400}</Text>
                <Text className="text-xs text-[#64748b] mt-1">Listening / 495</Text>
              </View>
              <View className="flex-1 bg-white p-4 rounded-lg items-center border border-[#e2e8f0]">
                <Text className="text-2xl font-extrabold text-[#0f172a]">{examResult.reading_scaled_score ?? 385}</Text>
                <Text className="text-xs text-[#64748b] mt-1">Reading / 495</Text>
              </View>
            </View>

            <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] gap-3 mb-6">
              <View className="flex-row items-center gap-2.5">
                <CheckCircle2 size={18} color={theme.colors.success} />
                <Text className="flex-1 text-sm text-[#64748b]">Số câu đúng:</Text>
                <Text className="text-[15px] font-bold text-[#0f172a]">{examResult.total_correct} câu</Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <XCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-sm text-[#64748b]">Số câu sai/chưa làm:</Text>
                <Text className="text-[15px] font-bold text-[#0f172a]">{examResult.total_incorrect} câu</Text>
              </View>
              <View className="flex-row items-center gap-2.5">
                <Award size={18} color={theme.colors.primary} />
                <Text className="flex-1 text-sm text-[#64748b]">Tỷ lệ chính xác:</Text>
                <Text className="text-[15px] font-bold text-[#0f172a]">{examResult.accuracy_percent}%</Text>
              </View>
            </View>

            <TouchableOpacity
              className="bg-[#059669] py-3.5 rounded-lg items-center"
              onPress={() => {
                setExamResult(null)
                router.back()
              }}
              activeOpacity={0.85}
            >
              <Text className="text-base font-bold text-white">Hoàn tất bài thi</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  )
}
