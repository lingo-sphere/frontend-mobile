// Màn hình lật thẻ flashcard 3D và chấm điểm lặp lại ngắt quãng SRS cho học viên trên ứng dụng di động
import { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Animated,
} from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { X, Volume2, RotateCw, CheckCircle2, Award, ArrowRight } from 'lucide-react-native'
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
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang chuẩn bị bộ thẻ ôn tập...</Text>
        </View>
      </SafeAreaView>
    )
  }

  if (!cards.length) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>Bộ thẻ này chưa có từ vựng</Text>
          <TouchableOpacity style={styles.finishButton} onPress={() => router.back()}>
            <Text style={styles.finishButtonText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (isCompleted) {
    const rememberedCount = reviewResults.filter((r) => r.is_correct).length
    const accuracy = Math.round((rememberedCount / reviewResults.length) * 100) || 0

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.resultContainer}>
          <View style={styles.celebrationBadge}>
            <Award size={48} color={theme.colors.streak} />
          </View>
          <Text style={styles.resultTitle}>Xuất sắc! Đã hoàn thành</Text>
          <Text style={styles.resultSubtitle}>
            Bạn đã ôn tập xong toàn bộ {reviewResults.length} thẻ từ vựng trong buổi học này
          </Text>

          <View style={styles.resultStatsRow}>
            <View style={styles.resultStatBox}>
              <Text style={styles.resultStatNumber}>{rememberedCount}</Text>
              <Text style={styles.resultStatLabel}>Đã thuộc tốt</Text>
            </View>
            <View style={styles.resultStatBox}>
              <Text style={[styles.resultStatNumber, { color: theme.colors.primary }]}>{accuracy}%</Text>
              <Text style={styles.resultStatLabel}>Tỷ lệ chính xác</Text>
            </View>
          </View>

          {submitting && (
            <Text style={styles.syncText}>Đang đồng bộ kết quả lên hệ thống...</Text>
          )}

          <TouchableOpacity
            style={styles.finishButton}
            onPress={() => router.replace('/(tabs)/vocabulary')}
          >
            <Text style={styles.finishButtonText}>Về trang Từ vựng</Text>
            <ArrowRight size={18} color="#ffffff" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100)

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <X size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.progressBarWrapper}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>

        <Text style={styles.progressCounter}>
          {currentIndex + 1}/{cards.length}
        </Text>
      </View>

      <View style={styles.cardArea}>
        <TouchableOpacity
          style={styles.cardTouchable}
          activeOpacity={0.95}
          onPress={flipCard}
        >
          <Animated.View
            style={[
              styles.cardFace,
              styles.cardFront,
              { transform: [{ rotateY: frontInterpolate }] },
            ]}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.cefrTag}>
                <Text style={styles.cefrTagText}>{currentCard?.cefr_level || 'Vocabulary'}</Text>
              </View>
              <TouchableOpacity
                style={styles.audioSpeaker}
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


            <View style={styles.wordMainContainer}>
              <Text style={styles.flashcardWord}>{currentCard?.word}</Text>
              {currentCard?.pronunciation ? (
                <Text style={styles.flashcardIpa}>/{currentCard.pronunciation}/</Text>
              ) : null}
            </View>

            <View style={styles.tapToFlipRow}>
              <RotateCw size={14} color={theme.colors.textTertiary} />
              <Text style={styles.tapToFlipText}>Chạm vào thẻ để lật xem nghĩa</Text>
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.cardFace,
              styles.cardBack,
              { transform: [{ rotateY: backInterpolate }] },
            ]}
          >
            <Text style={styles.backWord}>{currentCard?.word}</Text>
            <Text style={styles.backVietnamese}>
              {currentCard?.primary_meaning?.sm || currentCard?.primary_meaning?.d || 'Đang cập nhật'}
            </Text>

            {currentCard?.primary_meaning?.d ? (
              <View style={styles.defContainer}>
                <Text style={styles.defLabel}>Định nghĩa Anh - Anh:</Text>
                <Text style={styles.defText}>{currentCard.primary_meaning.d}</Text>
              </View>
            ) : null}

            {currentCard?.primary_meaning?.ex && currentCard.primary_meaning.ex.length > 0 ? (
              <View style={styles.exampleContainer}>
                <Text style={styles.exampleEn}>"{currentCard.primary_meaning.ex[0]?.e}"</Text>
                {currentCard.primary_meaning.ex[0]?.v ? (
                  <Text style={styles.exampleVi}>{currentCard.primary_meaning.ex[0].v}</Text>
                ) : null}
              </View>
            ) : null}
          </Animated.View>
        </TouchableOpacity>
      </View>

      <View style={styles.actionSection}>
        <Text style={styles.actionPrompt}>Bạn có nhớ từ này không?</Text>
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: '#fee2e2', borderColor: '#fca5a5' }]}
            onPress={() => handleRate(1)}
          >
            <Text style={[styles.rateButtonText, { color: theme.colors.error }]}>Chưa nhớ</Text>
            <Text style={styles.rateSubText}>Lặp lại</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: '#ffedd5', borderColor: '#fed7aa' }]}
            onPress={() => handleRate(2)}
          >
            <Text style={[styles.rateButtonText, { color: theme.colors.streak }]}>Khó</Text>
            <Text style={styles.rateSubText}>Ôn sớm</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: '#dcfce7', borderColor: '#86efac' }]}
            onPress={() => handleRate(4)}
          >
            <Text style={[styles.rateButtonText, { color: theme.colors.success }]}>Tốt</Text>
            <Text style={styles.rateSubText}>Đã nhớ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.rateButton, { backgroundColor: theme.colors.primarySoft, borderColor: '#99f6e4' }]}
            onPress={() => handleRate(5)}
          >
            <Text style={[styles.rateButtonText, { color: theme.colors.primary }]}>Dễ</Text>
            <Text style={styles.rateSubText}>Thuộc kỹ</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    gap: 12,
  },
  progressBarWrapper: {
    flex: 1,
    height: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  progressCounter: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  cardArea: {
    flex: 1,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    justifyContent: 'center',
  },
  cardTouchable: {
    width: '100%',
    height: 380,
  },
  cardFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    justifyContent: 'space-between',
    backfaceVisibility: 'hidden',
    shadowColor: '#1f5d58',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  cardFront: {
    zIndex: 1,
  },
  cardBack: {
    zIndex: 2,
    justifyContent: 'flex-start',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cefrTag: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.xs,
  },
  cefrTagText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  audioSpeaker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordMainContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  flashcardWord: {
    fontSize: 32,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  flashcardIpa: {
    fontSize: 16,
    color: theme.colors.textTertiary,
    marginTop: 8,
  },
  tapToFlipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tapToFlipText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  backWord: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  backVietnamese: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.primary,
    textAlign: 'center',
    marginBottom: 16,
  },
  defContainer: {
    backgroundColor: theme.colors.surfaceSubtle,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    marginBottom: 10,
  },
  defLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textTertiary,
    marginBottom: 2,
  },
  defText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  exampleContainer: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
    paddingLeft: 10,
    marginVertical: 6,
  },
  exampleEn: {
    fontSize: 13,
    fontStyle: 'italic',
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  exampleVi: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  actionSection: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
  },
  actionPrompt: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
  },
  rateButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  rateButtonText: {
    fontSize: 13,
    fontWeight: '700',
  },
  rateSubText: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  loadingText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 16,
  },
  resultContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
  },
  celebrationBadge: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: theme.colors.streakSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  resultSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
    marginBottom: 24,
  },
  resultStatsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 28,
  },
  resultStatBox: {
    backgroundColor: theme.colors.surface,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  resultStatNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  resultStatLabel: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  syncText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginBottom: 12,
  },
  finishButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    width: '100%',
  },
  finishButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
})
