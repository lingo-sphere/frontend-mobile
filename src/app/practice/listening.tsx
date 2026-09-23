// Màn hình luyện nghe chép chính tả Dictation với trình phát âm thanh và kiểm tra từng câu
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Lightbulb,
  Sparkles,
  AlertCircle,
  RefreshCw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useListeningExercisesQuery } from '@/features/practice/hooks/use.practice.query'
import { practiceService, type BackendListeningExercise } from '@/features/practice/services/practice.service'

export default function ListeningPracticeScreen() {
  const { data: exercises, isLoading, isError, refetch } = useListeningExercisesQuery()
  const [selectedExercise, setSelectedExercise] = useState<BackendListeningExercise | null>(null)
  const [userInput, setUserInput] = useState('')
  const [checkResult, setCheckResult] = useState<{
    isChecked: boolean
    isCorrect: boolean
    accuracy: number
    correctText: string
  } | null>(null)
  const [revealedHints, setRevealedHints] = useState<number>(0)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submittedSuccess, setSubmittedSuccess] = useState(false)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)
  const audioSource = activeExercise?.media_id && activeExercise.media_id.startsWith('http')
    ? activeExercise.media_id
    : null
  const player = useAudioPlayer(audioSource)
  const playerStatus = useAudioPlayerStatus(player)

  const handleSelectExercise = (exercise: BackendListeningExercise) => {
    setSelectedExercise(exercise)
    setUserInput('')
    setCheckResult(null)
    setRevealedHints(0)
    setSubmittedSuccess(false)
    if (exercise.media_id && exercise.media_id.startsWith('http')) {
      player.replace(exercise.media_id)
    }
  }

  const togglePlayback = () => {
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const replayFiveSeconds = () => {
    const newPos = Math.max(0, playerStatus.currentTime - 5)
    player.seekTo(newPos)
    player.play()
  }

  const handleCheck = () => {
    const rawTarget = activeExercise?.transcript || activeExercise?.title || ''
    const cleanTarget = rawTarget.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
    const cleanUser = userInput.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')

    const targetWords = cleanTarget.split(/\s+/).filter(Boolean)
    const userWords = cleanUser.split(/\s+/).filter(Boolean)

    let matchCount = 0
    targetWords.forEach((word, idx) => {
      if (userWords[idx] === word) {
        matchCount += 1
      }
    })

    const accuracy = targetWords.length > 0 ? Math.round((matchCount / targetWords.length) * 100) : 0
    const isCorrect = accuracy >= 80

    setCheckResult({
      isChecked: true,
      isCorrect,
      accuracy,
      correctText: rawTarget,
    })
  }

  const handleHint = () => {
    const rawTarget = activeExercise?.transcript || activeExercise?.title || ''
    if (revealedHints < rawTarget.length) {
      setRevealedHints((prev) => Math.min(rawTarget.length, prev + 3))
    }
  }

  const handleSubmitAttempt = async () => {
    if (!activeExercise || !checkResult) return
    setIsSubmitting(true)
    try {
      await practiceService.submitListeningDictation({
        exercise_id: activeExercise._id,
        user_transcript: userInput,
        accuracy: checkResult.accuracy,
        duration_seconds: Math.round(playerStatus.currentTime),
      })
      setSubmittedSuccess(true)
    } catch {
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = Math.floor(totalSecs % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải bài nghe chép chính tả...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải dữ liệu</Text>
        <Text style={styles.errorSubtitle}>Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.retryButtonText}>Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <HelpCircle size={48} color={theme.colors.textTertiary} />
        <Text style={styles.emptyTitle}>Chưa có bài tập nghe</Text>
        <Text style={styles.emptySubtitle}>Các bài tập đang được cập nhật, bạn vui lòng quay lại sau.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const rawTarget = activeExercise?.transcript || activeExercise?.title || ''
  const hintString = rawTarget.slice(0, revealedHints)

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconButton} activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeExercise?.title || 'Nghe chép chính tả'}
          </Text>
          <Text style={styles.headerSubtitle}>
            CEFR {activeExercise?.cefr_level || 'A2'} • {activeExercise?.difficulty_level || 'EASY'}
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.exerciseSelectorContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exercisePillsList}>
            {exercises.map((ex, index) => {
              const isSelected = (activeExercise?._id || '') === ex._id
              return (
                <TouchableOpacity
                  key={ex._id}
                  style={[styles.exercisePill, isSelected && styles.exercisePillActive]}
                  onPress={() => handleSelectExercise(ex)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.exercisePillText, isSelected && styles.exercisePillTextActive]}>
                    Bài {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View style={styles.playerCard}>
          <View style={styles.playerMetaRow}>
            <View style={styles.soundIndicator}>
              <Volume2 size={20} color={theme.colors.primary} />
              <Text style={styles.soundLabel}>Audio bài nghe</Text>
            </View>
            <Text style={styles.timerText}>
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (activeExercise?.duration_seconds || 0))}
            </Text>
          </View>

          <View style={styles.progressBarTrack}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${playerStatus.duration > 0 ? Math.min(100, (playerStatus.currentTime / playerStatus.duration) * 100) : 0}%`,
                },
              ]}
            />
          </View>

          <View style={styles.playerControlsRow}>
            <TouchableOpacity style={styles.secondaryPlayerBtn} onPress={replayFiveSeconds} activeOpacity={0.8}>
              <RotateCcw size={18} color={theme.colors.textPrimary} />
              <Text style={styles.secondaryPlayerBtnText}>-5s</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.playPauseBtn} onPress={togglePlayback} activeOpacity={0.85}>
              {playerStatus.playing ? (
                <Pause size={24} color="#ffffff" />
              ) : (
                <Play size={24} color="#ffffff" style={{ marginLeft: 2 }} />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryPlayerBtn}
              onPress={handleHint}
              activeOpacity={0.8}
            >
              <Lightbulb size={18} color={theme.colors.streak} />
              <Text style={[styles.secondaryPlayerBtnText, { color: theme.colors.streak }]}>Gợi ý</Text>
            </TouchableOpacity>
          </View>
        </View>

        {revealedHints > 0 && (
          <View style={styles.hintBox}>
            <Sparkles size={16} color={theme.colors.streak} />
            <Text style={styles.hintBoxText}>
              Gợi ý: <Text style={styles.hintHighlight}>{hintString}</Text>...
            </Text>
          </View>
        )}

        <View style={styles.inputSection}>
          <Text style={styles.inputLabel}>Gõ lại những gì bạn nghe được:</Text>
          <TextInput
            style={styles.textInputArea}
            multiline
            placeholder="Gõ các từ nghe được tại đây..."
            placeholderTextColor={theme.colors.textTertiary}
            value={userInput}
            onChangeText={(text) => {
              setUserInput(text)
              if (checkResult) setCheckResult(null)
            }}
          />
        </View>

        {checkResult && (
          <View
            style={[
              styles.resultCard,
              checkResult.isCorrect ? styles.resultCardSuccess : styles.resultCardWarning,
            ]}
          >
            <View style={styles.resultHeaderRow}>
              {checkResult.isCorrect ? (
                <CheckCircle2 size={24} color={theme.colors.success} />
              ) : (
                <XCircle size={24} color={theme.colors.warning} />
              )}
              <Text style={styles.resultTitle}>
                {checkResult.isCorrect ? 'Chính xác xuất sắc!' : 'Cần cải thiện'} ({checkResult.accuracy}%)
              </Text>
            </View>

            <Text style={styles.resultLabel}>Đáp án chuẩn của đoạn:</Text>
            <Text style={styles.correctAnswerText}>{checkResult.correctText}</Text>
          </View>
        )}

        {submittedSuccess && (
          <View style={styles.submittedAlert}>
            <CheckCircle2 size={20} color={theme.colors.success} />
            <Text style={styles.submittedAlertText}>Đã lưu kết quả bài làm vào hồ sơ học tập!</Text>
          </View>
        )}

        <View style={styles.actionButtonGroup}>
          {!checkResult ? (
            <TouchableOpacity
              style={[styles.primaryActionBtn, !userInput.trim() && styles.primaryActionBtnDisabled]}
              onPress={handleCheck}
              disabled={!userInput.trim()}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryActionBtnText}>Kiểm tra đáp án</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryActionBtn, isSubmitting && styles.primaryActionBtnDisabled]}
              onPress={handleSubmitAttempt}
              disabled={isSubmitting || submittedSuccess}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.primaryActionBtnText}>
                  {submittedSuccess ? 'Đã hoàn thành' : 'Lưu kết quả & Tiếp tục'}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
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
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  backButton: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  exerciseSelectorContainer: {
    marginBottom: theme.spacing.md,
  },
  exercisePillsList: {
    gap: 8,
  },
  exercisePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  exercisePillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  exercisePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  exercisePillTextActive: {
    color: '#ffffff',
  },
  playerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  playerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  soundIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  soundLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 16,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3,
  },
  playerControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  secondaryPlayerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
  },
  secondaryPlayerBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  playPauseBtn: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.streakSoft,
    padding: 10,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  hintBoxText: {
    fontSize: 13,
    color: theme.colors.streak,
  },
  hintHighlight: {
    fontWeight: '700',
  },
  inputSection: {
    marginBottom: theme.spacing.md,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 8,
  },
  textInputArea: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    fontSize: 15,
    color: theme.colors.textPrimary,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  resultCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
  },
  resultCardSuccess: {
    backgroundColor: theme.colors.successSoft,
    borderColor: '#bbf7d0',
  },
  resultCardWarning: {
    backgroundColor: theme.colors.warningSoft,
    borderColor: '#fef08a',
  },
  resultHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  resultTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  correctAnswerText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    lineHeight: 20,
  },
  submittedAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.successSoft,
    padding: 12,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
  },
  submittedAlertText: {
    fontSize: 13,
    color: theme.colors.success,
    fontWeight: '600',
  },
  actionButtonGroup: {
    marginTop: 6,
  },
  primaryActionBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionBtnDisabled: {
    opacity: 0.5,
  },
  primaryActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
})
