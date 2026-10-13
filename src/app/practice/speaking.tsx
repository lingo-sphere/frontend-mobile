// Màn hình luyện nói Speaking với ghi âm micro phân tích phát âm và chấm điểm AI
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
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
  const { t } = useTranslation()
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
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.ai} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('practice.preparingSpeaking')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.cannotLoadSpeaking')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.checkNetworkRetry')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-primary px-6 py-3 rounded-2xl shadow-sm gap-2"
          onPress={() => refetch()}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <HelpCircle size={30} color={theme.colors.textTertiary} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.noSpeakingExercises')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.speakingTopicsUpdating')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-xs font-bold text-primaryForeground">{t('common.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
            {activeExercise?.title || t('practiceSub.speakingTitle')}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {activeExercise?.exercise_type || 'READ_ALOUD'} • {activeExercise?.difficulty_level || 'MEDIUM'}
          </Text>
        </View>
        <View className="w-9" />
      </View>

      <ScrollView contentContainerClassName="p-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="mb-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {exercises.map((ex, index) => {
              const isSelected = (activeExercise?._id || '') === ex._id
              return (
                <TouchableOpacity
                  key={ex._id}
                  className={`px-3.5 py-1.5 rounded-xl border ${
                    isSelected ? 'bg-primary border-primary shadow-sm' : 'bg-surface border-border/80'
                  }`}
                  onPress={() => {
                    setSelectedExercise(ex)
                    setAssessmentResult(null)
                    setRecordedUri(null)
                    setRecordingDuration(0)
                  }}
                  activeOpacity={0.8}
                >
                  <Text className={`text-xs font-bold ${isSelected ? 'text-primaryForeground' : 'text-textSecondary'}`}>
                    {t('practice.questionNumberPrefix', { num: index + 1 })}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row mb-3">
            <View className="flex-row items-center gap-1.5 bg-purple-500/10 px-2.5 py-1 rounded-xl border border-purple-500/20">
              <Sparkles size={13} color={theme.colors.ai} />
              <Text className="text-xs font-bold text-purple-700">{t('practiceSub.readAloudPrompt')}</Text>
            </View>
          </View>

          <Text className="text-base font-bold text-textPrimary leading-7 mb-2">
            {activeExercise?.prompt_text_en || activeExercise?.title || 'Practice speaking this sentence clearly.'}
          </Text>

          {activeExercise?.prompt_text_vi ? (
            <Text className="text-xs text-textSecondary leading-5">{activeExercise.prompt_text_vi}</Text>
          ) : null}
        </View>

        <View className="items-center justify-center py-4 bg-surface rounded-3xl border border-border/80 shadow-sm mb-4">
          <Text className="text-3xl font-black text-textPrimary mb-4 tracking-tight">{formatDuration(recordingDuration)}</Text>

          <View className="w-20 h-20 rounded-full items-center justify-center bg-purple-500/10 mb-3 border border-purple-500/20">
            {isRecording ? (
              <TouchableOpacity
                className="w-16 h-16 rounded-full bg-error items-center justify-center shadow-sm"
                onPress={stopRecording}
                activeOpacity={0.85}
              >
                <Square size={24} color="#ffffff" fill="#ffffff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                className="w-16 h-16 rounded-full bg-primary items-center justify-center shadow-sm"
                onPress={startRecording}
                activeOpacity={0.85}
              >
                <Mic size={28} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>

          <Text className="text-xs text-textSecondary text-center font-medium max-w-[260px] leading-5">
            {isRecording ? t('practiceSub.recordingInProgress') : recordedUri ? t('practiceSub.recordedReady') : t('practiceSub.tapToRecord')}
          </Text>
        </View>

        {recordedUri && (
          <View className="flex-row items-center justify-center gap-3 mb-4">
            <TouchableOpacity
              className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-surface border border-border/80 shadow-sm"
              onPress={playRecordedAudio}
              activeOpacity={0.8}
            >
              {playbackStatus.playing ? (
                <Pause size={16} color={theme.colors.textPrimary} />
              ) : (
                <Play size={16} color={theme.colors.textPrimary} className="ml-0.5" />
              )}
              <Text className="text-xs font-bold text-textPrimary">
                {playbackStatus.playing ? t('practiceSub.pauseAudio') : t('practiceSub.listenRecording')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/60"
              onPress={() => {
                setRecordedUri(null)
                setRecordingDuration(0)
                setAssessmentResult(null)
              }}
              activeOpacity={0.8}
            >
              <RotateCcw size={15} color={theme.colors.textSecondary} />
              <Text className="text-xs font-semibold text-textSecondary">{t('practiceSub.rerecord')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {recordedUri && !assessmentResult && (
          <TouchableOpacity
            className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm ${
              isEvaluating ? 'opacity-60' : ''
            }`}
            onPress={handleEvaluate}
            disabled={isEvaluating}
            activeOpacity={0.85}
          >
            {isEvaluating ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Sparkles size={16} color="#ffffff" className="mr-2" />
                <Text className="text-xs font-extrabold text-primaryForeground">{t('practiceSub.evaluateSpeakingBtn')}</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {assessmentResult && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mt-2">
            <View className="flex-row justify-around mb-4 pb-4 border-b border-border/60">
              <View className="items-center">
                <Text className="text-2xl font-black text-primary">{assessmentResult.overall_score ?? 85}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practiceSub.overallScore')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{assessmentResult.pronunciation_score ?? 80}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practiceSub.pronunciationScore')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{assessmentResult.fluency_score ?? 85}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practiceSub.fluencyScore')}</Text>
              </View>
            </View>

            {assessmentResult.transcribed_text ? (
              <View className="mb-3 bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
                <Text className="text-[10px] font-extrabold text-textTertiary uppercase mb-1">{t('practice.speechRecognized')}</Text>
                <Text className="text-xs text-textPrimary italic leading-5">"{assessmentResult.transcribed_text}"</Text>
              </View>
            ) : null}

            {assessmentResult.feedback_vi ? (
              <View className="bg-purple-500/10 p-3.5 rounded-2xl mb-3 border border-purple-500/20">
                <Text className="text-xs font-bold text-purple-900 mb-1">{t('practice.tutorFeedback')}</Text>
                <Text className="text-xs text-purple-800 leading-5">{assessmentResult.feedback_vi}</Text>
              </View>
            ) : null}

            {assessmentResult.better_version ? (
              <View className="bg-successSoft p-3.5 rounded-2xl border border-success/30">
                <Text className="text-xs font-bold text-success mb-1">{t('practice.naturalPronunciation')}</Text>
                <Text className="text-xs text-emerald-900 leading-5">{assessmentResult.better_version}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
