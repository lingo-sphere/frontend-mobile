// Màn hình Danh sách bộ thẻ từ vựng hệ thống với header Royal Indigo, bộ lọc đa chủ đề và chuyển động lọc mượt mà trên di động
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ChevronLeft,
  Layers,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  usePublicDecksQuery,
  useMyEnrollmentsQuery,
  useTopicsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { SystemDeckCard } from '@/features/vocabulary/components/system.deck.card'
import { SystemDeckFilterPanel } from '@/features/vocabulary/components/system.deck.filter.panel'

export default function SystemDecksScreen() {
  const router = useRouter()
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language !== 'en'

  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedBand, setSelectedBand] = useState<string>('ALL')
  const [selectedTopics, setSelectedTopics] = useState<string[]>([])
  const [selectedExamPart, setSelectedExamPart] = useState<string>('ALL')
  const [showFilters, setShowFilters] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const flatListRef = useRef<FlatList<Deck>>(null)
  const isFirstFilterRender = useRef(true)
  const listOpacity = useSharedValue(1)
  const listTranslateY = useSharedValue(0)

  const listAnimatedStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: listTranslateY.value }],
  }))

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
      if (selectedTopics.length > 0) {
        const deckTopicId = String(deck.topic_id || '')
        if (!selectedTopics.includes(deckTopicId)) return false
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
  }, [systemDecks, selectedBand, selectedTopics, selectedExamPart, searchQuery])

  const activeFilterCount =
    (selectedBand !== 'ALL' ? 1 : 0) +
    selectedTopics.length +
    (selectedExamPart !== 'ALL' ? 1 : 0)

  const hasActiveFilter = Boolean(searchQuery.trim()) || activeFilterCount > 0

  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false
      return
    }
    listOpacity.set(
      withSequence(
        withTiming(0.45, { duration: 1 }),
        withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) }),
      ),
    )
    listTranslateY.set(
      withSequence(
        withTiming(10, { duration: 1 }),
        withTiming(0, { duration: 240, easing: Easing.out(Easing.cubic) }),
      ),
    )
  }, [selectedBand, selectedTopics, selectedExamPart, listOpacity, listTranslateY])

  const handleToggleTopic = useCallback((topicId: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId],
    )
  }, [])

  const resetFilters = useCallback(() => {
    setSearchQuery('')
    setSelectedBand('ALL')
    setSelectedTopics([])
    setSelectedExamPart('ALL')
  }, [])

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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.primary }} edges={['top']}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 34,
            borderBottomLeftRadius: 28,
            borderBottomRightRadius: 28,
          }}
        >
          <View className="flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => router.back()}
              activeOpacity={0.78}
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.25)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={20} color="#ffffff" strokeWidth={2.4} />
            </TouchableOpacity>

            <View className="flex-1 items-center mx-3">
              <Text className="text-[17px] font-black text-white tracking-tight">
                {isVi ? 'Danh sách bộ thẻ' : 'Vocabulary Decks'}
              </Text>
              <View
                style={{
                  marginTop: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 2,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                }}
              >
                <Text className="text-[11px] font-bold text-indigo-100">
                  {isVi ? `${filteredDecks.length} bộ thẻ phù hợp` : `${filteredDecks.length} matching decks`}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowFilters((prev) => !prev)}
              activeOpacity={0.78}
              style={{
                width: 38,
                height: 38,
                borderRadius: 14,
                backgroundColor: showFilters ? colors.surface : 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.25)',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              <SlidersHorizontal
                size={17}
                color={showFilters ? colors.primary : '#ffffff'}
                strokeWidth={2.2}
              />
              {activeFilterCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    minWidth: 17,
                    height: 17,
                    borderRadius: 9,
                    paddingHorizontal: 4,
                    backgroundColor: '#F59E0B',
                    borderWidth: 1.5,
                    borderColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#ffffff' }}>
                    {activeFilterCount}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: -22, marginBottom: 10 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 18,
              paddingHorizontal: 14,
              height: 46,
              borderWidth: 1,
              borderColor: colors.border,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: isDark ? 0.28 : 0.08,
              shadowRadius: 14,
              elevation: 4,
            }}
          >
            <Search size={16} color={colors.primary} strokeWidth={2.2} />
            <TextInput
              style={{
                flex: 1,
                fontSize: 13,
                color: colors.textPrimary,
                fontWeight: '500',
                marginLeft: 10,
              }}
              placeholder={
                isVi ? 'Tìm bộ thẻ theo tên, chủ đề hoặc mô tả...' : 'Search decks by title or topic...'
              }
              placeholderTextColor={colors.textDisabled}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery ? (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center"
              >
                <X size={13} color={colors.textTertiary} />
              </TouchableOpacity>
            ) : hasActiveFilter ? (
              <TouchableOpacity
                onPress={resetFilters}
                className="flex-row items-center gap-1 px-2 py-1 rounded-lg bg-primarySoft"
              >
                <RotateCcw size={11} color={colors.primary} />
                <Text className="text-[10.5px] font-extrabold text-primary">
                  {isVi ? 'Đặt lại' : 'Reset'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color={colors.primary} />
            <Text className="mt-3 text-xs font-semibold text-textSecondary">
              {isVi ? 'Đang tải danh sách bộ thẻ...' : 'Loading vocabulary decks...'}
            </Text>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={filteredDecks}
            keyExtractor={(item, idx) => String(item._id || item.id || idx)}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 2, paddingBottom: 48, gap: 11 }}
            showsVerticalScrollIndicator={false}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            ListHeaderComponent={
              showFilters ? (
                <SystemDeckFilterPanel
                  selectedBand={selectedBand}
                  onSelectBand={setSelectedBand}
                  selectedTopics={selectedTopics}
                  onToggleTopic={handleToggleTopic}
                  onClearTopics={() => setSelectedTopics([])}
                  selectedExamPart={selectedExamPart}
                  onSelectExamPart={setSelectedExamPart}
                  availableTopics={availableTopics}
                  hasActiveFilter={hasActiveFilter}
                  onResetFilters={resetFilters}
                  isVietnamese={isVi}
                />
              ) : undefined
            }
            renderItem={({ item }) => {
              const deckId = String(item._id || item.id || '')
              return (
                <Animated.View style={listAnimatedStyle}>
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
                </Animated.View>
              )
            }}
            ListEmptyComponent={
              <Animated.View
                style={listAnimatedStyle}
                className="mt-4 p-8 items-center justify-center bg-surface rounded-3xl border border-border"
              >
                <View className="w-14 h-14 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20">
                  <Layers size={26} color={colors.primary} />
                </View>
                <Text className="text-sm font-black text-textPrimary mt-3.5 text-center">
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
                    className="mt-4 px-5 py-2.5 rounded-xl bg-primary"
                  >
                    <Text className="text-xs font-extrabold text-white">
                      {isVi ? 'Xóa toàn bộ bộ lọc' : 'Reset all filters'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </Animated.View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  )
}
