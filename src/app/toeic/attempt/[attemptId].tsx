// Màn hình Xem lại chi tiết bài làm TOEIC, đáp án chọn, đáp án đúng và lời giải thích
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Volume2,
  Lightbulb,
  Headphones,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'

interface QuestionAnswerItem {
  question_number: number
  selected_option?: string
  correct_option: string
  is_correct: boolean
  is_skipped: boolean
  question_text?: string
  options?: Array<{ key: string; text: string }>
  explanation?: string
  audio_url?: string
}

function QuestionReviewCard({
  item,
  onPlayAudio,
}: {
  item: QuestionAnswerItem
  onPlayAudio: (url?: string) => void
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.questionNumBadge}>
          <Text style={styles.questionNumText}>Câu {item.question_number}</Text>
        </View>

        <View style={styles.statusBadge}>
          {item.is_correct ? (
            <View style={[styles.badgePill, { backgroundColor: theme.colors.successLight }]}>
              <CheckCircle2 size={14} color={theme.colors.success} />
              <Text style={[styles.badgePillText, { color: theme.colors.success }]}>Chính xác</Text>
            </View>
          ) : item.is_skipped ? (
            <View style={[styles.badgePill, { backgroundColor: '#f3f4f6' }]}>
              <HelpCircle size={14} color={theme.colors.textTertiary} />
              <Text style={[styles.badgePillText, { color: theme.colors.textTertiary }]}>Chưa làm</Text>
            </View>
          ) : (
            <View style={[styles.badgePill, { backgroundColor: theme.colors.errorLight }]}>
              <XCircle size={14} color={theme.colors.error} />
              <Text style={[styles.badgePillText, { color: theme.colors.error }]}>Chưa đúng</Text>
            </View>
          )}
        </View>
      </View>

      {item.audio_url ? (
        <TouchableOpacity
          style={styles.audioBtn}
          onPress={() => onPlayAudio(item.audio_url)}
          activeOpacity={0.7}
        >
          <Volume2 size={16} color={theme.colors.primary} />
          <Text style={styles.audioBtnText}>Nghe âm thanh câu hỏi</Text>
        </TouchableOpacity>
      ) : null}

      {item.question_text ? (
        <Text style={styles.questionPrompt}>{item.question_text}</Text>
      ) : null}

      <View style={styles.optionsWrap}>
        {(item.options || [
          { key: 'A', text: 'Đáp án A' },
          { key: 'B', text: 'Đáp án B' },
          { key: 'C', text: 'Đáp án C' },
          { key: 'D', text: 'Đáp án D' },
        ]).map((opt) => {
          const isSelected = item.selected_option === opt.key
          const isCorrect = item.correct_option === opt.key
          const isWrongSelection = isSelected && !isCorrect

          return (
            <View
              key={opt.key}
              style={[
                styles.optionItem,
                isCorrect ? styles.optionCorrect : null,
                isWrongSelection ? styles.optionWrong : null,
              ]}
            >
              <Text
                style={[
                  styles.optionKey,
                  isCorrect ? styles.optionKeyCorrect : null,
                  isWrongSelection ? styles.optionKeyWrong : null,
                ]}
              >
                {opt.key}
              </Text>
              <Text
                style={[
                  styles.optionText,
                  isCorrect ? styles.optionTextCorrect : null,
                  isWrongSelection ? styles.optionTextWrong : null,
                ]}
              >
                {opt.text}
              </Text>
            </View>
          )
        })}
      </View>

      {item.explanation ? (
        <View style={styles.explanationBox}>
          <View style={styles.explanationHeader}>
            <Lightbulb size={16} color={theme.colors.primary} />
            <Text style={styles.explanationTitle}>Giải thích chi tiết</Text>
          </View>
          <Text style={styles.explanationText}>{item.explanation}</Text>
        </View>
      ) : null}
    </View>
  )
}

