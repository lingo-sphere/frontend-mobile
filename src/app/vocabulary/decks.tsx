// Màn hình Danh sách bộ thẻ từ vựng hệ thống có tìm kiếm và lọc theo mục tiêu Band, Chủ đề và Dạng bài thi trên di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, Layers, RotateCcw, Search, X } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
  useTopicsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { SystemDeckCard } from '@/features/vocabulary/components/system.deck.card'

const BAND_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả Band', labelEn: 'All Bands' },
  { value: '350-500', labelVi: 'Band 350-500', labelEn: 'Band 350-500' },
  { value: '500-650', labelVi: 'Band 500-650', labelEn: 'Band 500-650' },
  { value: '650-800', labelVi: 'Band 650-800', labelEn: 'Band 650-800' },
  { value: '800-990', labelVi: 'Band 800-990', labelEn: 'Band 800-990' },
] as const

const EXAM_PART_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả Part', labelEn: 'All Parts' },
  { value: 'PART_1', labelVi: 'Part 1 (Tranh ảnh)', labelEn: 'Part 1 (Photos)' },
  { value: 'PART_2', labelVi: 'Part 2 (Hỏi đáp)', labelEn: 'Part 2 (Q&A)' },
  { value: 'PART_3_4', labelVi: 'Part 3-4 (Hội thoại)', labelEn: 'Part 3-4 (Talks)' },
  { value: 'PART_5_6', labelVi: 'Part 5-6 (Ngữ pháp)', labelEn: 'Part 5-6 (Grammar)' },
  { value: 'PART_7', labelVi: 'Part 7 (Đọc hiểu)', labelEn: 'Part 7 (Reading)' },
] as const

