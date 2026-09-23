// Màn hình Nhật ký tiếng Anh hàng ngày kết hợp Gia sư AI chấm điểm và sửa lỗi
import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Sparkles,
  BookCheck,
  Send,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  History,
  RotateCcw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { useDailyJournalPromptQuery } from '@/features/practice/hooks/use.practice.query'

interface JournalEvaluation {
  overall_score?: number
  word_count?: number
  corrected_text?: string
  improved_version?: string
  grammar_feedback?: string[]
  vocabulary_suggestions?: string[]
  teacher_advice?: string
}

const MOODS = [
  { id: 'happy', label: '😊 Vui vẻ' },
  { id: 'relaxed', label: '😌 Thư thái' },
  { id: 'thoughtful', label: '🤔 Suy ngẫm' },
  { id: 'energetic', label: '⚡ Năng lượng' },
]

export default function DailyJournalScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { data: promptData, isLoading: promptLoading } = useDailyJournalPromptQuery()

  const [entryText, setEntryText] = useState('')
  const [selectedMood, setSelectedMood] = useState('happy')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [evaluation, setEvaluation] = useState<JournalEvaluation | null>(null)
  const [activeTab, setActiveTab] = useState<'WRITE' | 'HISTORY'>('WRITE')
  const [historyList, setHistoryList] = useState<Array<Record<string, unknown>>>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const wordCount = useMemo(() => {
    return entryText.trim().split(/\s+/).filter(Boolean).length
  }, [entryText])

  const promptTitle = promptData?.topic_vi || 'Kỷ niệm đáng nhớ trong tuần'
  const promptEn = promptData?.topic_en || 'Write about a memorable experience you had this week and what lessons you learned from it.'

  const handleSubmit = async () => {
    if (wordCount < 10) {
      Alert.alert('Chưa đủ độ dài', 'Vui lòng viết tối thiểu 10 từ tiếng Anh để AI có thể đánh giá chuẩn xác.')
      return
    }

    if (!isAuthenticated) {
      Alert.alert('Đăng nhập', 'Vui lòng đăng nhập để nộp bài và nhận phản hồi chi tiết từ Gia sư AI.')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await practiceService.submitDailyJournal({
        entry_text: entryText,
        prompt_id: promptData?.id,
        mood: selectedMood,
      })

      if (res) {
        setEvaluation(res as unknown as JournalEvaluation)
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể kết nối đến hệ thống đánh giá AI. Vui lòng thử lại sau.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const loadHistory = async () => {
    if (!isAuthenticated) return
    try {
      setLoadingHistory(true)
      const res = await practiceService.getDailyJournalHistory({ limit: 15 })
      setHistoryList(res || [])
    } catch {
      Alert.alert('Lỗi', 'Không thể tải lịch sử nhật ký')
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'HISTORY') {
      loadHistory()
    }
  }, [activeTab])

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
          <Text style={styles.headerTitle}>Nhật ký tiếng Anh hàng ngày</Text>
          <Text style={styles.headerSubtitle}>Luyện viết phản xạ cùng Gia sư AI</Text>
        </View>
        <TouchableOpacity
          onPress={() => setActiveTab(activeTab === 'WRITE' ? 'HISTORY' : 'WRITE')}
          style={styles.headerActionBtn}
          activeOpacity={0.7}
        >
          <History
            size={20}
            color={activeTab === 'HISTORY' ? theme.colors.primary : theme.colors.textTertiary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {activeTab === 'HISTORY' ? (
          <View style={styles.historyContainer}>
            <Text style={styles.sectionHeaderTitle}>Các bài nhật ký đã viết</Text>
            {loadingHistory ? (
              <ActivityIndicator size="large" color={theme.colors.primary} style={{ marginTop: 30 }} />
            ) : historyList.length === 0 ? (
              <View style={styles.emptyHistory}>
                <Text style={styles.emptyHistoryTitle}>Chưa có bài nhật ký nào</Text>
                <Text style={styles.emptyHistoryDesc}>
                  Hãy viết trang nhật ký đầu tiên để theo dõi sự tiến bộ hàng ngày.
                </Text>
                <TouchableOpacity
                  style={styles.writeNowBtn}
                  onPress={() => setActiveTab('WRITE')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.writeNowBtnText}>Viết nhật ký ngay</Text>
                </TouchableOpacity>
              </View>
            ) : (
              historyList.map((item, idx) => (
                <View key={idx} style={styles.historyCard}>
                  <View style={styles.historyCardTop}>
                    <Text style={styles.historyDate}>
                      {item.created_at
                        ? new Date(String(item.created_at)).toLocaleDateString('vi-VN')
                        : 'Mới đây'}
                    </Text>
                    {item.overall_score ? (
                      <View style={styles.historyScoreBadge}>
                        <Text style={styles.historyScoreText}>
                          {String(item.overall_score)}/10
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.historyText} numberOfLines={3}>
                    {String(item.entry_text || item.content || '')}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : (
          <>
            <View style={styles.promptCard}>
              <View style={styles.promptBadgeRow}>
                <BookCheck size={16} color={theme.colors.primary} />
                <Text style={styles.promptBadgeText}>Chủ đề hôm nay</Text>
              </View>
              <Text style={styles.promptTitle}>{promptTitle}</Text>
              <Text style={styles.promptEn}>"{promptEn}"</Text>

              <View style={styles.hintsWrap}>
                <Text style={styles.hintTag}>💡 Viết từ 30-100 từ</Text>
                <Text style={styles.hintTag}>💡 Sử dụng thì quá khứ/hiện tại</Text>
              </View>
            </View>

            <View style={styles.moodSection}>
              <Text style={styles.moodLabel}>Tâm trạng hôm nay của bạn:</Text>
              <View style={styles.moodRow}>
                {MOODS.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.moodChip,
                      selectedMood === m.id && styles.moodChipActive,
                    ]}
                    onPress={() => setSelectedMood(m.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.moodChipText,
                        selectedMood === m.id && styles.moodChipTextActive,
                      ]}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.editorCard}>
              <View style={styles.editorHeader}>
                <Text style={styles.editorLabel}>Trang viết của bạn</Text>
                <Text
                  style={[
                    styles.wordCounter,
                    wordCount >= 10 ? { color: theme.colors.success } : null,
                  ]}
                >
                  {wordCount} từ (tối thiểu 10 từ)
                </Text>
              </View>

              <TextInput
                style={styles.textInput}
                multiline
                placeholder="Hôm nay bạn trải qua những điều gì? Hãy viết bằng tiếng Anh tại đây..."
                placeholderTextColor={theme.colors.textTertiary}
                value={entryText}
                onChangeText={setEntryText}
                textAlignVertical="top"
              />

              <TouchableOpacity
                style={[
                  styles.submitBtn,
                  (wordCount < 10 || isSubmitting) && styles.submitBtnDisabled,
                ]}
                onPress={handleSubmit}
                disabled={wordCount < 10 || isSubmitting}
                activeOpacity={0.8}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Sparkles size={16} color="#FFF" style={{ marginRight: 6 }} />
                    <Text style={styles.submitBtnText}>Gia sư AI Chấm bài</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {evaluation ? (
              <View style={styles.evaluationCard}>
                <View style={styles.evalHeader}>
                  <View style={styles.evalScoreBadge}>
                    <Text style={styles.evalScoreNum}>
                      {evaluation.overall_score || 8.5}
                    </Text>
                    <Text style={styles.evalScoreMax}>/10</Text>
                  </View>
                  <View style={styles.evalHeaderInfo}>
                    <Text style={styles.evalTitle}>Đánh giá từ Gia sư AI</Text>
                    <Text style={styles.evalSub}>
                      Đã phân tích {evaluation.word_count || wordCount} từ
                    </Text>
                  </View>
                </View>

                {evaluation.corrected_text || evaluation.improved_version ? (
                  <View style={styles.correctedBox}>
                    <View style={styles.boxHeaderRow}>
                      <CheckCircle2 size={16} color={theme.colors.success} />
                      <Text style={styles.boxTitle}>Bản viết trau chuốt chuẩn xác</Text>
                    </View>
                    <Text style={styles.correctedText}>
                      {evaluation.corrected_text || evaluation.improved_version}
                    </Text>
                  </View>
                ) : null}

                {evaluation.grammar_feedback && evaluation.grammar_feedback.length > 0 ? (
                  <View style={styles.feedbackSection}>
                    <View style={styles.boxHeaderRow}>
                      <AlertTriangle size={16} color={theme.colors.warning} />
                      <Text style={styles.boxTitle}>Nhận xét Ngữ pháp</Text>
                    </View>
                    {evaluation.grammar_feedback.map((item, idx) => (
                      <Text key={idx} style={styles.bulletItem}>
                        • {item}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {evaluation.teacher_advice ? (
                  <View style={styles.adviceBox}>
                    <View style={styles.boxHeaderRow}>
                      <Lightbulb size={16} color={theme.colors.primary} />
                      <Text style={styles.boxTitle}>Lời khuyên tiến bộ</Text>
                    </View>
                    <Text style={styles.adviceText}>{evaluation.teacher_advice}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={styles.writeAnotherBtn}
                  onPress={() => {
                    setEvaluation(null)
                    setEntryText('')
                  }}
                  activeOpacity={0.8}
                >
                  <RotateCcw size={16} color={theme.colors.primary} style={{ marginRight: 6 }} />
                  <Text style={styles.writeAnotherText}>Viết bài nhật ký mới</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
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
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  headerActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  promptCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 8,
  },
  promptBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  promptBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    textTransform: 'uppercase',
  },
  promptTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  promptEn: {
    fontSize: 14,
    fontStyle: 'italic',
    color: theme.colors.textSecondary,
    lineHeight: 20,
  },
  hintsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  hintTag: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  moodSection: {
    gap: 8,
  },
  moodLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  moodChip: {
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  moodChipActive: {
    backgroundColor: theme.colors.primaryLight,
    borderColor: theme.colors.primary,
  },
  moodChipText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  moodChipTextActive: {
    color: theme.colors.primary,
    fontWeight: '700',
  },
  editorCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  editorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editorLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  wordCounter: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    fontWeight: '600',
  },
  textInput: {
    height: 140,
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    padding: 12,
    fontSize: 14,
    color: theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
    lineHeight: 20,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
  evaluationCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 14,
  },
  evalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  evalScoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  evalScoreNum: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  evalScoreMax: {
    fontSize: 12,
    color: theme.colors.primary,
    marginLeft: 2,
  },
  evalHeaderInfo: {
    flex: 1,
  },
  evalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  evalSub: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  correctedBox: {
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#a7f3d0',
    gap: 6,
  },
  boxHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  correctedText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 19,
  },
  feedbackSection: {
    backgroundColor: '#fffbeb',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 6,
  },
  bulletItem: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginLeft: 6,
  },
  adviceBox: {
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  adviceText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  writeAnotherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: theme.colors.primaryLight,
  },
  writeAnotherText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  historyContainer: {
    gap: 12,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptyHistory: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyHistoryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  emptyHistoryDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  writeNowBtn: {
    marginTop: 16,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  writeNowBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  historyCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 8,
  },
  historyCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyDate: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  historyScoreBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  historyScoreText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  historyText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
})