export default function ExamAttemptDetailScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>()
  const { data: result, isLoading } = useExamAttemptResultQuery(attemptId || '')
  const [filter, setFilter] = useState<'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED'>('ALL')
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const player = useAudioPlayer(audioUrl)

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    setAudioUrl(url)
    player.replace(url)
    player.play()
  }

  const rawAnswers = (result as Record<string, unknown>)?.answers || []
  const answersList: QuestionAnswerItem[] = Array.isArray(rawAnswers)
    ? rawAnswers.map((a: Record<string, unknown>, idx: number) => {
        const qObj = (a.question_id as Record<string, unknown>) || {}
        const rawOpts = (qObj.options as Array<Record<string, unknown>>) || []
        const options = rawOpts.map((o) => ({
          key: String(o.key || ''),
          text: String(o.text_en || o.text || ''),
        }))

        return {
          question_number: (a.question_number as number) || idx + 1,
          selected_option: (a.selected_option as string) || undefined,
          correct_option: String(a.correct_option || qObj.correct_option || ''),
          is_correct: Boolean(a.is_correct),
          is_skipped: !a.selected_option,
          question_text: String(qObj.question_text_en || qObj.question_text || ''),
          options: options.length > 0 ? options : undefined,
          explanation: String(qObj.explanation_vi || qObj.explanation_en || a.explanation || ''),
          audio_url: (qObj.audio_url || qObj.media_url) as string | undefined,
        }
      })
    : []

  const totalQuestions = answersList.length
  const correctCount = answersList.filter((a) => a.is_correct).length
  const incorrectCount = answersList.filter((a) => !a.is_correct && !a.is_skipped).length
  const skippedCount = answersList.filter((a) => a.is_skipped).length

  const rawAttempt = (result as Record<string, unknown>)?.attempt as Record<string, unknown> | undefined
  const totalScore = (rawAttempt?.total_scaled_score as number) ?? ((result as Record<string, unknown>)?.total_scaled_score as number) ?? 0
  const listeningScore = (rawAttempt?.listening_scaled_score as number) ?? ((result as Record<string, unknown>)?.listening_scaled_score as number) ?? 0
  const readingScore = (rawAttempt?.reading_scaled_score as number) ?? ((result as Record<string, unknown>)?.reading_scaled_score as number) ?? 0

  const filteredAnswers = answersList.filter((item) => {
    if (filter === 'ALL') return true
    if (filter === 'CORRECT') return item.is_correct
    if (filter === 'INCORRECT') return !item.is_correct && !item.is_skipped
    if (filter === 'SKIPPED') return item.is_skipped
    return true
  })

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Chi tiết bài làm TOEIC</Text>
          <Text style={styles.headerSubtitle}>
            {totalQuestions} câu hỏi • Điểm {totalScore}/990
          </Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải kết quả và đáp án...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAnswers}
          keyExtractor={(item) => String(item.question_number)}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <>
              <View style={styles.scoreCard}>
                <View style={styles.scoreRow}>
                  <View style={styles.mainScoreWrap}>
                    <Text style={styles.mainScoreNumber}>{totalScore}</Text>
                    <Text style={styles.mainScoreScale}>/990</Text>
                  </View>
                  <View style={styles.subScoresContainer}>
                    <View style={styles.subScorePill}>
                      <Headphones size={14} color="#4f46e5" />
                      <Text style={styles.subScoreLabel}>LC:</Text>
                      <Text style={styles.subScoreValue}>{listeningScore}/495</Text>
                    </View>
                    <View style={styles.subScorePill}>
                      <BookOpen size={14} color="#d97706" />
                      <Text style={styles.subScoreLabel}>RC:</Text>
                      <Text style={styles.subScoreValue}>{readingScore}/495</Text>
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                <View style={styles.statsSummaryRow}>
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryNum, { color: theme.colors.success }]}>
                      {correctCount}
                    </Text>
                    <Text style={styles.summaryLabel}>Đúng</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryNum, { color: theme.colors.error }]}>
                      {incorrectCount}
                    </Text>
                    <Text style={styles.summaryLabel}>Sai</Text>
                  </View>
                  <View style={styles.summaryItem}>
                    <Text style={[styles.summaryNum, { color: theme.colors.textTertiary }]}>
                      {skippedCount}
                    </Text>
                    <Text style={styles.summaryLabel}>Bỏ qua</Text>
                  </View>
                </View>
              </View>

              <View style={styles.filterTabs}>
                {[
                  { key: 'ALL', label: `Tất cả (${totalQuestions})` },
                  { key: 'CORRECT', label: `Đúng (${correctCount})` },
                  { key: 'INCORRECT', label: `Sai (${incorrectCount})` },
                  { key: 'SKIPPED', label: `Bỏ qua (${skippedCount})` },
                ].map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    style={[
                      styles.filterTabItem,
                      filter === t.key && styles.filterTabItemActive,
                    ]}
                    onPress={() => setFilter(t.key as typeof filter)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.filterTabItemText,
                        filter === t.key && styles.filterTabItemTextActive,
                      ]}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          }
          renderItem={({ item }) => (
            <QuestionReviewCard item={item} onPlayAudio={handlePlayAudio} />
          )}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  scoreCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mainScoreWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  mainScoreNumber: {
    fontSize: 36,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  mainScoreScale: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textTertiary,
    marginLeft: 4,
  },
  subScoresContainer: {
    gap: 6,
  },
  subScorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  subScoreLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  subScoreValue: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.borderLight,
    marginVertical: 12,
  },
  statsSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNum: {
    fontSize: 18,
    fontWeight: '800',
  },
  summaryLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  filterTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  filterTabItem: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterTabItemActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterTabItemText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  filterTabItemTextActive: {
    color: '#FFF',
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  questionNumBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  questionNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  statusBadge: {},
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  badgePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  audioBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  questionPrompt: {
    fontSize: 14,
    color: theme.colors.textPrimary,
    lineHeight: 20,
    marginBottom: 10,
  },
  optionsWrap: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  optionCorrect: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
  },
  optionWrong: {
    backgroundColor: '#fef2f2',
    borderColor: '#ef4444',
  },
  optionKey: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.borderLight,
    textAlign: 'center',
    lineHeight: 24,
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textSecondary,
    marginRight: 10,
  },
  optionKeyCorrect: {
    backgroundColor: '#10b981',
    color: '#ffffff',
  },
  optionKeyWrong: {
    backgroundColor: '#ef4444',
    color: '#ffffff',
  },
  optionText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  optionTextCorrect: {
    color: '#059669',
    fontWeight: '600',
  },
  optionTextWrong: {
    color: '#dc2626',
    fontWeight: '600',
  },
  explanationBox: {
    marginTop: 12,
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  explanationTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  explanationText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
})
