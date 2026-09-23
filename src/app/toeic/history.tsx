// Màn hình Lịch sử thi TOEIC hiển thị các bài làm trước đây, điểm số và xem lại chi tiết
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Award,
  Clock,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  FileQuestion,
  Headphones,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'

export default function ToeicHistoryScreen() {
  const { data: history = [], isLoading, isError, refetch } = useToeicExamHistoryQuery()
  const [filterType, setFilterType] = useState<string>('ALL')

  const totalAttempts = history.length
  const highestScore = history.reduce(
    (max, item) => Math.max(max, item.total_scaled_score || 0),
    0,
  )
  const highestListening = history.reduce(
    (max, item) => Math.max(max, item.listening_scaled_score || 0),
    0,
  )
  const highestReading = history.reduce(
    (max, item) => Math.max(max, item.reading_scaled_score || 0),
    0,
  )

  const filteredHistory = history.filter((item) => {
    if (filterType === 'ALL') return true
    if (filterType === 'FULL_TEST') return item.exam_type === 'FULL_TEST'
    if (filterType === 'PLACEMENT') return item.exam_type === 'PLACEMENT' || item.is_system_placement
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
          <Text style={styles.headerTitle}>Lịch sử thi TOEIC</Text>
          <Text style={styles.headerSubtitle}>{totalAttempts} lượt làm bài</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            colors={[theme.colors.primary]}
          />
        }
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <View style={styles.kpiContainer}>
              <View style={styles.kpiCard}>
                <View style={styles.kpiIconWrap}>
                  <Award size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.kpiValue}>{highestScore || 0}</Text>
                <Text style={styles.kpiLabel}>Điểm cao nhất</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#e0e7ff' }]}>
                  <Headphones size={20} color="#4f46e5" />
                </View>
                <Text style={styles.kpiValue}>{highestListening || 0}</Text>
                <Text style={styles.kpiLabel}>Listening max</Text>
              </View>

              <View style={styles.kpiCard}>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#fef3c7' }]}>
                  <BookOpen size={20} color="#d97706" />
                </View>
                <Text style={styles.kpiValue}>{highestReading || 0}</Text>
                <Text style={styles.kpiLabel}>Reading max</Text>
              </View>
            </View>

            <View style={styles.filterRow}>
              {[
                { key: 'ALL', label: 'Tất cả' },
                { key: 'FULL_TEST', label: 'Full Test' },
                { key: 'PLACEMENT', label: 'Đầu vào' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.filterTab,
                    filterType === tab.key && styles.filterTabActive,
                  ]}
                  onPress={() => setFilterType(tab.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterTabText,
                      filterType === tab.key && styles.filterTabTextActive,
                    ]}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.centerText}>Đang tải lịch sử thi...</Text>
            </View>
          ) : isError ? (
            <View style={styles.centerBox}>
              <Text style={styles.errorText}>Không thể tải lịch sử thi</Text>
              <TouchableOpacity
                style={styles.retryBtn}
                onPress={() => refetch()}
                activeOpacity={0.8}
              >
                <Text style={styles.retryBtnText}>Thử lại</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <FileQuestion size={48} color={theme.colors.textTertiary} />
              <Text style={styles.emptyTitle}>Chưa có bài thi nào</Text>
              <Text style={styles.emptyDesc}>
                Bạn chưa hoàn thành bài thi TOEIC nào. Hãy bắt đầu làm bài để theo dõi tiến độ điểm số.
              </Text>
              <TouchableOpacity
                style={styles.startBtn}
                onPress={() => router.push('/toeic')}
                activeOpacity={0.8}
              >
                <Text style={styles.startBtnText}>Làm đề thi ngay</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => {
          const dateStr = item.submitted_at || item.created_at
          const formattedDate = dateStr
            ? new Date(dateStr).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Mới đây'

          const durationMins = Math.round((item.total_time_seconds || 0) / 60)

          return (
            <TouchableOpacity
              style={styles.attemptCard}
              onPress={() => router.push(`/toeic/attempt/${item._id}`)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardHeaderInfo}>
                  <Text style={styles.examTitle}>{item.exam_title || item.exam_code}</Text>
                  <Text style={styles.examDate}>{formattedDate}</Text>
                </View>
                <View style={styles.totalScoreBadge}>
                  <Text style={styles.totalScoreText}>
                    {item.total_scaled_score || 0}
                  </Text>
                  <Text style={styles.totalScoreMax}>/990</Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.subScore}>
                  <Headphones size={13} color="#4f46e5" />
                  <Text style={styles.subScoreText}>
                    LC: {item.listening_scaled_score || 0}
                  </Text>
                </View>
                <View style={styles.subScore}>
                  <BookOpen size={13} color="#d97706" />
                  <Text style={styles.subScoreText}>
                    RC: {item.reading_scaled_score || 0}
                  </Text>
                </View>
                <View style={styles.subScore}>
                  <CheckCircle2 size={13} color={theme.colors.success} />
                  <Text style={styles.subScoreText}>
                    {item.correct_questions || 0}/{item.total_questions || 200}
                  </Text>
                </View>
                <View style={styles.subScore}>
                  <Clock size={13} color={theme.colors.textTertiary} />
                  <Text style={styles.subScoreText}>{durationMins}p</Text>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <Text style={styles.viewDetailText}>Xem chi tiết bài làm & giải thích</Text>
                <ChevronRight size={16} color={theme.colors.primary} />
              </View>
            </TouchableOpacity>
          )
        }}
      />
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
  listContent: {
    padding: 16,
    gap: 12,
  },
  kpiContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  kpiIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  kpiLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterTabActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  filterTabTextActive: {
    color: '#FFF',
  },
  attemptCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderInfo: {
    flex: 1,
    marginRight: 10,
  },
  examTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  examDate: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 4,
  },
  totalScoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  totalScoreText: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  totalScoreMax: {
    fontSize: 11,
    color: theme.colors.primary,
    marginLeft: 2,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  subScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  subScoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  viewDetailText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  centerBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  centerText: {
    marginTop: 10,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  errorText: {
    fontSize: 15,
    color: theme.colors.error,
    fontWeight: '600',
  },
  retryBtn: {
    marginTop: 12,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
  },
  retryBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 50,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  startBtn: {
    marginTop: 20,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  startBtnText: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '700',
  },
})
