// Màn hình sổ từ vựng, bộ thẻ flashcard SRS và các chủ đề từ vựng tiếng Anh trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Layers, Flame, BookA, Sparkles, ChevronRight, Bookmark } from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { usePublicDecksQuery, useTopicsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { theme } from '@/styles/theme'

export default function VocabularyScreen() {
  const router = useRouter()
  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
  const { data: topics = [], isLoading: topicsLoading, refetch: refetchTopics } = useTopicsQuery()

  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([refetchDecks(), refetchTopics()])
    setRefreshing(false)
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Sổ Từ Vựng & Flashcards</Text>
          <Text style={styles.pageSubtitle}>
            Ghi nhớ từ vựng sâu với thuật toán lặp lại ngắt quãng Spaced Repetition (SRS)
          </Text>
        </View>

        <View style={styles.quickToolsRow}>
          <TouchableOpacity
            style={styles.quickToolCard}
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickToolIcon, { backgroundColor: theme.colors.primaryLight }]}>
              <Bookmark size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.quickToolText}>Sổ tay từ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickToolCard}
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickToolIcon, { backgroundColor: '#fef3c7' }]}>
              <BookA size={20} color="#d97706" />
            </View>
            <Text style={styles.quickToolText}>Tra từ điển</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickToolCard}
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickToolIcon, { backgroundColor: '#e0e7ff' }]}>
              <Sparkles size={20} color="#4f46e5" />
            </View>
            <Text style={styles.quickToolText}>Bảng IPA</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.srsBanner}>
          <View style={styles.srsBadge}>
            <Flame size={28} color={theme.colors.streak} />
          </View>
          <View style={styles.srsTextContainer}>
            <Text style={styles.srsTitle}>Ôn tập ngắt quãng hôm nay</Text>
            <Text style={styles.srsSubtitle}>Luyện tập thẻ nhớ giúp chuyển từ vựng vào trí nhớ dài hạn</Text>
          </View>
          <TouchableOpacity
            style={styles.srsButton}
            activeOpacity={0.85}
            onPress={() => {
              if (decks.length > 0 && decks[0]?._id) {
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId: decks[0]._id },
                })
              }
            }}
          >
            <Text style={styles.srsButtonText}>Bắt đầu</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Chủ đề từ vựng (Topics)</Text>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View style={styles.topicGrid}>
            {topics.slice(0, 6).map((topic) => (
              <View key={topic._id} style={styles.topicCard}>
                <View style={styles.topicIconCircle}>
                  <BookA size={20} color={theme.colors.primary} />
                </View>
                <Text style={styles.topicName} numberOfLines={1}>
                  {topic.name_vi || topic.name_en}
                </Text>
                <Text style={styles.topicCount}>{topic.lexical_count} từ vựng</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>Chưa có chủ đề từ vựng</Text>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bộ thẻ Flashcards cộng đồng</Text>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : decks.length > 0 ? (
          decks.slice(0, 5).map((deck) => (
            <TouchableOpacity
              key={deck._id}
              style={styles.deckItem}
              activeOpacity={0.8}
              onPress={() =>
                router.push({
                  pathname: '/vocabulary/[deckId]',
                  params: { deckId: deck._id },
                })
              }
            >
              <View style={styles.deckIcon}>
                <Layers size={22} color={theme.colors.streak} />
              </View>
              <View style={styles.deckContent}>
                <Text style={styles.deckName} numberOfLines={1}>
                  {deck.name || deck.name_vi || 'Bộ từ vựng'}
                </Text>
                <Text style={styles.deckMeta}>
                  {deck.card_count || deck.total_cards || 0} thẻ • Trình độ {deck.cefr_level || 'A2-B1'}
                </Text>
              </View>
              <View style={styles.learnDeckButton}>
                <Bookmark size={16} color={theme.colors.primary} />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.emptyText}>Chưa có bộ thẻ flashcard</Text>
        )}

        <View style={styles.extraSection}>
          <TouchableOpacity
            style={styles.extraCard}
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <Sparkles size={24} color={theme.colors.ai} />
            <View style={styles.extraText}>
              <Text style={styles.extraTitle}>Bảng Phiên Âm IPA Chuẩn</Text>
              <Text style={styles.extraDesc}>44 âm tiết nguyên âm & phụ âm kèm phát âm mẫu US/UK</Text>
            </View>
            <ChevronRight size={20} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}


const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  quickToolsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: theme.spacing.lg,
  },
  quickToolCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quickToolIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickToolText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  srsBanner: {

    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.streakSoft,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: '#fed7aa',
    marginBottom: theme.spacing.lg,
  },
  srsBadge: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    backgroundColor: '#ffedd5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  srsTextContainer: {
    flex: 1,
  },
  srsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.streak,
  },
  srsSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  srsButton: {
    backgroundColor: theme.colors.streak,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.md,
    marginLeft: 6,
  },
  srsButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  topicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  topicCard: {
    width: '48.5%',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  topicIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  topicName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  topicCount: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  deckItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 8,
  },
  deckIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.streakSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  deckContent: {
    flex: 1,
  },
  deckName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  deckMeta: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  learnDeckButton: {
    padding: 8,
    backgroundColor: theme.colors.surfaceSubtle,
    borderRadius: theme.radius.sm,
  },
  extraSection: {
    marginTop: theme.spacing.md,
  },
  extraCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  extraText: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  extraTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  extraDesc: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginVertical: 12,
  },
})
