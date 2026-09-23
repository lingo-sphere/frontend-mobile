// Màn hình luyện nói Speaking với ghi âm micro phân tích phát âm và chấm điểm AI
import { useState, useEffect } from 'react'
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
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.ai} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải bài tập luyện nói AI...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải bài tập nói</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#8b5cf6] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" className="mr-1.5" />
          <Text className="text-sm font-semibold text-white">Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <HelpCircle size={48} color={theme.colors.textTertiary} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Chưa có bài tập nói</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Các chủ đề nói đang được bổ sung, vui lòng quay lại sau.</Text>
        <TouchableOpacity className="bg-white border border-[#e2e8f0] px-5 py-2.5 rounded-lg" onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-sm font-semibold text-[#0f172a]">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-bold text-[#0f172a]" numberOfLines={1}>
            {activeExercise?.title || 'Luyện nói Speaking'}
          </Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">
            {activeExercise?.exercise_type || 'READ_ALOUD'} • {activeExercise?.difficulty_level || 'MEDIUM'}
          </Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="p-4 pb-12">
        <View className="mb-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {exercises.map((ex, index) => {
              const isSelected = (activeExercise?._id || '') === ex._id
              return (
                <TouchableOpacity
                  key={ex._id}
                  className={`px-3.5 py-2 rounded-full border ${isSelected ? 'bg-[#8b5cf6] border-[#8b5cf6]' : 'bg-white border-[#e2e8f0]'}`}
                  onPress={() => {
                    setSelectedExercise(ex)
                    setAssessmentResult(null)
                    setRecordedUri(null)
                    setRecordingDuration(0)
                  }}
                  activeOpacity={0.8}
                >
                  <Text className={`text-[13px] font-semibold ${isSelected ? 'text-white' : 'text-[#64748b]'}`}>
                    Câu {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-white rounded-xl p-5 border border-[#e2e8f0] mb-5">
          <View className="flex-row mb-3">
            <View className="flex-row items-center gap-1.5 bg-[#f5f3ff] px-2.5 py-1 rounded">
              <Sparkles size={14} color={theme.colors.ai} />
              <Text className="text-xs font-bold text-[#8b5cf6]">Đọc to câu tiếng Anh sau</Text>
            </View>
          </View>

          <Text className="text-lg font-bold text-[#0f172a] leading-[26px] mb-2">
            {activeExercise?.prompt_text_en || activeExercise?.title || 'Practice speaking this sentence clearly.'}
          </Text>

          {activeExercise?.prompt_text_vi ? (
            <Text className="text-sm text-[#64748b] leading-5">{activeExercise.prompt_text_vi}</Text>
          ) : null}
        </View>

        <View className="items-center justify-center py-4">
          <Text className="text-[26px] font-bold text-[#0f172a] mb-4">{formatDuration(recordingDuration)}</Text>

          <View className="w-20 h-20 rounded-full items-center justify-center bg-[#f5f3ff] mb-3.5">
            {isRecording ? (
              <TouchableOpacity className="w-[66px] h-[66px] rounded-full bg-[#ef4444] items-center justify-center shadow" onPress={stopRecording} activeOpacity={0.85}>
                <Square size={28} color="#ffffff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity className="w-[66px] h-[66px] rounded-full bg-[#8b5cf6] items-center justify-center shadow" onPress={startRecording} activeOpacity={0.85}>
                <Mic size={32} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>

          <Text className="text-[13px] text-[#64748b] text-center">
            {isRecording
              ? 'Đang ghi âm... Nhấn lại nút vuông để dừng'
              : recordedUri
              ? 'Đã ghi âm xong, bạn có thể nghe lại hoặc gửi chấm AI'
              : 'Nhấn vào micro để bắt đầu ghi âm'}
          </Text>
        </View>

        {recordedUri && (
          <View className="flex-row items-center justify-center gap-4 mt-3 mb-4">
            <TouchableOpacity className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-lg bg-white border border-[#e2e8f0]" onPress={playRecordedAudio} activeOpacity={0.8}>
              {playbackStatus.playing ? (
                <Pause size={18} color={theme.colors.textPrimary} />
              ) : (
                <Play size={18} color={theme.colors.textPrimary} className="ml-0.5" />
              )}
              <Text className="text-[13px] font-semibold text-[#0f172a]">{playbackStatus.playing ? 'Tạm dừng' : 'Nghe lại'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-1.5 px-3 py-2.5"
              onPress={() => {
                setRecordedUri(null)
                setRecordingDuration(0)
                setAssessmentResult(null)
              }}
              activeOpacity={0.8}
            >
              <RotateCcw size={16} color={theme.colors.textSecondary} />
              <Text className="text-[13px] text-[#64748b]">Ghi âm lại</Text>
            </TouchableOpacity>
          </View>
        )}

        {recordedUri && !assessmentResult && (
          <TouchableOpacity
            className={`flex-row items-center justify-center bg-[#8b5cf6] py-3.5 rounded-lg mt-2 ${isEvaluating ? 'opacity-60' : ''}`}
            onPress={handleEvaluate}
            disabled={isEvaluating}
            activeOpacity={0.85}
          >
            {isEvaluating ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Sparkles size={18} color="#ffffff" className="mr-2" />
                <Text className="text-[15px] font-bold text-white">Chấm điểm phát âm cùng Gemini AI</Text>
              </>
            )}
          </TouchableOpacity>
        )}

        {assessmentResult && (
          <View className="bg-white rounded-xl p-4 border border-[#e2e8f0] mt-4">
            <View className="flex-row justify-around mb-4 pb-4 border-b border-[#e2e8f0]">
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#8b5cf6]">{assessmentResult.overall_score ?? 85}</Text>
                <Text className="text-xs text-[#64748b] mt-1">Tổng điểm</Text>
              </View>
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#8b5cf6]">{assessmentResult.pronunciation_score ?? 80}</Text>
                <Text className="text-xs text-[#64748b] mt-1">Phát âm</Text>
              </View>
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#8b5cf6]">{assessmentResult.fluency_score ?? 85}</Text>
                <Text className="text-xs text-[#64748b] mt-1">Lưu loát</Text>
              </View>
            </View>

            {assessmentResult.transcribed_text ? (
              <View className="mb-2.5">
                <Text className="text-[13px] font-bold text-[#0f172a] mb-1">Văn bản AI nghe được:</Text>
                <Text className="text-sm text-[#0f172a] italic leading-5">{assessmentResult.transcribed_text}</Text>
              </View>
            ) : null}

            {assessmentResult.feedback_vi ? (
              <View className="bg-[#f5f3ff] p-2.5 rounded-lg mb-2.5">
                <Text className="text-[13px] font-bold text-[#0f172a] mb-1">Nhận xét của AI:</Text>
                <Text className="text-[13px] text-[#8b5cf6] leading-[18px]">{assessmentResult.feedback_vi}</Text>
              </View>
            ) : null}

            {assessmentResult.better_version ? (
              <View className="bg-[#f0fdf4] p-2.5 rounded-lg">
                <Text className="text-[13px] font-bold text-[#0f172a] mb-1">Cách diễn đạt tự nhiên hơn:</Text>
                <Text className="text-[13px] text-[#16a34a] leading-[18px]">{assessmentResult.better_version}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