export default function SystemDecksScreen() {
  const router = useRouter()
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBand, setSelectedBand] = useState<string>('ALL')
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL')
  const [selectedExamPart, setSelectedExamPart] = useState<string>('ALL')
  const [refreshing, setRefreshing] = useState(false)

  const { data: allPublicDecks = [], isLoading, refetch } = usePublicDecksQuery()
  const { data: topics = [], refetch: refetchTopics } = useTopicsQuery()
  const { data: myEnrolledDecks = [], refetch: refetchEnrollments } = useMyEnrollmentsQuery(Boolean(userId))

  const enrolledIds = useMemo(
    () => new Set(myEnrolledDecks.map((d) => String(d._id || d.id || '')).filter(Boolean)),
    [myEnrolledDecks],
  )

  const systemDecks = useMemo(
    () => allPublicDecks.filter((d) => d.creator_type !== 'USER'),
    [allPublicDecks],
  )

  const availableTopics = useMemo(() => {
    const usedTopicIds = new Set(
      systemDecks.map((deck) => String(deck.topic_id || '')).filter(Boolean),
    )
    return topics.filter((topic) => {
      const id = String(topic._id || topic.id || '')
      return Boolean(id) && usedTopicIds.has(id)
    })
  }, [systemDecks, topics])

  const filteredDecks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return systemDecks.filter((deck) => {
      if (selectedBand !== 'ALL') {
        const band = typeof deck.settings?.target_band === 'string' ? deck.settings.target_band : ''
        if (band !== selectedBand) return false
      }
      if (selectedTopic !== 'ALL') {
        const deckTopicId = String(deck.topic_id || '')
        if (deckTopicId !== selectedTopic) return false
      }
      if (selectedExamPart !== 'ALL') {
        const targetPart = selectedExamPart.toLowerCase()
        const deckTags = deck.tags || []
        const deckPart =
          typeof deck.settings?.exam_part === 'string' ? deck.settings.exam_part.toLowerCase() : ''
        const deckCategory = (deck.category || '').toLowerCase()
        const matchesPart =
          deckTags.some((tag) => tag.toLowerCase() === targetPart) ||
          deckCategory === targetPart ||
          deckPart === targetPart
        if (!matchesPart) return false
      }
      if (!q) return true
      const nameVi = (deck.name_vi || '').toLowerCase()
      const nameEn = (deck.name || '').toLowerCase()
      const descVi = (deck.description_vi || '').toLowerCase()
      const descEn = (deck.description || '').toLowerCase()
      return nameVi.includes(q) || nameEn.includes(q) || descVi.includes(q) || descEn.includes(q)
    })
  }, [systemDecks, selectedBand, selectedTopic, selectedExamPart, searchQuery])

  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    selectedBand !== 'ALL' ||
    selectedTopic !== 'ALL' ||
    selectedExamPart !== 'ALL'

  const resetFilters = () => {
    setSearchQuery('')
    setSelectedBand('ALL')
    setSelectedTopic('ALL')
    setSelectedExamPart('ALL')
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await Promise.all([
      refetch(),
      refetchTopics(),
      userId ? refetchEnrollments() : Promise.resolve(),
    ])
    setRefreshing(false)
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
          activeOpacity={0.75}
        >
          <ChevronLeft size={20} color={theme.colors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-[15px] font-black text-textPrimary tracking-tight">
            {isVi ? 'Danh sách bộ thẻ' : 'Vocabulary Decks'}
          </Text>
          <Text className="text-[11px] font-medium text-textSecondary mt-0.5">
            {isVi ? `${filteredDecks.length} bộ thẻ phù hợp` : `${filteredDecks.length} decks`}
          </Text>
        </View>

        {hasActiveFilter ? (
          <TouchableOpacity
            onPress={resetFilters}
            activeOpacity={0.8}
            className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
          >
            <RotateCcw size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : (
          <View className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20">
            <Layers size={17} color={theme.colors.primary} />
          </View>
        )}
      </View>

      <View className="px-4 pt-3.5 pb-2 gap-2.5">
        <View className="flex-row items-center bg-surface rounded-2xl px-3.5 h-11 border border-border/80">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 text-xs text-textPrimary font-medium ml-2"
            placeholder={
              isVi ? 'Tìm bộ thẻ theo tên, chủ đề hoặc mô tả...' : 'Search decks by title or topic...'
            }
            placeholderTextColor={theme.colors.textDisabled}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row gap-2"
        >
          {BAND_OPTIONS.map((option) => {
            const active = selectedBand === option.value
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => setSelectedBand(option.value)}
                activeOpacity={0.8}
                className={`px-3.5 py-1.5 rounded-full border ${
                  active ? 'bg-primary border-primary' : 'bg-surface border-border/80'
                }`}
              >
                <Text
                  className={`text-[11px] font-extrabold ${
                    active ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {isVi ? option.labelVi : option.labelEn}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {availableTopics.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2"
          >
            <TouchableOpacity
              onPress={() => setSelectedTopic('ALL')}
              activeOpacity={0.8}
              className={`px-3 py-1.5 rounded-full border ${
                selectedTopic === 'ALL' ? 'bg-slate-900 border-slate-900' : 'bg-surface border-border/80'
              }`}
            >
              <Text
                className={`text-[11px] font-extrabold ${
                  selectedTopic === 'ALL' ? 'text-white' : 'text-textSecondary'
                }`}
              >
                {isVi ? 'Tất cả chủ đề' : 'All Topics'}
              </Text>
            </TouchableOpacity>

            {availableTopics.map((topic) => {
              const id = String(topic._id || topic.id || '')
              const active = selectedTopic === id
              const label = isVi ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi
              return (
                <TouchableOpacity
                  key={id}
                  onPress={() => setSelectedTopic(id)}
                  activeOpacity={0.8}
                  className={`px-3 py-1.5 rounded-full border ${
                    active ? 'bg-slate-900 border-slate-900' : 'bg-surface border-border/80'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-extrabold ${
                      active ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="flex-row gap-2 pb-0.5"
        >
          {EXAM_PART_OPTIONS.map((option) => {
            const active = selectedExamPart === option.value
            return (
              <TouchableOpacity
                key={option.value}
                onPress={() => setSelectedExamPart(option.value)}
                activeOpacity={0.8}
                className={`px-3 py-1.5 rounded-full border ${
                  active ? 'bg-sky-600 border-sky-600' : 'bg-surface border-border/80'
                }`}
              >
                <Text
                  className={`text-[11px] font-extrabold ${
                    active ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {isVi ? option.labelVi : option.labelEn}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-xs font-semibold text-textSecondary">
            {isVi ? 'Đang tải danh sách bộ thẻ...' : 'Loading vocabulary decks...'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredDecks}
          keyExtractor={(item, idx) => String(item._id || item.id || idx)}
          contentContainerClassName="px-4 pt-2 pb-12 gap-3"
          showsVerticalScrollIndicator={false}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          renderItem={({ item }) => {
            const deckId = String(item._id || item.id || '')
            return (
              <SystemDeckCard
                deck={item}
                isEnrolled={enrolledIds.has(deckId)}
                onPress={(id) =>
                  router.push({
                    pathname: '/vocabulary/[deckId]',
                    params: { deckId: id },
                  })
                }
              />
            )
          }}
          ListEmptyComponent={
            <View className="mt-8 p-8 items-center justify-center bg-surface rounded-3xl border border-border/80">
              <Layers size={28} color={theme.colors.textTertiary} />
              <Text className="text-sm font-black text-textPrimary mt-3 text-center">
                {isVi ? 'Không tìm thấy bộ thẻ phù hợp' : 'No matching decks found'}
              </Text>
              <Text className="text-xs text-textSecondary mt-1 text-center leading-5">
                {isVi
                  ? 'Thử thay đổi từ khóa hoặc chọn Band điểm, chủ đề, Part khác.'
                  : 'Try another keyword, target band, topic, or exam part.'}
              </Text>
              {hasActiveFilter ? (
                <TouchableOpacity
                  onPress={resetFilters}
                  activeOpacity={0.85}
                  className="mt-4 px-4 py-2 rounded-full bg-primarySoft border border-primary/25"
                >
                  <Text className="text-xs font-extrabold text-primary">
                    {isVi ? 'Xóa toàn bộ bộ lọc' : 'Reset all filters'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}
    </SafeAreaView>
  )
}
