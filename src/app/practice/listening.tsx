// Màn hình luyện nghe chép chính tả Dictation với trình phát âm thanh và kiểm tra từng câu
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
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
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải bài nghe chép chính tả...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải dữ liệu</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#059669] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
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
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Chưa có bài tập nghe</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Các bài tập đang được cập nhật, bạn vui lòng quay lại sau.</Text>
        <TouchableOpacity className="bg-white border border-[#e2e8f0] px-5 py-2.5 rounded-lg" onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-sm font-semibold text-[#0f172a]">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  const rawTarget = activeExercise?.transcript || activeExercise?.title || ''
  const hintString = rawTarget.slice(0, revealedHints)

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-bold text-[#0f172a]" numberOfLines={1}>
            {activeExercise?.title || 'Nghe chép chính tả'}
          </Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">
            CEFR {activeExercise?.cefr_level || 'A2'} • {activeExercise?.difficulty_level || 'EASY'}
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
                  className={`px-3.5 py-2 rounded-full border ${isSelected ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}
                  onPress={() => handleSelectExercise(ex)}
                  activeOpacity={0.8}
                >
                  <Text className={`text-[13px] font-semibold ${isSelected ? 'text-white' : 'text-[#64748b]'}`}>
                    Bài {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-white rounded-xl p-4 border border-[#e2e8f0] mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <View className="flex-row items-center gap-1.5">
              <Volume2 size={20} color={theme.colors.primary} />
              <Text className="text-[13px] font-semibold text-[#0f172a]">Audio bài nghe</Text>
            </View>
            <Text className="text-xs font-semibold text-[#64748b]">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (activeExercise?.duration_seconds || 0))}
            </Text>
          </View>

          <View className="h-1.5 bg-[#e2e8f0] rounded overflow-hidden mb-4">
            <View
              className="h-full bg-[#059669] rounded"
              style={{
                width: `${playerStatus.duration > 0 ? Math.min(100, (playerStatus.currentTime / playerStatus.duration) * 100) : 0}%`,
              }}
            />
          </View>

          <View className="flex-row items-center justify-center gap-5">
            <TouchableOpacity className="flex-row items-center gap-1 px-3 py-2 rounded-lg bg-[#f8fafc]" onPress={replayFiveSeconds} activeOpacity={0.8}>
              <RotateCcw size={18} color={theme.colors.textPrimary} />
              <Text className="text-xs font-semibold text-[#0f172a]">-5s</Text>
            </TouchableOpacity>

            <TouchableOpacity className="w-[54px] h-[54px] rounded-full bg-[#059669] items-center justify-center shadow" onPress={togglePlayback} activeOpacity={0.85}>
              {playerStatus.playing ? (
                <Pause size={24} color="#ffffff" />
              ) : (
                <Play size={24} color="#ffffff" className="ml-0.5" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-1 px-3 py-2 rounded-lg bg-[#f8fafc]"
              onPress={handleHint}
              activeOpacity={0.8}
            >
              <Lightbulb size={18} color={theme.colors.streak} />
              <Text className="text-xs font-semibold text-[#f59e0b]">Gợi ý</Text>
            </TouchableOpacity>
          </View>
        </View>

        {revealedHints > 0 && (
          <View className="flex-row items-center gap-2 bg-[#fff7ed] p-2.5 rounded-lg mb-4 border border-[#fed7aa]">
            <Sparkles size={16} color={theme.colors.streak} />
            <Text className="text-[13px] text-[#ea580c]">
              Gợi ý: <Text className="font-bold">{hintString}</Text>...
            </Text>
          </View>
        )}

        <View className="mb-4">
          <Text className="text-sm font-semibold text-[#0f172a] mb-2">Gõ lại những gì bạn nghe được:</Text>
          <TextInput
            className="bg-white border border-[#e2e8f0] rounded-lg p-4 text-[15px] text-[#0f172a] min-h-[120px]"
            multiline
            placeholder="Gõ các từ nghe được tại đây..."
            placeholderTextColor={theme.colors.textTertiary}
            value={userInput}
            onChangeText={(text) => {
              setUserInput(text)
              if (checkResult) setCheckResult(null)
            }}
            textAlignVertical="top"
          />
        </View>

        {checkResult && (
          <View
            className={`p-4 rounded-lg mb-4 border ${checkResult.isCorrect ? 'bg-[#f0fdf4] border-[#bbf7d0]' : 'bg-[#fefce8] border-[#fef08a]'}`}
          >
            <View className="flex-row items-center gap-2 mb-2">
              {checkResult.isCorrect ? (
                <CheckCircle2 size={24} color={theme.colors.success} />
              ) : (
                <XCircle size={24} color={theme.colors.warning} />
              )}
              <Text className="text-[15px] font-bold text-[#0f172a]">
                {checkResult.isCorrect ? 'Chính xác xuất sắc!' : 'Cần cải thiện'} ({checkResult.accuracy}%)
              </Text>
            </View>

            <Text className="text-xs font-semibold text-[#64748b] mb-1">Đáp án chuẩn của đoạn:</Text>
            <Text className="text-sm font-semibold text-[#0f172a] leading-5">{checkResult.correctText}</Text>
          </View>
        )}

        {submittedSuccess && (
          <View className="flex-row items-center gap-2 bg-[#f0fdf4] p-3 rounded-lg mb-4">
            <CheckCircle2 size={20} color={theme.colors.success} />
            <Text className="text-[13px] text-[#16a34a] font-semibold">Đã lưu kết quả bài làm vào hồ sơ học tập!</Text>
          </View>
        )}

        <View className="mt-1.5">
          {!checkResult ? (
            <TouchableOpacity
              className={`bg-[#059669] py-3.5 rounded-lg items-center justify-center ${!userInput.trim() ? 'opacity-50' : ''}`}
              onPress={handleCheck}
              disabled={!userInput.trim()}
              activeOpacity={0.85}
            >
              <Text className="text-[15px] font-bold text-white">Kiểm tra đáp án</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              className={`bg-[#059669] py-3.5 rounded-lg items-center justify-center ${(isSubmitting || submittedSuccess) ? 'opacity-50' : ''}`}
              onPress={handleSubmitAttempt}
              disabled={isSubmitting || submittedSuccess}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-[15px] font-bold text-white">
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
