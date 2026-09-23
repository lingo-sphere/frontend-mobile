// Màn hình chi tiết bộ thẻ flashcard hiển thị danh sách từ vựng và nút bắt đầu ôn tập trên ứng dụng di động
import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useAudioPlayer } from 'expo-audio'
import { ArrowLeft, Play, Layers, Star, Volume2, AlertCircle } from 'lucide-react-native'
import { useDeckDetailQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { LexicalItem } from '@/features/vocabulary/schemas/vocabulary.schema'
import { theme } from '@/styles/theme'

export default function DeckDetailScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ deckId: string }>()
  const deckId = params.deckId || ''

  const { data: deck, isLoading, isError, refetch } = useDeckDetailQuery(deckId)
  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)

  const cards: LexicalItem[] = deck?.cards || []

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const audioUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(audioUrl)
    player.replace(audioUrl)
    player.play()
  }

  const renderCardItem = ({ item, index }: { item: LexicalItem; index: number }) => (
    <View style={styles.cardItem}>
      <View style={styles.cardIndexCircle}>
        <Text style={styles.cardIndexText}>{index + 1}</Text>
      </View>
      <View style={styles.cardInfo}>
        <View style={styles.wordRow}>
          <Text style={styles.cardWord}>{item.word}</Text>
          {item.pronunciation ? (
            <Text style={styles.cardIpa}>/{item.pronunciation}/</Text>
          ) : null}
          {item.cefr_level ? (
            <View style={styles.cefrBadge}>
              <Text style={styles.cefrText}>{item.cefr_level}</Text>
            </View>
          ) : null}
        </View>
        <Text style={styles.cardMeaning}>
          {item.primary_meaning?.sm || item.primary_meaning?.d || 'Đang cập nhật nghĩa'}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.audioButton}
        onPress={() => handlePlayWord(item.word)}
        activeOpacity={0.7}
      >
        <Volume2 size={18} color={theme.colors.primary} />
      </TouchableOpacity>
    </View>
  )


  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {deck?.name || deck?.name_vi || 'Chi tiết bộ thẻ'}
        </Text>
        <View style={{ width: 22 }} />
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải nội dung bộ thẻ...</Text>
        </View>
      ) : isError || !deck ? (
        <View style={styles.centerContainer}>
          <AlertCircle size={36} color={theme.colors.error} />
          <Text style={styles.errorText}>Không thể tải thông tin bộ thẻ</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => refetch()}>
            <Text style={styles.retryButtonText}>Thử lại</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.deckBanner}>
            <View style={styles.deckBadge}>
              <Layers size={28} color={theme.colors.streak} />
            </View>
            <View style={styles.deckMetaCol}>
              <Text style={styles.deckTitle}>{deck.name || deck.name_vi}</Text>
              <Text style={styles.deckDesc}>
                {deck.description || deck.description_vi || 'Bộ từ vựng phục vụ luyện thi và giao tiếp'}
              </Text>
              <View style={styles.tagRow}>
                <View style={styles.tag}>
                  <Text style={styles.tagText}>{cards.length} thẻ từ vựng</Text>
                </View>
                {deck.cefr_level ? (
                  <View style={[styles.tag, { backgroundColor: theme.colors.primarySoft }]}>
                    <Text style={[styles.tagText, { color: theme.colors.primary }]}>
                      {deck.cefr_level}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>Danh sách từ ({cards.length})</Text>
          </View>

          <FlatList
            data={cards}
            renderItem={renderCardItem}
            keyExtractor={(item, index) => item._id || item.id || `card-${index}`}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text style={styles.emptyText}>Chưa có thẻ từ vựng nào trong bộ này</Text>
            }
          />

          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={[styles.startButton, cards.length === 0 && styles.startButtonDisabled]}
              disabled={cards.length === 0}
              onPress={() =>
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId },
                })
              }
              activeOpacity={0.85}
            >
              <Play size={18} color="#ffffff" fill="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.startButtonText}>Bắt đầu học thẻ nhớ</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  deckBanner: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    marginHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  deckBadge: {
    width: 52,
    height: 52,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.streakSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  deckMetaCol: {
    flex: 1,
  },
  deckTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  deckDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  tag: {
    backgroundColor: theme.colors.surfaceSubtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.xs,
  },
  tagText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  listHeader: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xs,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  listContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 90,
  },
  cardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 8,
  },
  cardIndexCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  cardIndexText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textTertiary,
  },
  cardInfo: {
    flex: 1,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 2,
  },
  cardWord: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  cardIpa: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  cefrBadge: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  cefrText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  cardMeaning: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  audioButton: {
    padding: 8,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceSubtle,
    marginLeft: 8,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  startButton: {
    backgroundColor: theme.colors.primary,
    height: 48,
    borderRadius: theme.radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonDisabled: {
    opacity: 0.5,
  },
  startButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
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
    marginTop: 8,
  },
  errorText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.error,
    marginTop: 8,
    marginBottom: 12,
  },
  retryButton: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: theme.radius.md,
  },
  retryButtonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginTop: 20,
  },
})
