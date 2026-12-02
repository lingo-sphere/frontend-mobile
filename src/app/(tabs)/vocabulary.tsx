// Màn hình sổ từ vựng, bộ thẻ flashcard SRS và các chủ đề từ vựng tiếng Anh trên ứng dụng di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Layers,
  Flame,
  BookA,
  Sparkles,
  ChevronRight,
  Bookmark,
  FolderOpen,
  ArrowRight,
  Search,
  MessageSquare,
  Clock,
  Heart,
  User,
  Shirt,
  Play,
  Brain,
  Globe,
} from 'lucide-react-native'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  usePublicDecksQuery,
  useTopicsQuery,
  useMyEnrollmentsQuery,
} from '@/features/vocabulary/hooks/use.vocabulary.query'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'
import type { BackendTopic, Deck } from '@/features/vocabulary/schemas/vocabulary.schema'
import { CommunityDeckCard } from '@/features/vocabulary/components/community.deck.card'
import { showToast, showAlert } from '@/components/ui/feedback/feedback.service'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function VocabularyScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id

  const { data: decks = [], isLoading: decksLoading, refetch: refetchDecks } = usePublicDecksQuery()
  const { data: topics = [], isLoading: topicsLoading, refetch: refetchTopics } = useTopicsQuery()
  const { data: myEnrolledDecks = [], refetch: refetchEnrollments } = useMyEnrollmentsQuery(Boolean(userId))

  const [refreshing, setRefreshing] = useState(false)
  const [savingDeckId, setSavingDeckId] = useState<string | null>(null)

  const communityDecks = useMemo(
    () => decks.filter((d) => d.creator_type === 'USER'),
    [decks],
  )
  const systemDecks = useMemo(
    () => decks.filter((d) => d.creator_type !== 'USER'),
    [decks],
  )
  const enrolledDeckIds = useMemo(
    () => new Set(myEnrolledDecks.map((d) => String(d._id || d.id || '')).filter(Boolean)),
    [myEnrolledDecks],
  )

  const onRefresh = async () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    await Promise.all([
      refetchDecks(),
      refetchTopics(),
      userId ? refetchEnrollments() : Promise.resolve(),
    ])
    setRefreshing(false)
  }

  const handleSaveCommunityDeck = async (deck: Deck) => {
    const deckId = deck._id || deck.id
    if (!deckId) return
    if (!userId) {
      showAlert({
        title: t('auth.login'),
        message: isVi ? 'Vui lòng đăng nhập để lưu bộ thẻ cộng đồng.' : 'Please sign in to save community decks.',
        type: 'info',
      })
      return
    }
    try {
      setSavingDeckId(deckId)
      await vocabularyService.enrollDeck(deckId)
      await queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      showToast({
        type: 'success',
        message: isVi
          ? `Đã lưu bộ thẻ "${deck.name_vi || deck.name}" vào danh sách của bạn`
          : `Saved "${deck.name}" to your decks`,
      })
    } catch {
      showToast({
        type: 'error',
        message: isVi ? 'Không thể lưu bộ thẻ. Vui lòng thử lại.' : 'Failed to save deck.',
      })
    } finally {
      setSavingDeckId(null)
    }
  }

  const getTopicTheme = (topic: BackendTopic, index: number) => {
    const name = (topic.name_vi + ' ' + topic.name_en).toLowerCase()

    if (/(?:communication|giao ti\u1ebfp)/i.test(name)) {
      return {
        icon: MessageSquare,
        color: '#059669',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/25',
        badgeBg: 'bg-emerald-100/90',
        badgeText: 'text-emerald-900',
      }
    }

    if (/(?:time|th\u1eddi gian|th\u00f3i quen)/i.test(name)) {
      return {
        icon: Clock,
        color: '#0284c7',
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/25',
        badgeBg: 'bg-sky-100/90',
        badgeText: 'text-sky-900',
      }
    }

    if (/(?:family|gia \u0111\u00ecnh|quan h\u1ec7)/i.test(name)) {
      return {
        icon: Heart,
        color: '#e11d48',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/25',
        badgeBg: 'bg-rose-100/90',
        badgeText: 'text-rose-900',
      }
    }

    if (/(?:body|c\u01a1 th\u1ec3|ngo\u1ea1i h\u00ecnh)/i.test(name)) {
      return {
        icon: User,
        color: '#d97706',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/25',
        badgeBg: 'bg-amber-100/90',
        badgeText: 'text-amber-900',
      }
    }

    if (/(?:emotion|c\u1ea3m x\u00fac|t\u00ednh c\u00e1ch)/i.test(name)) {
      return {
        icon: Sparkles,
        color: '#9333ea',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/25',
        badgeBg: 'bg-purple-100/90',
        badgeText: 'text-purple-900',
      }
    }

    if (/(?:clothing|trang ph\u1ee5c|th\u1eddi trang)/i.test(name)) {
      return {
        icon: Shirt,
        color: '#4f46e5',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/25',
        badgeBg: 'bg-indigo-100/90',
        badgeText: 'text-indigo-900',
      }
    }

    const palettes = [
      {
        icon: MessageSquare,
        color: '#059669',
        bg: 'bg-emerald-500/10',
        border: 'border-emerald-500/25',
        badgeBg: 'bg-emerald-100/90',
        badgeText: 'text-emerald-900',
      },
      {
        icon: Clock,
        color: '#0284c7',
        bg: 'bg-sky-500/10',
        border: 'border-sky-500/25',
        badgeBg: 'bg-sky-100/90',
        badgeText: 'text-sky-900',
      },
      {
        icon: Heart,
        color: '#e11d48',
        bg: 'bg-rose-500/10',
        border: 'border-rose-500/25',
        badgeBg: 'bg-rose-100/90',
        badgeText: 'text-rose-900',
      },
      {
        icon: User,
        color: '#d97706',
        bg: 'bg-amber-500/10',
        border: 'border-amber-500/25',
        badgeBg: 'bg-amber-100/90',
        badgeText: 'text-amber-900',
      },
      {
        icon: Sparkles,
        color: '#9333ea',
        bg: 'bg-purple-500/10',
        border: 'border-purple-500/25',
        badgeBg: 'bg-purple-100/90',
        badgeText: 'text-purple-900',
      },
      {
        icon: Shirt,
        color: '#4f46e5',
        bg: 'bg-indigo-500/10',
        border: 'border-indigo-500/25',
        badgeBg: 'bg-indigo-100/90',
        badgeText: 'text-indigo-900',
      },
    ]

    return palettes[index % palettes.length]
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View className="mb-4">
          <Text className="text-2xl font-black text-textPrimary tracking-tight">{t('vocabulary.flashcardTitle')}</Text>
          <Text className="text-xs text-textTertiary mt-1 leading-5">
            {t('vocabulary.flashcardSubtitle')}
          </Text>
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-surface rounded-2xl px-3.5 py-3 border border-slate-100 shadow-xs mb-4"
          onPress={() => router.push('/vocabulary/lookup')}
          activeOpacity={0.85}
        >
          <Search size={16} color={theme.colors.textTertiary} style={{ marginRight: 10 }} />
          <Text className="flex-1 text-xs text-textTertiary">
            {t('vocabulary.searchPlaceholder')}
          </Text>
          <View className="bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-[10px] font-black text-primary">{t('vocabulary.lookupButton')}</Text>
          </View>
        </TouchableOpacity>

        <View className="flex-row gap-2.5 mb-5">
          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/notebook')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-primary/10 border border-primary/20">
              <Bookmark size={20} color={theme.colors.primary} />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.notebook')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/lookup')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
              <BookA size={20} color="#d97706" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.dictionary')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/topics')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-sky-500/10 border border-sky-500/20">
              <FolderOpen size={20} color="#0284c7" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.topics')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface rounded-2xl py-3 px-1 items-center border border-slate-100 shadow-xs"
            onPress={() => router.push('/vocabulary/ipa')}
            activeOpacity={0.8}
          >
            <View className="w-11 h-11 rounded-2xl items-center justify-center mb-1.5 bg-purple-500/10 border border-purple-500/20">
              <Sparkles size={20} color="#9333ea" />
            </View>
            <Text className="text-xs font-black text-textPrimary">{t('vocabulary.ipaChart')}</Text>
          </TouchableOpacity>
        </View>

        <View className="relative overflow-hidden rounded-3xl bg-[#18181b] p-5 shadow-sm border border-zinc-700/60 mb-6">
          <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-amber-500/15 pointer-events-none" />
          <View className="absolute -left-8 -bottom-8 w-28 h-28 rounded-full bg-orange-600/10 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-2">
            <View className="bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-500/30 flex-row items-center gap-1.5">
              <Flame size={13} color="#f59e0b" />
              <Text className="text-[10px] font-black text-amber-400 tracking-wider uppercase">
                {t('vocabulary.srsReviewToday')}
              </Text>
            </View>
            <View className="bg-zinc-800/90 px-2 py-0.5 rounded-lg border border-zinc-700">
              <Text className="text-[10px] font-bold text-zinc-300">Spaced Repetition</Text>
            </View>
          </View>

          <Text className="text-lg font-black text-white leading-6 mt-1">
            {t('vocabulary.srsLongTermTitle')}
          </Text>
          <Text className="text-xs text-zinc-400 leading-5 mt-1 mb-4">
            {t('vocabulary.srsLongTermDesc')}
          </Text>

          <TouchableOpacity
            className="bg-streak py-3.5 px-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-xs active:opacity-90"
            activeOpacity={0.88}
            onPress={() => {
              const firstDeckId = decks[0]?._id || decks[0]?.id
              if (decks.length > 0 && firstDeckId) {
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { deckId: firstDeckId },
                })
              } else {
                router.push('/vocabulary/topics')
              }
            }}
          >
            <Play size={15} color="#ffffff" fill="#ffffff" />
            <Text className="text-white text-xs font-black tracking-wide">{t('vocabulary.startSrsSession')}</Text>
            <ArrowRight size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-between bg-primarySoft/60 p-4 rounded-3xl border border-primary/25 mb-6 shadow-2xs"
          onPress={() =>
            router.push({
              pathname: '/progress',
              params: { tab: 'SKILLS', subTab: 'vocabulary' },
            })
          }
          activeOpacity={0.85}
        >
          <View className="flex-row items-center gap-3.5 flex-1 pr-2">
            <View className="w-12 h-12 rounded-2xl bg-primary items-center justify-center shadow-xs">
              <Brain size={24} color="#ffffff" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5 mb-0.5">
                <Text className="text-sm font-black text-textPrimary">
                  {t('vocabulary.memoryReportTitle')}
                </Text>
                <View className="bg-primary px-1.5 py-0.5 rounded-md">
                  <Text className="text-[9px] font-black text-white">AI</Text>
                </View>
              </View>
              <Text className="text-[11px] text-textSecondary leading-4">
                {t('vocabulary.memoryReportDesc')}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color={theme.colors.primary} />
        </TouchableOpacity>

        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('vocabulary.topicsSectionTitle')}
            </Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/vocabulary/topics')}>
            <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {topicsLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : topics.length > 0 ? (
          <View className="flex-row flex-wrap justify-between mb-6">
            {topics.slice(0, 6).map((topic, index) => {
              const themeInfo = getTopicTheme(topic, index)
              const IconComp = themeInfo.icon
              const count = topic.lexical_count ?? 0
              const topicName = i18n.language === 'en' ? (topic.name_en || topic.name_vi) : (topic.name_vi || topic.name_en)

              return (
                <TouchableOpacity
                  key={topic._id || topic.id || String(index)}
                  className="w-[48.2%] bg-surface p-3.5 rounded-3xl border border-slate-100 shadow-xs mb-3"
                  onPress={() =>
                    router.push({
                      pathname: '/vocabulary/topic/[topicId]',
                      params: {
                        topicId: topic._id || topic.id || '',
                        title: topicName,
                        name_en: topic.name_en || '',
                        name_vi: topic.name_vi || '',
                        cefr_level: topic.cefr_level || 'A1',
                        description_vi: topic.description_vi || '',
                        lexical_count: String(count),
                      },
                    })
                  }
                  activeOpacity={0.8}
                >
                  <View className="flex-row items-center justify-between mb-2.5">
                    <View
                      className={`w-10 h-10 rounded-2xl ${themeInfo.bg} border ${themeInfo.border} items-center justify-center`}
                    >
                      <IconComp size={20} color={themeInfo.color} />
                    </View>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-slate-100">
                      <Text className="text-[10px] font-black text-textTertiary">
                        {topic.cefr_level || 'A1'}
                      </Text>
                    </View>
                  </View>

                  <Text
                    className="text-xs font-black text-textPrimary leading-snug mb-2"
                    numberOfLines={2}
                  >
                    {topicName}
                  </Text>

                  <View className="flex-row items-center justify-between pt-2 border-t border-slate-100">
                    {count > 0 ? (
                      <View className={`px-2 py-0.5 rounded-md ${themeInfo.badgeBg}`}>
                        <Text className={`text-[10px] font-extrabold ${themeInfo.badgeText}`}>
                          {t('vocabulary.wordsUnit', { count })}
                        </Text>
                      </View>
                    ) : (
                      <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-slate-100">
                        <Text className="text-[10px] font-medium text-textTertiary">
                          {t('vocabulary.comingSoon')}
                        </Text>
                      </View>
                    )}
                    <ChevronRight size={13} color={theme.colors.textTertiary} />
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">{t('vocabulary.noTopics')}</Text>
        )}

        {myEnrolledDecks.length > 0 ? (
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-3 px-0.5">
              <View className="flex-row items-center gap-2">
                <View className="w-1.5 h-4 bg-primary rounded-full" />
                <Text className="text-sm font-black text-textPrimary tracking-wide">
                  {isVi ? 'BỘ THẺ CỦA TÔI' : 'MY DECKS'}
                </Text>
                <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
                  <Text className="text-[10px] font-black text-primary">
                    {myEnrolledDecks.length}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: '/vocabulary/public-decks',
                    params: { tab: 'SAVED' },
                  })
                }
              >
                <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            <View className="gap-3">
              {myEnrolledDecks.slice(0, 4).map((deck, idx) => {
                const deckId = String(deck._id || deck.id || idx)
                const isOwner = Boolean(
                  userId && deck.creator_id && String(deck.creator_id) === userId,
                )
                return (
                  <CommunityDeckCard
                    key={`my-${deckId}`}
                    deck={deck}
                    isEnrolled={true}
                    isOwner={isOwner}
                    onPress={(id) =>
                      router.push({
                        pathname: '/vocabulary/[deckId]',
                        params: { deckId: id },
                      })
                    }
                  />
                )
              })}
            </View>
          </View>
        ) : null}

        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {isVi ? 'BỘ THẺ CỘNG ĐỒNG' : 'COMMUNITY DECKS'}
            </Text>
            {communityDecks.length > 0 ? (
              <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
                <Text className="text-[10px] font-black text-primary">{communityDecks.length}</Text>
              </View>
            ) : null}
          </View>
          <TouchableOpacity onPress={() => router.push('/vocabulary/public-decks')}>
            <Text className="text-xs font-bold text-primary">{t('common.viewAll')}</Text>
          </TouchableOpacity>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} />
        ) : communityDecks.length > 0 ? (
          <View className="gap-3 mb-6">
            {communityDecks.slice(0, 3).map((deck, idx) => {
              const deckId = String(deck._id || deck.id || idx)
              const isOwner = Boolean(userId && deck.creator_id && String(deck.creator_id) === userId)
              const isEnrolled = enrolledDeckIds.has(deckId)
              return (
                <CommunityDeckCard
                  key={deckId}
                  deck={deck}
                  isEnrolled={isEnrolled}
                  isOwner={isOwner}
                  isSaving={savingDeckId === deckId}
                  onPress={(id) =>
                    router.push({
                      pathname: '/vocabulary/[deckId]',
                      params: { deckId: id },
                    })
                  }
                  onSave={handleSaveCommunityDeck}
                />
              )
            })}
          </View>
        ) : (
          <TouchableOpacity
            className="flex-row items-center justify-between bg-surface p-4 rounded-3xl border border-primary/20 mb-6 shadow-xs"
            onPress={() => router.push('/vocabulary/public-decks')}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-11 h-11 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center">
                <Globe size={20} color={theme.colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-black text-textPrimary">
                  {isVi ? 'Khám phá bộ thẻ cộng đồng' : 'Explore Community Decks'}
                </Text>
                <Text className="text-xs text-textSecondary mt-0.5 leading-4">
                  {isVi
                    ? 'Xem các bộ flashcard công khai và bộ thẻ bạn đã lưu'
                    : 'Browse shared learner decks and your saved decks'}
                </Text>
              </View>
            </View>
            <ChevronRight size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        )}

        <View className="flex-row justify-between items-center mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-streak rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('vocabulary.lessonDecksTitle')}
            </Text>
          </View>
        </View>

        {decksLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : systemDecks.length > 0 ? (
          <View className="gap-3 mb-6">
            {systemDecks.slice(0, 5).map((deck, idx) => {
              const currentDeckId = deck._id || deck.id || String(idx)
              const cardCount = deck.card_count || deck.total_cards || 0
              const rawName = deck.name || deck.name_vi || t('vocabulary.title')
              const unitMatch = rawName.match(/^(Unit\s*\d+)[\s*:\-–]+\s*(.*)$/i)
              const unitLabel = unitMatch ? unitMatch[1] : null
              const remainder = unitMatch ? unitMatch[2] : rawName

              const partMatch = remainder.match(/^(Part\s*[\d\-]+)\s*[\-–]\s*(.*)$/i)
              const partLabel = partMatch ? partMatch[1] : null
              const displayTitle = partMatch ? partMatch[2] : remainder

              return (
                <TouchableOpacity
                  key={currentDeckId}
                  className="bg-surface p-4 rounded-3xl border border-slate-100 shadow-xs"
                  activeOpacity={0.85}
                  onPress={() =>
                    router.push({
                      pathname: '/vocabulary/[deckId]',
                      params: { deckId: currentDeckId },
                    })
                  }
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3 flex-1 mr-2">
                      <View className="w-11 h-11 rounded-2xl bg-amber-500/10 items-center justify-center border border-amber-500/20">
                        <Layers size={20} color="#f59e0b" />
                      </View>
                      <View className="flex-1">
                        <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
                          {unitLabel ? (
                            <View className="bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-300/70">
                              <Text className="text-[10px] font-black text-amber-900">{unitLabel}</Text>
                            </View>
                          ) : null}
                          {partLabel ? (
                            <View className="bg-sky-100/90 px-2 py-0.5 rounded-md border border-sky-300/70">
                              <Text className="text-[10px] font-black text-sky-900">{partLabel}</Text>
                            </View>
                          ) : null}
                          <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                            <Text className="text-[10px] font-black text-primary">{deck.cefr_level || 'A2'}</Text>
                          </View>
                          <Text className="text-[11px] text-textTertiary font-semibold">
                            • {t('vocabulary.cardsUnit', { count: cardCount })}
                          </Text>
                        </View>
                        <Text className="text-sm font-black text-textPrimary leading-snug" numberOfLines={1}>
                          {displayTitle}
                        </Text>
                      </View>
                    </View>
                    <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-100">
                      <ChevronRight size={16} color={theme.colors.textTertiary} />
                    </View>
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>
        ) : (
          <Text className="text-xs text-textTertiary text-center my-4">{t('vocabulary.noDecks')}</Text>
        )}

        <TouchableOpacity
          className="flex-row items-center bg-surface p-4 rounded-3xl border border-purple-500/25 shadow-xs"
          onPress={() => router.push('/vocabulary/ipa')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 items-center justify-center mr-3.5">
            <Sparkles size={22} color="#9333ea" />
          </View>
          <View className="flex-1 mr-2">
            <View className="flex-row items-center gap-1.5 mb-0.5">
              <Text className="text-sm font-black text-textPrimary">{t('vocabulary.ipaStandardTitle')}</Text>
              <View className="bg-purple-100 px-1.5 py-0.5 rounded-md">
                <Text className="text-[9px] font-black text-purple-900">{t('vocabulary.ipaSoundsCount')}</Text>
              </View>
            </View>
            <Text className="text-xs text-textSecondary leading-4">
              {t('vocabulary.ipaStandardDesc')}
            </Text>
          </View>
          <View className="w-8 h-8 rounded-xl bg-purple-50 items-center justify-center border border-purple-100">
            <ChevronRight size={16} color="#9333ea" />
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}
