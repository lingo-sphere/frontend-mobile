// Màn hình luyện viết câu và đoạn văn kèm chấm điểm và sửa lỗi ngữ pháp AI
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  PenTool,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWritingExercisesQuery } from '@/features/practice/hooks/use.practice.query'
import {
  practiceService,
  type BackendWritingExercise,
  type WritingEvaluationResponse,
} from '@/features/practice/services/practice.service'

export default function WritingPracticeScreen() {
  const { data: exercises, isLoading, isError, refetch } = useWritingExercisesQuery()
  const [selectedExercise, setSelectedExercise] = useState<BackendWritingExercise | null>(null)
  const [essayText, setEssayText] = useState('')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evaluation, setEvaluation] = useState<WritingEvaluationResponse | null>(null)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)

  const words = essayText.trim().split(/\s+/).filter(Boolean)
  const wordCount = essayText.trim() ? words.length : 0
  const minWords = activeExercise?.min_words ?? 20
  const isWordCountSufficient = wordCount >= minWords

  const handleEvaluate = async () => {
    if (!activeExercise || !essayText.trim()) return
    setIsEvaluating(true)
    try {
      const topic = activeExercise.prompt_en || activeExercise.title
      const res = await practiceService.evaluateWritingEssay(essayText, topic)
      setEvaluation(res)
    } catch {
    } finally {
      setIsEvaluating(false)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.streak} />
        <Text style={styles.loadingText}>Đang tải đề bài viết...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải bài tập viết</Text>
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
        <Text style={styles.emptyTitle}>Chưa có bài tập viết</Text>
        <Text style={styles.emptySubtitle}>Các chủ đề bài viết đang được bổ sung, vui lòng quay lại sau.</Text>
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
            {activeExercise?.title || 'Luyện viết Writing'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {activeExercise?.exercise_type || 'ESSAY'} • {activeExercise?.difficulty_level || 'MEDIUM'}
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
                    setEssayText('')
                    setEvaluation(null)
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.exercisePillText, isSelected && styles.exercisePillTextActive]}>
                    Đề {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View style={styles.promptCard}>
          <View style={styles.tagRow}>
            <View style={styles.writingTag}>
              <PenTool size={13} color={theme.colors.streak} />
              <Text style={styles.writingTagText}>Đề bài</Text>
            </View>
            <Text style={styles.wordTarget}>
              Mục tiêu: Tối thiểu {minWords} từ
            </Text>
          </View>

          <Text style={styles.promptEn}>
            {activeExercise?.prompt_en || activeExercise?.title}
          </Text>

          {activeExercise?.prompt_vi ? (
            <Text style={styles.promptVi}>{activeExercise.prompt_vi}</Text>
          ) : null}
        </View>

        <View style={styles.inputSection}>
          <View style={styles.inputHeaderRow}>
            <Text style={styles.inputLabel}>Nội dung bài viết của bạn:</Text>
            <Text
              style={[
                styles.wordCountLabel,
                isWordCountSufficient ? styles.wordCountValid : styles.wordCountInvalid,
              ]}
            >
              {wordCount} từ
            </Text>
          </View>

          <TextInput
            style={styles.textArea}
            multiline
            placeholder="Bắt đầu viết luận điểm hoặc đoạn văn của bạn bằng tiếng Anh..."
            placeholderTextColor={theme.colors.textTertiary}
            value={essayText}
            onChangeText={(text) => {
              setEssayText(text)
              if (evaluation) setEvaluation(null)
            }}
          />
        </View>

        <TouchableOpacity
          style={[
            styles.submitButton,
            (!essayText.trim() || isEvaluating) && styles.submitButtonDisabled,
          ]}
          onPress={handleEvaluate}
          disabled={!essayText.trim() || isEvaluating}
          activeOpacity={0.85}
        >
          {isEvaluating ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Sparkles size={18} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.submitButtonText}>Chấm điểm & Sửa lỗi cùng Gemini AI</Text>
            </>
          )}
        </TouchableOpacity>

        {evaluation && (
          <View style={styles.resultCard}>
            <View style={styles.scoresHeader}>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreNum}>{evaluation.overall_score}</Text>
                <Text style={styles.scoreLabel}>Tổng điểm</Text>
              </View>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreNum}>{evaluation.grammar_score}</Text>
                <Text style={styles.scoreLabel}>Ngữ pháp</Text>
              </View>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreNum}>{evaluation.vocabulary_score}</Text>
                <Text style={styles.scoreLabel}>Từ vựng</Text>
              </View>
              <View style={styles.scoreBox}>
                <Text style={styles.scoreNum}>{evaluation.coherence_score}</Text>
                <Text style={styles.scoreLabel}>Mạch lạc</Text>
              </View>
            </View>

            {evaluation.feedback_vi ? (
              <View style={styles.feedbackSection}>
                <View style={styles.sectionTitleRow}>
                  <CheckCircle2 size={16} color={theme.colors.primary} />
                  <Text style={styles.sectionTitle}>Nhận xét chi tiết:</Text>
                </View>
                <Text style={styles.feedbackText}>{evaluation.feedback_vi}</Text>
              </View>
            ) : null}

            {evaluation.improved_essay ? (
              <View style={styles.improvedSection}>
                <View style={styles.sectionTitleRow}>
                  <BookOpen size={16} color={theme.colors.success} />
                  <Text style={[styles.sectionTitle, { color: theme.colors.success }]}>
                    Đoạn văn được AI nâng cấp tự nhiên:
                  </Text>
                </View>
                <Text style={styles.improvedText}>{evaluation.improved_essay}</Text>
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
    backgroundColor: theme.colors.streak,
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
    backgroundColor: theme.colors.streak,
    borderColor: theme.colors.streak,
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
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  writingTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.streakSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  writingTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.streak,
  },
  wordTarget: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  promptEn: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    lineHeight: 22,
    marginBottom: 6,
  },
  promptVi: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  inputSection: {
    marginBottom: theme.spacing.md,
  },
  inputHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  wordCountLabel: {
    fontSize: 13,
    fontWeight: '700',
  },
  wordCountValid: {
    color: theme.colors.success,
  },
  wordCountInvalid: {
    color: theme.colors.textSecondary,
  },
  textArea: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    fontSize: 15,
    color: theme.colors.textPrimary,
    minHeight: 180,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.streak,
    paddingVertical: 14,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.lg,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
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
  },
  scoresHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  scoreBox: {
    alignItems: 'center',
  },
  scoreNum: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.colors.streak,
  },
  scoreLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  feedbackSection: {
    backgroundColor: theme.colors.primarySoft,
    padding: 12,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  feedbackText: {
    fontSize: 13,
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  improvedSection: {
    backgroundColor: theme.colors.successSoft,
    padding: 12,
    borderRadius: theme.radius.md,
  },
  improvedText: {
    fontSize: 14,
    color: theme.colors.textPrimary,
    lineHeight: 20,
    fontStyle: 'italic',
  },
})
