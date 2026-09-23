// Màn hình quản lý Sổ tay câu sai Mistake Vault và ôn tập ngắt quãng SRS
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  BookOpen,
  Sparkles,
  AlertCircle,
  HelpCircle,
  RefreshCw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  useMyMistakesQuery,
  useReviewMistakeMutation,
  useDeleteMistakeMutation,
} from '@/features/practice/hooks/use.mistake.query'
import {
  MistakeStatus,
  type UserMistakeItem,
} from '@/features/practice/types/mistake'

export default function MistakesScreen() {
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'DUE' | 'NEED_PRACTICE' | 'MASTERED'>('ALL')
  const { data: mistakesData, isLoading, isError, refetch } = useMyMistakesQuery()
  const reviewMutation = useReviewMistakeMutation()
  const deleteMutation = useDeleteMistakeMutation()

  const summary = mistakesData?.summary || {
    total_all: 0,
    total_due_today: 0,
    total_need_practice: 0,
    total_practicing: 0,
    total_mastered: 0,
  }

  const allItems = mistakesData?.items || []
  const filteredItems = allItems.filter((item) => {
    if (selectedFilter === 'DUE') {
      const now = new Date()
      return item.next_due_at ? new Date(item.next_due_at) <= now : false
    }
    if (selectedFilter === 'NEED_PRACTICE') {
      return item.status === MistakeStatus.NEED_PRACTICE
    }
    if (selectedFilter === 'MASTERED') {
      return item.status === MistakeStatus.MASTERED
    }
    return true
  })

  const handleDeleteMistake = (id: string) => {
    Alert.alert('Xóa câu sai', 'Bạn có chắc muốn xóa câu hỏi này khỏi sổ tay?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(id),
      },
    ])
  }

  const handleReviewAnswer = (item: UserMistakeItem, option: string) => {
    const isCorrect = option === item.correct_answer
    reviewMutation.mutate({
      mistakeId: item._id,
      payload: {
        is_correct: isCorrect,
        user_answer: option,
      },
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.warning} />
        <Text style={styles.loadingText}>Đang tải sổ tay câu sai...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải sổ tay câu sai</Text>
        <Text style={styles.errorSubtitle}>Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity style={styles.retryButton} onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" style={{ marginRight: 6 }} />
          <Text style={styles.retryButtonText}>Thử lại</Text>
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
          <Text style={styles.headerTitle}>Sổ tay câu sai (Mistake Vault)</Text>
          <Text style={styles.headerSubtitle}>{summary.total_all} câu cần ghi nhớ</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statNumber}>{summary.total_all}</Text>
                <Text style={styles.statLabel}>Tổng số</Text>
              </View>
              <View style={[styles.statCard, { borderColor: theme.colors.warning }]}>
                <Text style={[styles.statNumber, { color: theme.colors.warning }]}>
                  {summary.total_due_today}
                </Text>
                <Text style={styles.statLabel}>Cần ôn hôm nay</Text>
              </View>
              <View style={[styles.statCard, { borderColor: theme.colors.success }]}>
                <Text style={[styles.statNumber, { color: theme.colors.success }]}>
                  {summary.total_mastered}
                </Text>
                <Text style={styles.statLabel}>Đã nắm vững</Text>
              </View>
            </View>

            <View style={styles.filtersRow}>
              <TouchableOpacity
                style={[styles.filterPill, selectedFilter === 'ALL' && styles.filterPillActive]}
                onPress={() => setSelectedFilter('ALL')}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, selectedFilter === 'ALL' && styles.filterPillTextActive]}>
                  Tất cả
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterPill, selectedFilter === 'DUE' && styles.filterPillActive]}
                onPress={() => setSelectedFilter('DUE')}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, selectedFilter === 'DUE' && styles.filterPillTextActive]}>
                  Ôn hôm nay ({summary.total_due_today})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterPill, selectedFilter === 'NEED_PRACTICE' && styles.filterPillActive]}
                onPress={() => setSelectedFilter('NEED_PRACTICE')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selectedFilter === 'NEED_PRACTICE' && styles.filterPillTextActive,
                  ]}
                >
                  Cần rèn luyện
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterPill, selectedFilter === 'MASTERED' && styles.filterPillActive]}
                onPress={() => setSelectedFilter('MASTERED')}
                activeOpacity={0.8}
              >
                <Text
                  style={[styles.filterPillText, selectedFilter === 'MASTERED' && styles.filterPillTextActive]}
                >
                  Đã thuộc
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.mistakeCard}>
            <View style={styles.cardHeader}>
              <View style={styles.tagBadge}>
                <BookOpen size={12} color={theme.colors.primary} />
                <Text style={styles.tagText}>{item.topic_name_vi || item.topic_tags?.[0] || 'TOEIC'}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteMistake(item._id)}
                style={styles.deleteButton}
                activeOpacity={0.7}
              >
                <Trash2 size={16} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <Text style={styles.questionText}>{item.question_text}</Text>

            <View style={styles.answersSection}>
              <View style={styles.answerComparisonRow}>
                <XCircle size={16} color={theme.colors.error} />
                <Text style={styles.userAnswerText}>Bạn đã chọn: {item.user_answer}</Text>
              </View>
              <View style={styles.answerComparisonRow}>
                <CheckCircle2 size={16} color={theme.colors.success} />
                <Text style={styles.correctAnswerText}>Đáp án đúng: {item.correct_answer}</Text>
              </View>
            </View>

            {item.explanation ? (
              <View style={styles.explanationBox}>
                <Sparkles size={14} color={theme.colors.primary} />
                <Text style={styles.explanationText}>{item.explanation}</Text>
              </View>
            ) : null}

            {item.options && item.options.length > 0 && (
              <View style={styles.reviewOptionsContainer}>
                <Text style={styles.reviewPrompt}>Ôn tập lại nhanh:</Text>
                <View style={styles.optionsGrid}>
                  {item.options.map((opt) => (
                    <TouchableOpacity
                      key={opt}
                      style={styles.optionButton}
                      onPress={() => handleReviewAnswer(item, opt)}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.optionText}>{opt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.cardFooter}>
              <Clock size={12} color={theme.colors.textTertiary} />
              <Text style={styles.footerDate}>
                Lần ôn tiếp: {new Date(item.next_due_at).toLocaleDateString('vi-VN')} • Đúng liên tiếp:{' '}
                {item.consecutive_correct}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <HelpCircle size={44} color={theme.colors.textTertiary} />
            <Text style={styles.emptyTitle}>Không có câu sai nào</Text>
            <Text style={styles.emptySubtitle}>
              Tuyệt vời! Bạn không có câu sai nào trong danh mục này. Hãy tiếp tục làm bài thi và luyện tập!
            </Text>
          </View>
        }
      />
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
    backgroundColor: theme.colors.warning,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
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
  listContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  filtersRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.md,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterPillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  filterPillTextActive: {
    color: '#ffffff',
  },
  mistakeCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tagBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  deleteButton: {
    padding: 4,
  },
  questionText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    lineHeight: 22,
    marginBottom: 10,
  },
  answersSection: {
    backgroundColor: theme.colors.background,
    padding: 10,
    borderRadius: theme.radius.md,
    gap: 6,
    marginBottom: 10,
  },
  answerComparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  userAnswerText: {
    fontSize: 13,
    color: theme.colors.error,
    fontWeight: '600',
  },
  correctAnswerText: {
    fontSize: 13,
    color: theme.colors.success,
    fontWeight: '600',
  },
  explanationBox: {
    flexDirection: 'row',
    gap: 6,
    backgroundColor: theme.colors.primarySoft,
    padding: 10,
    borderRadius: theme.radius.md,
    marginBottom: 10,
  },
  explanationText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.primary,
    lineHeight: 18,
  },
  reviewOptionsContainer: {
    marginBottom: 10,
  },
  reviewPrompt: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  footerDate: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
  emptyContainer: {
    padding: theme.spacing.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
})
