// Màn hình lật thẻ flashcard 3D và chấm điểm lặp lại ngắt quãng SRS cho học viên trên ứng dụng di động
import { useState, useRef } from 'react'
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
import { X, Volume2, RotateCw, Award, ArrowRight } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import type { LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { theme } from '@/styles/theme'

export default function SrsReviewScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ deckId?: string }>()
  const deckId = params.deckId || ''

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

  const handleRate = async (quality: number) => {
    const isCorrect = quality >= 3
    const timeSpent = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))

    const newResult = {
      card_id: currentCard?.id || currentCard?._id,
      lexical_item_id: currentCard?._id || currentCard?.id,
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
      } finally {
        setSubmitting(false)
      }
    }
  }

  if (deckLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-sm text-textSecondary mt-2.5">Đang chuẩn bị bộ thẻ ôn tập...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (!cards.length) {
    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center p-8">
          <Text className="text-base font-semibold text-textSecondary mb-4">Bộ thẻ này chưa có từ vựng</Text>
          <TouchableOpacity
            className="bg-primary flex-row items-center justify-center px-6 py-3.5 rounded-lg w-full"
            onPress={() => router.back()}
          >
            <Text className="text-[15px] font-bold text-white">Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (isCompleted) {
    const rememberedCount = reviewResults.filter((r) => r.is_correct).length
    const accuracy = Math.round((rememberedCount / reviewResults.length) * 100) || 0

    return (
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-full bg-streakSoft items-center justify-center mb-4">
            <Award size={48} color={theme.colors.streak} />
          </View>
          <Text className="text-2xl font-extrabold text-textPrimary text-center">Xuất sắc! Đã hoàn thành</Text>
          <Text className="text-sm text-textSecondary text-center mt-1.5 leading-5 mb-6">
            Bạn đã ôn tập xong toàn bộ {reviewResults.length} thẻ từ vựng trong buổi học này
          </Text>

          <View className="flex-row gap-4 mb-7">
            <View className="bg-surface py-4 px-6 rounded-xl border border-border items-center">
              <Text className="text-[26px] font-extrabold text-textPrimary">{rememberedCount}</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Đã thuộc tốt</Text>
            </View>
            <View className="bg-surface py-4 px-6 rounded-xl border border-border items-center">
              <Text className="text-[26px] font-extrabold text-primary">{accuracy}%</Text>
              <Text className="text-xs text-textSecondary mt-0.5">Tỷ lệ chính xác</Text>
            </View>
          </View>

          {submitting && (
            <Text className="text-xs text-textTertiary mb-3">Đang đồng bộ kết quả lên hệ thống...</Text>
          )}

          <TouchableOpacity
            className="bg-primary flex-row items-center justify-center px-6 py-3.5 rounded-lg w-full"
            onPress={() => router.replace('/(tabs)/vocabulary')}
          >
            <Text className="text-[15px] font-bold text-white">Về trang Từ vựng</Text>
            <ArrowRight size={18} color="#ffffff" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100)

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center px-6 py-2 gap-3">
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <X size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 h-2 bg-surfaceSubtle rounded-full overflow-hidden">
          <View className="h-full bg-primary" style={{ width: `${progressPercent}%` }} />
        </View>

        <Text className="text-[13px] font-bold text-textPrimary">
          {currentIndex + 1}/{cards.length}
        </Text>
      </View>

      <View className="flex-1 px-6 py-4 justify-center">
        <TouchableOpacity
          className="w-full h-[380px]"
          activeOpacity={0.95}
          onPress={flipCard}
        >
          <Animated.View
            className="absolute top-0 left-0 right-0 bottom-0 bg-surface rounded-2xl p-6 border-[1.5px] border-border justify-between z-10"
            style={{
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: frontInterpolate }],
            }}
          >
            <View className="flex-row justify-between items-center">
              <View className="bg-primarySoft px-2.5 py-1 rounded-sm">
                <Text className="text-xs font-bold text-primary">{currentCard?.cefr_level || 'Vocabulary'}</Text>
              </View>
              <TouchableOpacity
                className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center"
                onPress={() => {
                  if (currentCard?.word) {
                    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(currentCard.word)}&type=2`
                    setActiveAudio(audioUrl)
                    player.replace(audioUrl)
                    player.play()
                  }
                }}
                activeOpacity={0.7}
              >
                <Volume2 size={20} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>

            <View className="items-center justify-center my-5">
              <Text className="text-[32px] font-extrabold text-textPrimary text-center">{currentCard?.word}</Text>
              {currentCard?.pronunciation ? (
                <Text className="text-base text-textTertiary mt-2">/{currentCard.pronunciation}/</Text>
              ) : null}
            </View>

            <View className="flex-row items-center justify-center gap-1.5">
              <RotateCw size={14} color={theme.colors.textTertiary} />
              <Text className="text-xs text-textTertiary">Chạm vào thẻ để lật xem nghĩa</Text>
            </View>
          </Animated.View>

          <Animated.View
            className="absolute top-0 left-0 right-0 bottom-0 bg-surface rounded-2xl p-6 border-[1.5px] border-border justify-start z-20"
            style={{
              backfaceVisibility: 'hidden',
              transform: [{ rotateY: backInterpolate }],
            }}
          >
            <Text className="text-[22px] font-bold text-textPrimary text-center mb-1">{currentCard?.word}</Text>
            <Text className="text-xl font-bold text-primary text-center mb-4">
              {currentCard?.primary_meaning?.sm || currentCard?.primary_meaning?.d || 'Đang cập nhật'}
            </Text>

            {currentCard?.primary_meaning?.d ? (
              <View className="bg-surfaceSubtle p-4 rounded-lg mb-2.5">
                <Text className="text-[11px] font-bold text-textTertiary mb-0.5">Định nghĩa Anh - Anh:</Text>
                <Text className="text-[13px] text-textPrimary leading-[18px]">{currentCard.primary_meaning.d}</Text>
              </View>
            ) : null}

            {currentCard?.primary_meaning?.ex && currentCard.primary_meaning.ex.length > 0 ? (
              <View className="border-l-[3px] border-primary pl-2.5 my-1.5">
                <Text className="text-[13px] italic text-textPrimary leading-[18px]">"{currentCard.primary_meaning.ex[0]?.e}"</Text>
                {currentCard.primary_meaning.ex[0]?.v ? (
                  <Text className="text-xs text-textSecondary mt-0.5">{currentCard.primary_meaning.ex[0].v}</Text>
                ) : null}
              </View>
            ) : null}
          </Animated.View>
        </TouchableOpacity>
      </View>

      <View className="px-6 pb-8">
        <Text className="text-[13px] font-semibold text-textSecondary text-center mb-2.5">Bạn có nhớ từ này không?</Text>
        <View className="flex-row gap-2">
          <TouchableOpacity
            className="flex-1 py-2.5 rounded-lg items-center justify-center border bg-[#fee2e2] border-[#fca5a5]"
            onPress={() => handleRate(1)}
          >
            <Text className="text-[13px] font-bold text-error">Chưa nhớ</Text>
            <Text className="text-[10px] text-textSecondary mt-0.5">Lặp lại</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-2.5 rounded-lg items-center justify-center border bg-[#ffedd5] border-[#fed7aa]"
            onPress={() => handleRate(2)}
          >
            <Text className="text-[13px] font-bold text-streak">Khó</Text>
            <Text className="text-[10px] text-textSecondary mt-0.5">Ôn sớm</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-2.5 rounded-lg items-center justify-center border bg-[#dcfce7] border-[#86efac]"
            onPress={() => handleRate(4)}
          >
            <Text className="text-[13px] font-bold text-success">Tốt</Text>
            <Text className="text-[10px] text-textSecondary mt-0.5">Đã nhớ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-2.5 rounded-lg items-center justify-center border bg-primarySoft border-[#99f6e4]"
            onPress={() => handleRate(5)}
          >
            <Text className="text-[13px] font-bold text-primary">Dễ</Text>
            <Text className="text-[10px] text-textSecondary mt-0.5">Thuộc kỹ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}
