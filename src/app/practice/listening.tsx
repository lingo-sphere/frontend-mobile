// Màn hình luyện nghe chép chính tả Dictation với trình phát âm thanh và kiểm tra từng câu
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('practice.preparingDictation')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.cannotLoadListening')}</Text>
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
        <Text className="text-base font-bold text-textPrimary">{t('practice.noListeningExercises')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.academicTeamUpdating')}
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

  const rawTarget = activeExercise?.transcript || activeExercise?.title || ''
  const hintString = rawTarget.slice(0, revealedHints)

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
            {activeExercise?.title || t('practiceSub.dictationTitle')}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            CEFR {activeExercise?.cefr_level || 'A2'} • {activeExercise?.difficulty_level || 'EASY'}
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
                  onPress={() => handleSelectExercise(ex)}
                  activeOpacity={0.8}
                >
                  <Text className={`text-xs font-bold ${isSelected ? 'text-primaryForeground' : 'text-textSecondary'}`}>
                    {t('practice.exerciseNum', { num: index + 1 })}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <View className="flex-row items-center gap-1.5">
              <Volume2 size={18} color={theme.colors.primary} />
              <Text className="text-xs font-extrabold text-textPrimary">{t('practice.dictationAudio')}</Text>
            </View>
            <Text className="text-xs font-semibold text-textTertiary">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (activeExercise?.duration_seconds || 0))}
            </Text>
          </View>

          <View className="h-1.5 bg-surfaceSubtle rounded-full overflow-hidden mb-4 border border-border/40">
            <View
              className="h-full bg-primary rounded-full"
              style={{
                width: `${playerStatus.duration > 0 ? Math.min(100, (playerStatus.currentTime / playerStatus.duration) * 100) : 0}%`,
              }}
            />
          </View>

          <View className="flex-row items-center justify-center gap-4">
            <TouchableOpacity
              className="flex-row items-center gap-1 px-3.5 py-2 rounded-xl bg-surfaceSubtle border border-border/60"
              onPress={replayFiveSeconds}
              activeOpacity={0.8}
            >
              <RotateCcw size={16} color={theme.colors.textPrimary} />
              <Text className="text-xs font-bold text-textPrimary">-5s</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="w-14 h-14 rounded-2xl bg-primary items-center justify-center shadow-sm"
              onPress={togglePlayback}
              activeOpacity={0.85}
            >
              {playerStatus.playing ? (
                <Pause size={22} color="#ffffff" />
              ) : (
                <Play size={22} color="#ffffff" className="ml-0.5" />
              )}
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-1 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25"
              onPress={handleHint}
              activeOpacity={0.8}
            >
              <Lightbulb size={16} color={theme.colors.warning} />
              <Text className="text-xs font-bold text-amber-800">{t('common.hint', { defaultValue: 'Hint' })}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {revealedHints > 0 && (
          <View className="flex-row items-center gap-2 bg-amber-500/10 p-3 rounded-2xl mb-4 border border-amber-500/20">
            <Sparkles size={16} color={theme.colors.warning} />
            <Text className="text-xs text-amber-900 leading-4">
              {t('practice.charHint')}<Text className="font-black text-amber-950">{hintString}</Text>...
            </Text>
          </View>
        )}

        <View className="mb-4">
          <Text className="text-xs font-extrabold text-textPrimary mb-2 uppercase tracking-wide">
            {t('practiceSub.typeWhatYouHear')}
          </Text>
          <TextInput
            className="bg-surface border border-border/80 rounded-2xl p-4 text-xs text-textPrimary min-h-[120px] leading-5 shadow-sm"
            multiline
            placeholder={t('practiceSub.dictationPlaceholder')}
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
            className={`p-4 rounded-2xl mb-4 border shadow-sm ${
              checkResult.isCorrect ? 'bg-successSoft border-success/30' : 'bg-warningSoft border-warning/30'
            }`}
          >
            <View className="flex-row items-center gap-2 mb-2">
              {checkResult.isCorrect ? (
                <CheckCircle2 size={20} color={theme.colors.success} />
              ) : (
                <XCircle size={20} color={theme.colors.warning} />
              )}
              <Text className="text-xs font-black text-textPrimary">
                {checkResult.isCorrect ? t('practice.excellentCorrect') : t('practice.needsImprovement')} ({checkResult.accuracy}%)
              </Text>
            </View>

            <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">{t('practice.standardScript')}</Text>
            <Text className="text-xs font-bold text-textPrimary leading-5">{checkResult.correctText}</Text>
          </View>
        )}

        {submittedSuccess && (
          <View className="flex-row items-center gap-2 bg-successSoft p-3 rounded-2xl mb-4 border border-success/30">
            <CheckCircle2 size={18} color={theme.colors.success} />
            <Text className="text-xs text-success font-bold">{t('practiceSub.savedAttemptSuccess')}</Text>
          </View>
        )}

        <View className="mt-1">
          {!checkResult ? (
            <TouchableOpacity
              className={`bg-primary py-3.5 rounded-2xl items-center justify-center shadow-sm ${
                !userInput.trim() ? 'opacity-40' : ''
              }`}
              onPress={handleCheck}
              disabled={!userInput.trim()}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-extrabold text-primaryForeground">{t('practiceSub.checkAnswerBtn')}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              className={`bg-primary py-3.5 rounded-2xl items-center justify-center shadow-sm ${
                (isSubmitting || submittedSuccess) ? 'opacity-40' : ''
              }`}
              onPress={handleSubmitAttempt}
              disabled={isSubmitting || submittedSuccess}
              activeOpacity={0.85}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-xs font-extrabold text-primaryForeground">
                  {submittedSuccess ? t('practice.completed') : t('practiceSub.saveAndContinue')}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
