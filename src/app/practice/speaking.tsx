// Màn hình luyện nói Speaking với ghi âm micro phân tích phát âm và chấm điểm AI
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  useAudioRecorder,
  useAudioPlayer,
  useAudioPlayerStatus,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio'
import {
  ArrowLeft,
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useSpeakingExercisesQuery } from '@/features/practice/hooks/use.practice.query'
import {
  practiceService,
  type BackendSpeakingExercise,
  type SpeechAssessmentResult,
} from '@/features/practice/services/practice.service'

export default function SpeakingPracticeScreen() {
  const { data: exercises, isLoading, isError, refetch } = useSpeakingExercisesQuery()
  const [selectedExercise, setSelectedExercise] = useState<BackendSpeakingExercise | null>(null)
  const [recordedUri, setRecordedUri] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingDuration, setRecordingDuration] = useState(0)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [assessmentResult, setAssessmentResult] = useState<SpeechAssessmentResult | null>(null)

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const playbackPlayer = useAudioPlayer(recordedUri)
  const playbackStatus = useAudioPlayerStatus(playbackPlayer)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingDuration((prev) => prev + 1)
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRecording])

  const startRecording = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) return

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      })

      await recorder.prepareToRecordAsync()
      recorder.record()

      setIsRecording(true)
      setRecordingDuration(0)
      setRecordedUri(null)
      setAssessmentResult(null)
    } catch {
    }
  }

  const stopRecording = async () => {
    try {
      setIsRecording(false)
      await recorder.stop()
      setRecordedUri(recorder.uri)
    } catch {
    }
  }

  const playRecordedAudio = () => {
    if (!recordedUri) return
    if (playbackStatus.playing) {
      playbackPlayer.pause()
    } else {
      playbackPlayer.play()
    }
  }

  const handleEvaluate = async () => {
    if (!recordedUri || !activeExercise) return
    setIsEvaluating(true)
    try {
      const formData = new FormData()
      formData.append('file', {
        uri: recordedUri,
        name: 'audio_recording.m4a',
        type: 'audio/m4a',
      } as unknown as Blob)
      formData.append('exercise_id', activeExercise._id)

      const result = await practiceService.evaluateSpeakingAudio(formData)
      setAssessmentResult(result)
    } catch {
    } finally {
      setIsEvaluating(false)
    }
  }

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = secs % 60
    return `${mins}:${s < 10 ? '0' : ''}${s}`
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.ai} />
        <Text style={styles.loadingText}>Đang tải bài tập luyện nói AI...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải bài tập nói</Text>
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
        <Text style={styles.emptyTitle}>Chưa có bài tập nói</Text>
        <Text style={styles.emptySubtitle}>Các chủ đề nói đang được bổ sung, vui lòng quay lại sau.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()} activeOpacity={0.8}>
          <Text style={styles.backButtonText}>Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconButton} activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeExercise?.title || 'Luyện nói Speaking'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {activeExercise?.exercise_type || 'READ_ALOUD'} • {activeExercise?.difficulty_level || 'MEDIUM'}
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
                  onPress={() => {
                    setSelectedExercise(ex)
                    setAssessmentResult(null)
                    setRecordedUri(null)
                    setRecordingDuration(0)
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.exercisePillText, isSelected && styles.exercisePillTextActive]}>
                    Câu {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View style={styles.promptCard}>
          <View style={styles.promptBadgeRow}>
            <View style={styles.aiTag}>
              <Sparkles size={14} color={theme.colors.ai} />
              <Text style={styles.aiTagText}>Đọc to câu tiếng Anh sau</Text>
            </View>
          </View>

          <Text style={styles.promptEnglish}>
            {activeExercise?.prompt_text_en || activeExercise?.title || 'Practice speaking this sentence clearly.'}
          </Text>

          {activeExercise?.prompt_text_vi ? (
            <Text style={styles.promptVietnamese}>{activeExercise.prompt_text_vi}</Text>
          ) : null}
        </View>

        <View style={styles.recordingSection}>
          <Text style={styles.timerDisplay}>{formatDuration(recordingDuration)}</Text>

          <View style={styles.micButtonContainer}>
            {isRecording ? (
              <TouchableOpacity style={styles.micButtonActive} onPress={stopRecording} activeOpacity={0.85}>
                <Square size={28} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.micButton} onPress={startRecording} activeOpacity={0.85}>
                <Mic size={32} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.recordingHint}>
            {isRecording
              ? 'Đang ghi âm... Nhấn lại nút vuông để dừng'
              : recordedUri
              ? 'Đã ghi âm xong, bạn có thể nghe lại hoặc gửi chấm AI'
              : 'Nhấn vào micro để bắt đầu ghi âm'}
          </Text>
        </View>

        {recordedUri && (
          <View style={styles.playbackRow}>
            <TouchableOpacity style={styles.playbackBtn} onPress={playRecordedAudio} activeOpacity={0.8}>
              {playbackStatus.playing ? (
                <Pause size={18} color={theme.colors.textPrimary} />
              ) : (
                <Play size={18} color={theme.colors.textPrimary} style={{ marginLeft: 2 }} />
              )}
              <Text style={styles.playbackBtnText}>{playbackStatus.playing ? 'Tạm dừng' : 'Nghe lại'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reRecordBtn}
              onPress={() => {
                setRecordedUri(null)
                setRecordingDuration(0)
                setAssessmentResult(null)
              }}
              activeOpacity={0.8}
            >
              <RotateCcw size={16} color={theme.colors.textSecondary} />
              <Text style={styles.reRecordBtnText}>Ghi âm lại</Text>
            </TouchableOpacity>
          </View>
        )}

        {recordedUri && !assessmentResult && (
          <TouchableOpacity
            style={[styles.evaluateActionBtn, isEvaluating && styles.evaluateActionBtnDisabled]}
            onPress={handleEvaluate}
            disabled={isEvaluating}
            activeOpacity={0.85}
          >
            {isEvaluating ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Sparkles size={18} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.evaluateActionBtnText}>Chấm điểm phát âm cùng Gemini AI</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {assessmentResult && (
          <View style={styles.resultCard}>
            <View style={styles.scoreRow}>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreValue}>{assessmentResult.overall_score ?? 85}</Text>
                <Text style={styles.scoreLabel}>Tổng điểm</Text>
              </View>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreValue}>{assessmentResult.pronunciation_score ?? 80}</Text>
                <Text style={styles.scoreLabel}>Phát âm</Text>
              </View>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreValue}>{assessmentResult.fluency_score ?? 85}</Text>
                <Text style={styles.scoreLabel}>Lưu loát</Text>
              </View>
            </View>

            {assessmentResult.transcribed_text ? (
              <View style={styles.transcriptionBox}>
                <Text style={styles.resultSubheader}>Văn bản AI nghe được:</Text>
                <Text style={styles.transcriptionText}>{assessmentResult.transcribed_text}</Text>
              </View>
            ) : null}

            {assessmentResult.feedback_vi ? (
              <View style={styles.feedbackBox}>
                <Text style={styles.resultSubheader}>Nhận xét của AI:</Text>
                <Text style={styles.feedbackText}>{assessmentResult.feedback_vi}</Text>
              </View>
            ) : null}

            {assessmentResult.better_version ? (
              <View style={styles.betterVersionBox}>
                <Text style={styles.resultSubheader}>Cách diễn đạt tự nhiên hơn:</Text>
                <Text style={styles.betterVersionText}>{assessmentResult.better_version}</Text>
              </View>
            ) : null}
          </View>
        )}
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
    backgroundColor: theme.colors.ai,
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
    backgroundColor: theme.colors.ai,
    borderColor: theme.colors.ai,
  },
  exercisePillText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  exercisePillTextActive: {
    color: '#ffffff',
  },
  promptCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  promptBadgeRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.aiSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.xs,
  },
  aiTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.ai,
  },
  promptEnglish: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    lineHeight: 26,
    marginBottom: 8,
  },
  promptVietnamese: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  recordingSection: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md,
  },
  timerDisplay: {
    fontSize: 26,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 16,
  },
  micButtonContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.aiSoft,
    marginBottom: 14,
  },
  micButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: theme.colors.ai,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  micButtonActive: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  recordingHint: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  playbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
    marginBottom: theme.spacing.md,
  },
  playbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  playbackBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  reRecordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  reRecordBtnText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  evaluateActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.ai,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    marginTop: 8,
  },
  evaluateActionBtnDisabled: {
    opacity: 0.6,
  },
  evaluateActionBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
  resultCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginTop: theme.spacing.md,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  scoreBox: {
    alignItems: 'center',
  },
  scoreValue: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.ai,
  },
  scoreLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  resultSubheader: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 4,
  },
  transcriptionBox: {
    marginBottom: 10,
  },
  transcriptionText: {
    fontSize: 14,
    color: theme.colors.textPrimary,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  feedbackBox: {
    backgroundColor: theme.colors.aiSoft,
    padding: 10,
    borderRadius: theme.radius.md,
    marginBottom: 10,
  },
  feedbackText: {
    fontSize: 13,
    color: theme.colors.ai,
    lineHeight: 18,
  },
  betterVersionBox: {
    backgroundColor: theme.colors.successSoft,
    padding: 10,
    borderRadius: theme.radius.md,
  },
  betterVersionText: {
    fontSize: 13,
    color: theme.colors.success,
    lineHeight: 18,
  },
})
