// Màn hình quản lý bộ sưu tập từ vựng hay sai và tiến độ phục hồi từ trên mobile
import { useCallback, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  Volume2,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { wrongWordsStatusParam } from '@/features/vocabulary/lib/vocabulary.parity'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'

const PAGE_SIZE = 12

export default function WrongWordsScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'RECOVERED' | 'ALL'>('ACTIVE')
  const [searchQuery, setSearchQuery] = useState('')
  const [page, setPage] = useState(1)
  const [refreshing, setRefreshing] = useState(false)
  const [isStartingReview, setIsStartingReview] = useState(false)
  const { playPronunciation } = useImperativeAudioPlayer()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['vocabulary', 'wrong-words', activeTab, searchQuery, page],
    queryFn: () =>
      vocabularyService.getWrongWords({
        status: wrongWordsStatusParam(activeTab),
        search: searchQuery.trim() || undefined,
        page,
        limit: PAGE_SIZE,
      }),
    staleTime: 30 * 1000,
  })

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([refetch()])
    } finally {
      setRefreshing(false)
    }
  }, [refetch])

  const items = data?.items || []
  const pagination = data?.pagination || {
    page: 1,
    limit: PAGE_SIZE,
    quota_used: 0,
    max_quota: 100,
    total: 0,
    total_pages: 1,
  }
  const totalPages = Math.max(1, pagination.total_pages || 1)

  const handlePlayAudio = (word?: string, url?: string) => {
    void playPronunciation({
      word,
      accent: 'us',
      audioUrl: url,
    })
  }

  const handleStartReview = () => {
    if (items.length === 0) return
    setIsStartingReview(true)
    try {
      router.push({
        pathname: '/vocabulary/srs-review',
        params: {
          sourceType: 'WRONG_WORDS',
          mode: 'SMART_ADAPTIVE',
          sessionType: 'REVIEW',
        },
      })
    } catch {
      showToast({
        type: 'error',
        message: t('vocabExtra.wrongWordsLoadError'),
      })
    } finally {
      setIsStartingReview(false)
    }
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('vocabExtra.wrongWordsTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('vocabExtra.wrongWordsSubtitle')}</Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-rose-500/10 items-center justify-center border border-rose-500/20">
          <AlertTriangle size={18} color="#f43f5e" />
        </View>
      </View>

      <View className="p-4 gap-3 bg-surface border-b border-border/60">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={theme.colors.primary} />
            <Text className="text-xs font-bold text-textSecondary">
              {t('vocabExtra.wrongWordsQuota', {
                used: pagination.quota_used,
                max: pagination.max_quota,
              })}
            </Text>
          </View>
          <Text className="text-xs font-bold text-primary">
            {t('vocabExtra.wrongWordsRecorded', { count: pagination.total })}
          </Text>
        </View>

        <AnimatedSegmentedControl
          compact
          value={activeTab}
          onChange={(tab) => {
            setActiveTab(tab)
            setPage(1)
          }}
          options={[
            { value: 'ACTIVE' as const, label: t('vocabExtra.wrongWordsTabActive') },
            { value: 'RECOVERED' as const, label: t('vocabExtra.wrongWordsTabRecovered') },
            { value: 'ALL' as const, label: t('vocabExtra.wrongWordsTabAll') },
          ]}
        />

        <View className="flex-row items-center bg-surfaceSubtle px-3 py-2 rounded-xl border border-border">
          <Search size={15} color={theme.colors.textTertiary} />
          <TextInput
            value={searchQuery}
            onChangeText={(val) => {
              setSearchQuery(val)
              setPage(1)
            }}
            placeholder={t('vocabExtra.wrongWordsSearchPlaceholder')}
            placeholderTextColor={theme.colors.textTertiary}
            className="flex-1 ml-2 text-xs text-textPrimary font-medium p-0"
          />
        </View>
      </View>

      <View className="flex-1 bg-background">
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs text-textTertiary mt-2 font-medium">{t('vocabExtra.wrongWordsLoading')}</Text>
        </View>
      ) : isError ? (
        <View className="flex-1 items-center justify-center p-8">
          <AlertTriangle size={40} color={theme.colors.error} />
          <Text className="text-sm font-black text-textPrimary mt-3 text-center">
            {t('vocabExtra.wrongWordsLoadError')}
          </Text>
          <TouchableOpacity
            onPress={() => void refetch()}
            activeOpacity={0.85}
            className="mt-4 px-5 py-2.5 rounded-xl bg-primary"
          >
            <Text className="text-xs font-black text-white">{t('common.retry')}</Text>
          </TouchableOpacity>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center p-8">
          <CheckCircle2 size={40} color="#10b981" />
          <Text className="text-sm font-black text-textPrimary mt-3 text-center">
            {activeTab === 'ACTIVE'
              ? t('vocabExtra.wrongWordsEmptyActiveTitle')
              : t('vocabExtra.wrongWordsEmptyAllTitle')}
          </Text>
          <Text className="text-xs text-textTertiary mt-1 text-center">
            {activeTab === 'ACTIVE'
              ? t('vocabExtra.wrongWordsEmptyActiveDesc')
              : t('vocabExtra.wrongWordsEmptyAllDesc')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id || item.lexical_item_id}
          contentContainerClassName="p-4 gap-3 pb-28"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListFooterComponent={
            totalPages > 1 ? (
              <View className="flex-row items-center justify-between pt-2">
                <TouchableOpacity
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className={`flex-row items-center gap-1 px-3 py-2 rounded-xl border border-border bg-surface ${
                    page <= 1 ? 'opacity-40' : ''
                  }`}
                >
                  <ChevronLeft size={14} color={theme.colors.textPrimary} />
                  <Text className="text-xs font-bold text-textPrimary">{t('common.previous')}</Text>
                </TouchableOpacity>
                <Text className="text-xs font-bold text-textSecondary">
                  {t('vocabExtra.wrongWordsPageInfo', { page, total: totalPages })}
                </Text>
                <TouchableOpacity
                  onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className={`flex-row items-center gap-1 px-3 py-2 rounded-xl border border-border bg-surface ${
                    page >= totalPages ? 'opacity-40' : ''
                  }`}
                >
                  <Text className="text-xs font-bold text-textPrimary">{t('common.next')}</Text>
                  <ChevronRight size={14} color={theme.colors.textPrimary} />
                </TouchableOpacity>
              </View>
            ) : undefined
          }
          renderItem={({ item }) => {
            const isRecovered = item.status === 'RECOVERED'
            return (
              <View className="bg-surface rounded-2xl p-4 border border-border shadow-xs">
                <View className="flex-row justify-between items-start">
                  <View className="flex-1 mr-2">
                    <View className="flex-row flex-wrap items-center gap-2">
                      <Text className="text-base font-black text-textPrimary">{item.word}</Text>
                      {item.part_of_speech ? (
                        <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border">
                          <Text className="text-[10px] font-bold text-textTertiary">{item.part_of_speech}</Text>
                        </View>
                      ) : null}
                      {isRecovered ? (
                        <View className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30">
                          <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                            {t('vocabExtra.wrongWordsTabRecovered')}
                          </Text>
                        </View>
                      ) : (
                        <View className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
                          <Text className="text-[10px] font-black text-rose-500">
                            {t('vocabExtra.wrongWordsCountLabel', { count: item.wrong_count })}
                          </Text>
                        </View>
                      )}
                      {item.last_mistake_type ? (
                        <View className="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20">
                          <Text className="text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            {item.last_mistake_type}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {item.ipa ? (
                      <Text className="text-xs text-textTertiary font-medium mt-0.5">/{item.ipa}/</Text>
                    ) : null}

                    <Text className="text-xs font-bold text-textSecondary mt-1.5 leading-snug">
                      {item.meaning_vi}
                    </Text>

                    {item.example_en ? (
                      <Text className="text-[11px] italic text-textTertiary mt-1 leading-4">
                        "{item.example_en}"
                      </Text>
                    ) : null}
                  </View>

                  {item.audio_url || item.word ? (
                    <TouchableOpacity
                      onPress={() => handlePlayAudio(item.word, item.audio_url)}
                      className="w-8 h-8 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
                    >
                      <Volume2 size={16} color={theme.colors.primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>

                <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-border/60">
                  <Text className="text-[11px] text-textTertiary">
                    {t('vocabExtra.wrongWordsRecoveryProgress', { count: item.consecutive_correct })}
                  </Text>
                  <View className="flex-row gap-1">
                    {[0, 1].map((step) => (
                      <View
                        key={step}
                        className={`w-3.5 h-1.5 rounded-full ${
                          item.consecutive_correct > step ? 'bg-emerald-500' : 'bg-border'
                        }`}
                      />
                    ))}
                  </View>
                </View>
              </View>
            )
          }}
        />
      )}

      {items.length > 0 && activeTab === 'ACTIVE' && (
        <View className="absolute bottom-0 left-0 right-0 p-4 bg-surface/95 border-t border-border shadow-lg">
          <TouchableOpacity
            onPress={handleStartReview}
            disabled={isStartingReview}
            activeOpacity={0.85}
            className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary shadow-sm"
          >
            {isStartingReview ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <RotateCcw size={17} color="#ffffff" />
                <Text className="text-xs font-black text-white">
                  {t('vocabExtra.wrongWordsStartReview', { count: Math.min(items.length, 20) })}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
      </View>
    </SafeAreaView>
  )
}
