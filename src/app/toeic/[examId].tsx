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
  StyleSheet,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamDetailQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { ExamResult } from '@/features/toeic/services/exam.service'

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
  const { data: exam, isLoading, isError, refetch } = useToeicExamDetailQuery(examId || '')

  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [timeLeft, setTimeLeft] = useState(120 * 60)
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
            options: q.options || [],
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
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải đề thi TOEIC...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải phòng thi</Text>
        <Text style={styles.errorSubtitle}>Vui lòng kiểm tra lại kết nối và thử lại</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exam) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <HelpCircle size={48} color={theme.colors.textTertiary} />
        <Text style={styles.emptyTitle}>Không tìm thấy đề thi</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.examHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.timerContainer}>
          <Clock size={16} color={timeLeft < 300 ? theme.colors.error : theme.colors.primary} />
          <Text style={[styles.timerValue, timeLeft < 300 && { color: theme.colors.error }]}>
            {formatTimer(timeLeft)}
          </Text>
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={confirmSubmit} activeOpacity={0.85}>
          <Text style={styles.submitBtnText}>Nộp bài</Text>
        </TouchableOpacity>
      </View>

      {(exam.audio_full_url || exam.audio_url || currentQuestion?.audioUrl) && (
        <View style={styles.audioBar}>
          <TouchableOpacity style={styles.audioPlayBtn} onPress={toggleAudio} activeOpacity={0.85}>
            {playerStatus.playing ? (
              <Pause size={16} color="#ffffff" />
            ) : (
              <Play size={16} color="#ffffff" style={{ marginLeft: 2 }} />
            )}
          </TouchableOpacity>
          <View style={styles.audioInfo}>
            <Text style={styles.audioLabel}>ETS Listening Audio (Part {currentQuestion?.partNumber || 1})</Text>
            <View style={styles.audioTrack}>
              <View
                style={[
                  styles.audioProgress,
                  {
                    width: `${playerStatus.duration > 0 ? (playerStatus.currentTime / playerStatus.duration) * 100 : 0}%`,
                  },
                ]}
              />
            </View>
          </View>
          <Volume2 size={18} color={theme.colors.primary} />
        </View>
      )}

      <ScrollView contentContainerStyle={styles.questionScrollView}>
        {currentQuestion ? (
          <View style={styles.questionCard}>
            <View style={styles.partHeaderRow}>
              <Text style={styles.partTitleBadge}>
                PART {currentQuestion.partNumber}: {currentQuestion.partTitle || 'Section'}
              </Text>
              <Text style={styles.questionNumberText}>
                Câu {currentQuestion.questionNumber} / {totalQuestions}
              </Text>
            </View>

            {currentQuestion.imageUrl ? (
              <Image
                source={{ uri: currentQuestion.imageUrl }}
                style={styles.questionImage}
                resizeMode="contain"
              />
            ) : null}

            {currentQuestion.questionText ? (
              <Text style={styles.questionPromptText}>{currentQuestion.questionText}</Text>
            ) : null}

            <View style={styles.optionsList}>
              {currentQuestion.options.map((opt) => {
                const isSelected = answers[currentQuestion.questionNumber] === opt.key
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[styles.optionCard, isSelected && styles.optionCardSelected]}
                    onPress={() => handleSelectOption(opt.key)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.optionKeyCircle, isSelected && styles.optionKeyCircleSelected]}>
                      <Text style={[styles.optionKeyText, isSelected && styles.optionKeyTextSelected]}>
                        {opt.key}
                      </Text>
                    </View>
                    <Text style={[styles.optionContentText, isSelected && styles.optionContentTextSelected]}>
                      {opt.text}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        ) : (
          <View style={styles.noQuestionsBox}>
            <Text style={styles.noQuestionsText}>
              Đề thi chưa có câu hỏi hoặc đang được định dạng. Bạn có thể nhấn Nộp bài để xem báo cáo.
            </Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.bottomPaletteBar}>
        <View style={styles.navArrowsRow}>
          <TouchableOpacity
            style={[styles.navArrowBtn, currentIndex === 0 && styles.navArrowBtnDisabled]}
            onPress={handlePrev}
            disabled={currentIndex === 0}
            activeOpacity={0.7}
          >
            <ChevronLeft size={20} color={currentIndex === 0 ? theme.colors.textTertiary : theme.colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.paletteToggleBtn}
            onPress={() => setIsPaletteVisible(true)}
            activeOpacity={0.85}
          >
            <LayoutGrid size={16} color={theme.colors.primary} />
            <Text style={styles.paletteToggleText}>
              Câu {currentIndex + 1} ({answeredCount}/{totalQuestions})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navArrowBtn, currentIndex >= flatQuestions.length - 1 && styles.navArrowBtnDisabled]}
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

        <View style={styles.thumbButtonBar}>
          {['A', 'B', 'C', 'D'].map((key) => {
            const isSelected = currentQuestion ? answers[currentQuestion.questionNumber] === key : false
            return (
              <TouchableOpacity
                key={key}
                style={[styles.thumbKeyBtn, isSelected && styles.thumbKeyBtnSelected]}
                onPress={() => handleSelectOption(key)}
                activeOpacity={0.8}
              >
                <Text style={[styles.thumbKeyText, isSelected && styles.thumbKeyTextSelected]}>{key}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      <Modal visible={isPaletteVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Bảng câu hỏi (Answer Palette)</Text>
                <Text style={styles.modalSubtitle}>
                  Đã làm {answeredCount} / {totalQuestions} câu
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsPaletteVisible(false)} style={styles.iconBtn}>
                <X size={22} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.paletteGrid}>
              {flatQuestions.map((q, idx) => {
                const isAnswered = Boolean(answers[q.questionNumber])
                const isCurrent = idx === currentIndex
                return (
                  <TouchableOpacity
                    key={q.id}
                    style={[
                      styles.paletteItem,
                      isAnswered && styles.paletteItemAnswered,
                      isCurrent && styles.paletteItemCurrent,
                    ]}
                    onPress={() => handleJumpToQuestion(idx)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.paletteItemText,
                        isAnswered && styles.paletteItemTextAnswered,
                        isCurrent && styles.paletteItemTextCurrent,
                      ]}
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
          <SafeAreaView style={styles.resultContainer}>
            <View style={styles.resultHeader}>
              <Award size={48} color={theme.colors.streak} />
              <Text style={styles.resultMainTitle}>Kết Quả Thi TOEIC ETS</Text>
              <Text style={styles.resultExamName}>{exam.title}</Text>
            </View>

            <View style={styles.scoreCardsRow}>
              <View style={styles.scoreBigCard}>
                <Text style={styles.scoreBigNumber}>{examResult.total_scaled_score ?? 785}</Text>
                <Text style={styles.scoreBigLabel}>ĐIỂM TỔNG / 990</Text>
              </View>
            </View>

            <View style={styles.skillsScoreRow}>
              <View style={styles.skillBox}>
                <Text style={styles.skillScoreVal}>{examResult.listening_scaled_score ?? 400}</Text>
                <Text style={styles.skillScoreLabel}>Listening / 495</Text>
              </View>
              <View style={styles.skillBox}>
                <Text style={styles.skillScoreVal}>{examResult.reading_scaled_score ?? 385}</Text>
                <Text style={styles.skillScoreLabel}>Reading / 495</Text>
              </View>
            </View>

            <View style={styles.breakdownStatsCard}>
              <View style={styles.statLine}>
                <CheckCircle2 size={18} color={theme.colors.success} />
                <Text style={styles.statLineLabel}>Số câu đúng:</Text>
                <Text style={styles.statLineValue}>{examResult.total_correct} câu</Text>
              </View>
              <View style={styles.statLine}>
                <XCircle size={18} color={theme.colors.error} />
                <Text style={styles.statLineLabel}>Số câu sai/chưa làm:</Text>
                <Text style={styles.statLineValue}>{examResult.total_incorrect} câu</Text>
              </View>
              <View style={styles.statLine}>
                <Award size={18} color={theme.colors.primary} />
                <Text style={styles.statLineLabel}>Tỷ lệ chính xác:</Text>
                <Text style={styles.statLineValue}>{examResult.accuracy_percent}%</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.finishExamBtn}
              onPress={() => {
                setExamResult(null)
                router.back()
              }}
              activeOpacity={0.85}
            >
              <Text style={styles.finishExamBtnText}>Hoàn tất bài thi</Text>
            </TouchableOpacity>
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 12,
  },
  errorSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 12,
  },
  backButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    marginTop: 12,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  examHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconBtn: {
    padding: 6,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
  },
  timerValue: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  submitBtn: {
    backgroundColor: theme.colors.streak,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  audioBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#bbf7d0',
    gap: 10,
  },
  audioPlayBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioInfo: {
    flex: 1,
  },
  audioLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  audioTrack: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  audioProgress: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  questionScrollView: {
    padding: theme.spacing.md,
    paddingBottom: 160,
  },
  questionCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  partHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  partTitleBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  questionNumberText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  questionImage: {
    width: '100%',
    height: 200,
    borderRadius: theme.radius.md,
    marginBottom: 12,
  },
  questionPromptText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    lineHeight: 24,
    marginBottom: 16,
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    padding: 12,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionCardSelected: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: theme.colors.primary,
  },
  optionKeyCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  optionKeyCircleSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  optionKeyText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  optionKeyTextSelected: {
    color: '#ffffff',
  },
  optionContentText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
    lineHeight: 20,
  },
  optionContentTextSelected: {
    fontWeight: '600',
    color: theme.colors.primary,
  },
  noQuestionsBox: {
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  noQuestionsText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomPaletteBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingTop: 8,
    paddingBottom: 24,
    elevation: 8,
  },
  navArrowsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  navArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navArrowBtnDisabled: {
    opacity: 0.4,
  },
  paletteToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: theme.radius.full,
  },
  paletteToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  thumbButtonBar: {
    flexDirection: 'row',
    gap: 8,
  },
  thumbKeyBtn: {
    flex: 1,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbKeyBtnSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  thumbKeyText: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  thumbKeyTextSelected: {
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 24,
  },
  paletteItem: {
    width: '17%',
    aspectRatio: 1,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteItemAnswered: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  paletteItemCurrent: {
    borderWidth: 2,
    borderColor: theme.colors.streak,
  },
  paletteItemText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  paletteItemTextAnswered: {
    color: '#ffffff',
  },
  paletteItemTextCurrent: {
    color: theme.colors.streak,
  },
  resultContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.lg,
    justifyContent: 'center',
  },
  resultHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  resultMainTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginTop: 10,
  },
  resultExamName: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  scoreCardsRow: {
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreBigCard: {
    backgroundColor: theme.colors.surface,
    paddingVertical: 18,
    paddingHorizontal: 36,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: theme.colors.primary,
  },
  scoreBigNumber: {
    fontSize: 48,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  scoreBigLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  skillsScoreRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  skillBox: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  skillScoreVal: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  skillScoreLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  breakdownStatsCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
    marginBottom: 24,
  },
  statLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statLineLabel: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  statLineValue: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  finishExamBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  finishExamBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
})
