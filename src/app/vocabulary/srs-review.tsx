// Màn hình lật thẻ flashcard 3D và chấm điểm lặp lại ngắt quãng SRS cho học viên trên ứng dụng di động
import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { X, Volume2, RotateCw, Award, ArrowRight, Sparkles, BookOpen, Lightbulb } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { getCardDisplayInfo, type LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { showToast } from '@/components/ui/feedback/feedback.service'

export default function SrsReviewScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const params = useLocalSearchParams<{ deckId?: string }>()
  const deckId = params.deckId || ''

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isAuthLoading = useAuthStore((state) => state.isLoading)

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      showToast({ type: 'error', message: 'Vui lòng đăng nhập để thực hiện ôn tập SRS!' })
      router.replace('/(auth)/login')
    }
  }, [isAuthLoading, isAuthenticated, router])

  const { data: deck, isLoading: deckLoading } = useDeckDetailQuery(deckId)
  const cards: LexicalItem[] = deck?.cards || []

  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)
  const [reviewResults, setReviewResults] = useState<Array<{
    card_id?: string
    lexical_item_id?: string
    is_correct: boolean
    user_answer?: string
    time_spent_seconds?: number
  }>>([])

  const [isCompleted, setIsCompleted] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const flipAnimation = useRef(new Animated.Value(0)).current
  const startTimeRef = useRef<number>(Date.now())

  const flipCard = () => {
    if (isFlipped) {
      Animated.spring(flipAnimation, {
        toValue: 0,
        friction: 8,
        tension: 10,
        useNativeDriver: true,
      }).start(() => setIsFlipped(false))
    } else {
      Animated.spring(flipAnimation, {
        toValue: 180,
        friction: 8,
        tension: 10,
        useNativeDriver: true,
      }).start(() => setIsFlipped(true))
    }
  }

  const frontInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['0deg', '180deg'],
  })

  const backInterpolate = flipAnimation.interpolate({
    inputRange: [0, 180],
    outputRange: ['180deg', '360deg'],
  })

  const currentCard = cards[currentIndex]
  const currentCardInfo = currentCard ? getCardDisplayInfo(currentCard) : null

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(audioUrl)
    player.replace(audioUrl)
    player.play()
  }

  const handleRate = async (quality: number) => {
    const isCorrect = quality >= 3
    const timeSpent = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))

    const newResult = {
      card_id: currentCard?._id,
      lexical_item_id: currentCard?._id,
      is_correct: isCorrect,
      time_spent_seconds: timeSpent,
    }

    const nextResults = [...reviewResults, newResult]
    setReviewResults(nextResults)

    if (currentIndex + 1 < cards.length) {
      setIsFlipped(false)
      flipAnimation.setValue(0)
      setCurrentIndex((idx) => idx + 1)
      startTimeRef.current = Date.now()
    } else {
      setIsCompleted(true)
      setSubmitting(true)
      try {
        if (deckId) {
          const session = await vocabularyService.startReviewSession(deckId)
          if (session?._id) {
            await vocabularyService.submitReviewSession(session._id, {
              items: nextResults,
              duration_seconds: nextResults.reduce((acc, curr) => acc + (curr.time_spent_seconds || 1), 0),
            })
          }
        }
      } catch {
        showToast({ type: 'error', message: 'Không thể đồng bộ kết quả ôn tập lên máy chủ!' })
      } finally {
        setSubmitting(false)
      }
    }
  }

  if (deckLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">Đang chuẩn bị bộ thẻ flashcard...</Text>
      </SafeAreaView>
    )
  }

  if (!cards.length) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <RotateCw size={28} color={theme.colors.textTertiary} />
        </View>
        <Text className="text-base font-bold text-textPrimary text-center mb-1">Bộ thẻ này chưa có từ vựng</Text>
        <Text className="text-xs text-textSecondary text-center mb-5 leading-5">
          Vui lòng thêm các thẻ từ vựng vào bộ thẻ trước khi bắt đầu phiên ôn tập SRS.
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-primaryForeground text-xs font-bold">Quay lại danh sách</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (isCompleted) {
    const rememberedCount = reviewResults.filter((r) => r.is_correct).length
    const accuracy = Math.round((rememberedCount / reviewResults.length) * 100) || 0

    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-6">
          <View className="w-20 h-20 rounded-full bg-streakSoft items-center justify-center mb-4 border border-streak/20">
            <Award size={44} color={theme.colors.streak} />
          </View>
          <Text className="text-2xl font-black text-textPrimary text-center">Xuất sắc! Đã hoàn thành</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 mb-6 max-w-[280px]">
            Bạn đã ôn tập xong toàn bộ {reviewResults.length} thẻ từ vựng theo thuật toán lặp lại ngắt quãng
          </Text>

          <View className="flex-row gap-3 w-full mb-6">
            <View className="flex-1 bg-surface py-4 px-4 rounded-2xl border border-border/80 shadow-sm items-center">
              <Text className="text-2xl font-black text-textPrimary">{rememberedCount}</Text>
              <Text className="text-[11px] font-semibold text-textSecondary mt-0.5">Đã thuộc tốt</Text>
            </View>
            <View className="flex-1 bg-surface py-4 px-4 rounded-2xl border border-border/80 shadow-sm items-center">
              <Text className="text-2xl font-black text-primary">{accuracy}%</Text>
              <Text className="text-[11px] font-semibold text-textSecondary mt-0.5">Tỷ lệ chính xác</Text>
            </View>
          </View>

          {submitting && (
            <View className="flex-row items-center gap-1.5 mb-3">
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text className="text-[11px] text-textTertiary font-medium">Đang đồng bộ phiên học lên hệ thống...</Text>
            </View>
          )}

          <TouchableOpacity
            className="bg-primary flex-row items-center justify-center py-3.5 px-6 rounded-2xl w-full shadow-sm"
            onPress={() => router.replace('/(tabs)/vocabulary')}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-extrabold text-primaryForeground">{t('vocabExtra.backToVocabulary')}</Text>
            <ArrowRight size={16} color="#ffffff" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100)

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center px-4 py-2.5 gap-3 border-b border-border/60 bg-surface">
        <TouchableOpacity
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.7}
        >
          <X size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1">
          <View className="h-2 bg-surfaceSubtle rounded-full overflow-hidden mb-1">
            <View className="h-full bg-primary rounded-full" style={{ width: `${progressPercent}%` }} />
          </View>
        </View>

        <View className="bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
          <Text className="text-[11px] font-black text-primary">
            {currentIndex + 1}/{cards.length}
          </Text>
        </View>
      </View>

      <View className="flex-1 px-4 py-4 justify-center">
        <TouchableOpacity
          className="w-full h-[420px]"
          activeOpacity={0.96}
          onPress={flipCard}
        >
          <Animated.View
            className="absolute top-0 left-0 right-0 bottom-0 bg-surface rounded-3xl p-6 border border-border/80 shadow-md justify-between z-10"
            style={{
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: frontInterpolate }],
            }}
          >
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-1.5">
                <View className="bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
                  <Text className="text-xs font-black text-primary">{currentCardInfo?.cefrLevel || 'A1'}</Text>
                </View>
                {currentCardInfo?.wordType ? (
                  <View className="bg-surfaceSubtle px-2 py-1 rounded-xl border border-border/60">
                    <Text className="text-[10px] font-black text-textTertiary uppercase">
                      {currentCardInfo.wordType}
                    </Text>
                  </View>
                ) : null}
              </View>

              <TouchableOpacity
                className="w-10 h-10 rounded-2xl bg-primarySoft/80 items-center justify-center border border-primary/25"
                onPress={() => handlePlayWord(currentCardInfo?.word)}
                activeOpacity={0.7}
              >
                <Volume2 size={18} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            <View className="items-center justify-center my-auto py-4">
              <Text className="text-4xl font-black text-textPrimary text-center tracking-tight leading-tight">
                {currentCardInfo?.word}
              </Text>
              {currentCardInfo?.pronunciation ? (
                <View className="bg-surfaceSubtle px-3.5 py-1.5 rounded-full mt-3 border border-border/60">
                  <Text className="text-xs font-mono font-bold text-textTertiary">
                    /{currentCardInfo.pronunciation}/
                  </Text>
                </View>
              ) : null}
            </View>

            <View className="flex-row items-center justify-center gap-2 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/60">
              <RotateCw size={13} color={theme.colors.textTertiary} />
              <Text className="text-[11px] font-bold text-textTertiary">{t('vocabExtra.srsTapToFlip')}</Text>
            </View>
          </Animated.View>

          <Animated.View
            className="absolute top-0 left-0 right-0 bottom-0 bg-surface rounded-3xl p-6 border-2 border-primary/25 shadow-md justify-between z-20"
            style={{
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: backInterpolate }],
            }}
          >
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-1.5">
                <View className="bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
                  <Text className="text-xs font-black text-primary">{currentCardInfo?.cefrLevel || 'A1'}</Text>
                </View>
                {currentCardInfo?.wordType ? (
                  <View className="bg-surfaceSubtle px-2 py-1 rounded-xl border border-border/60">
                    <Text className="text-[10px] font-black text-textTertiary uppercase">
                      {currentCardInfo.wordType}
                    </Text>
                  </View>
                ) : null}
              </View>

              <TouchableOpacity
                className="w-10 h-10 rounded-2xl bg-primarySoft/80 items-center justify-center border border-primary/25"
                onPress={() => handlePlayWord(currentCardInfo?.word)}
                activeOpacity={0.7}
              >
                <Volume2 size={18} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            <View className="my-auto py-2">
              <Text className="text-xl font-bold text-textPrimary text-center mb-0.5">
                {currentCardInfo?.word}
              </Text>
              {currentCardInfo?.pronunciation ? (
                <Text className="text-xs font-mono text-textTertiary text-center mb-3">
                  /{currentCardInfo.pronunciation}/
                </Text>
              ) : null}

              <View className="bg-primarySoft p-4 rounded-2xl border border-primary/20 mb-3 items-center justify-center">
                <Text className="text-2xl font-black text-primary text-center leading-8">
                  {currentCardInfo?.meaning || 'Đang cập nhật nghĩa'}
                </Text>
              </View>

              {currentCardInfo?.exampleSentence ? (
                <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
                  <Text className="text-xs italic text-textPrimary leading-5 font-medium">
                    "{currentCardInfo.exampleSentence}"
                  </Text>
                  {currentCardInfo.exampleMeaning ? (
                    <Text className="text-[11px] text-textSecondary mt-1">
                      {currentCardInfo.exampleMeaning}
                    </Text>
                  ) : null}
                </View>
              ) : currentCardInfo?.definitionEn ? (
                <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mb-0.5">Định nghĩa</Text>
                  <Text className="text-xs text-textSecondary leading-5">
                    {currentCardInfo.definitionEn}
                  </Text>
                </View>
              ) : (
                <View className="bg-surfaceSubtle p-2.5 rounded-2xl border border-border/60 flex-row items-center gap-2">
                  <Lightbulb size={14} color={theme.colors.warning} />
                  <Text className="text-[11px] text-textSecondary flex-1">
                    Lặp lại ngắt quãng giúp ghim từ này vào trí nhớ dài hạn.
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center justify-center gap-2 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/60">
              <RotateCw size={13} color={theme.colors.textTertiary} />
              <Text className="text-[11px] font-bold text-textTertiary">{t('vocabExtra.srsTapToFlipBack')}</Text>
            </View>
          </Animated.View>
        </TouchableOpacity>
      </View>

      <View className="px-4 pb-6 pt-1">
        <Text className="text-xs font-bold text-textSecondary text-center mb-2.5">
          {t('vocabExtra.srsHowWellRemember')}
        </Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            className="flex-1 py-3 px-1 rounded-2xl items-center justify-center border bg-rose-500/10 border-rose-500/30"
            onPress={() => handleRate(1)}
            activeOpacity={0.75}
          >
            <View className="w-1.5 h-1.5 rounded-full bg-rose-500 mb-1" />
            <Text className="text-xs font-black text-rose-600">{t('vocabExtra.again')}</Text>
            <Text className="text-[9px] font-bold text-rose-500/80 mt-0.5">{t('vocabExtra.repeatImmediately')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-3 px-1 rounded-2xl items-center justify-center border bg-amber-500/10 border-amber-500/30"
            onPress={() => handleRate(2)}
            activeOpacity={0.75}
          >
            <View className="w-1.5 h-1.5 rounded-full bg-amber-500 mb-1" />
            <Text className="text-xs font-black text-amber-700">{t('vocabExtra.hard')}</Text>
            <Text className="text-[9px] font-bold text-amber-600/80 mt-0.5">{t('vocabExtra.reviewSoon')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-3 px-1 rounded-2xl items-center justify-center border bg-emerald-500/10 border-emerald-500/30"
            onPress={() => handleRate(4)}
            activeOpacity={0.75}
          >
            <View className="w-1.5 h-1.5 rounded-full bg-emerald-500 mb-1" />
            <Text className="text-xs font-black text-emerald-700">{t('vocabExtra.good')}</Text>
            <Text className="text-[9px] font-bold text-emerald-600/80 mt-0.5">{t('vocabExtra.remembered')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-3 px-1 rounded-2xl items-center justify-center border bg-sky-500/10 border-sky-500/30"
            onPress={() => handleRate(5)}
            activeOpacity={0.75}
          >
            <View className="w-1.5 h-1.5 rounded-full bg-sky-500 mb-1" />
            <Text className="text-xs font-black text-sky-700">{t('vocabExtra.easy')}</Text>
            <Text className="text-[9px] font-bold text-sky-600/80 mt-0.5">{t('vocabExtra.mastered')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}
