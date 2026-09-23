// Màn hình danh sách đề thi TOEIC phân loại Full Test và luyện từng Part
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  Clock,
  HelpCircle,
  Award,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FileText,
  History,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'

export default function ToeicExamListScreen() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const { data: exams, isLoading, isError, refetch } = useToeicExamsQuery()

  const filteredExams = (exams || []).filter((exam) => {
    const matchesSearch =
      exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exam.code && exam.code.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesType =
      selectedType === 'ALL' ||
      (selectedType === 'FULL_TEST' && exam.exam_type === 'FULL_TEST') ||
      (selectedType === 'MINI_TEST' && exam.exam_type !== 'FULL_TEST')
    return matchesSearch && matchesType
  })

  const handleStartExam = (exam: BackendToeicExam) => {
    router.push({
      pathname: '/toeic/[examId]',
      params: { examId: exam._id },
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Đang tải danh sách đề thi TOEIC...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView style={styles.centerContainer}>
        <AlertCircle size={44} color={theme.colors.error} />
        <Text style={styles.errorTitle}>Không thể tải danh sách đề thi</Text>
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
          <Text style={styles.headerTitle}>Phòng thi TOEIC Online</Text>
          <Text style={styles.headerSubtitle}>Chuẩn cấu trúc ETS 200 câu • 120 phút</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/toeic/history')}
          style={styles.headerIconButton}
          activeOpacity={0.7}
        >
          <History size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredExams}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.searchBar}>
              <Search size={18} color={theme.colors.textTertiary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Tìm đề thi theo tên, mã đề (ETS 2024, Test 1...)"
                placeholderTextColor={theme.colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <View style={styles.filterPillsRow}>
              <TouchableOpacity
                style={[styles.filterPill, selectedType === 'ALL' && styles.filterPillActive]}
                onPress={() => setSelectedType('ALL')}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, selectedType === 'ALL' && styles.filterPillTextActive]}>
                  Tất cả ({exams?.length || 0})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterPill, selectedType === 'FULL_TEST' && styles.filterPillActive]}
                onPress={() => setSelectedType('FULL_TEST')}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, selectedType === 'FULL_TEST' && styles.filterPillTextActive]}>
                  Full Test (120 phút)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterPill, selectedType === 'MINI_TEST' && styles.filterPillActive]}
                onPress={() => setSelectedType('MINI_TEST')}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, selectedType === 'MINI_TEST' && styles.filterPillTextActive]}>
                  Mini Test & Rút gọn
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.examCard}
            onPress={() => handleStartExam(item)}
            activeOpacity={0.85}
          >
            <View style={styles.cardTopRow}>
              <View style={styles.examBadge}>
                <FileText size={12} color={theme.colors.primary} />
                <Text style={styles.examBadgeText}>{item.code || 'TOEIC ETS'}</Text>
              </View>
              <View style={styles.typeBadge}>
                <Text style={styles.typeBadgeText}>
                  {item.exam_type === 'FULL_TEST' ? '200 CÂU' : `${item.total_questions} CÂU`}
                </Text>
              </View>
            </View>

            <Text style={styles.examTitle}>{item.title}</Text>
            {item.description ? (
              <Text style={styles.examDescription} numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}

            <View style={styles.cardFooter}>
              <View style={styles.metaRow}>
                <Clock size={14} color={theme.colors.textSecondary} />
                <Text style={styles.metaText}>{item.duration_minutes} phút</Text>
                <Text style={styles.metaDivider}>•</Text>
                <Award size={14} color={theme.colors.streak} />
                <Text style={styles.metaText}>{item.attempts_count ?? 0} lượt thi</Text>
              </View>

              <View style={styles.startActionBtn}>
                <Text style={styles.startActionBtnText}>Vào thi</Text>
                <ChevronRight size={14} color="#ffffff" />
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <HelpCircle size={44} color={theme.colors.textTertiary} />
            <Text style={styles.emptyTitle}>Không tìm thấy đề thi phù hợp</Text>
            <Text style={styles.emptySubtitle}>
              Thử tìm kiếm với từ khóa khác hoặc chuyển sang danh mục khác.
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
    backgroundColor: theme.colors.primary,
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
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
    marginLeft: 8,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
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
  examCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  examBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  examBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  typeBadge: {
    backgroundColor: theme.colors.streakSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.streak,
  },
  examTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    lineHeight: 22,
    marginBottom: 4,
  },
  examDescription: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  metaDivider: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  startActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
  },
  startActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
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
