import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
// Màn hình bảng phiên âm quốc tế IPA 44 âm tương tác phát âm chuẩn trên di động
import { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  Volume2,
  Sparkles,
  Target,
  Info,
  AlertTriangle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useIpaSymbolsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { usePhonemeMasteryQuery } from '@/features/practice/hooks/use.pronunciation.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { BackendIpaSymbol } from '@/features/vocabulary/services/vocabulary.service'
import { resolveAudioUrl } from '@/lib/media.utils'
import { PhonemeDetailModal } from '@/features/practice/components/phoneme.detail.modal'
import { IpaPracticeModal } from '@/features/practice/components/ipa.practice.modal'
import { showToast } from '@/components/ui/feedback/feedback.service'

interface IpaCardProps {
  item: BackendIpaSymbol
  selectedAccent: 'us' | 'uk'
  playingKey: string | null
  masteryScore: number
  topSubstitution?: string
  
  onPlayIpa: (item: BackendIpaSymbol) => void
  onPlayExample: (item: BackendIpaSymbol) => void
  onOpenTargetedPractice: (symbol: string) => void
  onOpenDetailModal: (item: BackendIpaSymbol) => void
}

function IpaCard({
  item,
  selectedAccent,
  playingKey,
  masteryScore,
  topSubstitution,
  onPlayIpa,
  onPlayExample,
  onOpenTargetedPractice,
  onOpenDetailModal,
}: IpaCardProps) {
  const { t } = useTranslation()
  const symbolId = item.id || item._id || item.symbol
  const isPlayingIpa = playingKey === `ipa-${symbolId}`
  const isPlayingEx = playingKey === `ex-${symbolId}`

  const getMasteryColor = (score: number) => {
    if (score >= 80) return theme.colors.success
    if (score >= 60) return theme.colors.primary
    if (score >= 40) return theme.colors.warning
    return theme.colors.error
  }

  return (
    <View className="w-[48%] bg-surface rounded-2xl p-3 border border-border/80 shadow-xs mb-3 flex-col justify-between">
      
      <TouchableOpacity
        onPress={() => onPlayIpa(item)}
        className={`py-2 px-1 items-center justify-center rounded-xl border ${
          isPlayingIpa
            ? 'bg-primarySoft/90 border-primary'
            : 'bg-surfaceSubtle/60 border-border/50'
        }`}
        activeOpacity={0.7}
      >
        <Text className="text-xl font-black text-primary font-mono">
          /{item.symbol}/
        </Text>
        <View className="flex-row items-center gap-1 mt-0.5">
          <Volume2
            size={11}
            color={isPlayingIpa ? theme.colors.primary : theme.colors.textTertiary}
          />
          <Text className="text-[10px] font-bold text-textTertiary">
            {t('ipa.soundIpa')}
          </Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => onPlayExample(item)}
        className={`mt-2 py-2 px-1 items-center justify-center rounded-xl border ${
          isPlayingEx
            ? 'bg-primarySoft/90 border-primary'
            : 'bg-surfaceSubtle/40 border-border/40'
        }`}
        activeOpacity={0.7}
      >
        <Text
          className="text-xs font-bold text-textPrimary text-center"
          numberOfLines={1}
        >
          {item.example_word}
        </Text>
        <Text
          className="text-[10px] font-mono text-textTertiary text-center mt-0.5"
          numberOfLines={1}
        >
          {item.example_word_ipa}
        </Text>
        <View className="mt-1 bg-surface px-1.5 py-0.5 rounded border border-border/70 flex-row items-center gap-1">
          <Volume2 size={9} color={theme.colors.textTertiary} />
          <Text className="text-[9px] font-bold text-textSecondary uppercase">
            {selectedAccent === 'us' ? 'en-US' : 'en-UK'}
          </Text>
        </View>
      </TouchableOpacity>

      <View className="mt-2.5 pt-2 border-t border-border/60">
        <View className="flex-row items-center justify-between mb-1">
          <Text
            className="text-[10px] font-black"
            style={{ color: getMasteryColor(masteryScore) }}
          >
            {masteryScore > 0 ? `${masteryScore}%` : t('ipa.notPracticed')}
          </Text>

          <View className="flex-row items-center gap-1">
            <TouchableOpacity
              onPress={() => onOpenTargetedPractice(item.symbol)}
              className="p-1 rounded-md bg-primary/10 border border-primary/20"
              activeOpacity={0.7}
            >
              <Target size={11} color={theme.colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => onOpenDetailModal(item)}
              className="p-1 rounded-md bg-surfaceSubtle border border-border/60"
              activeOpacity={0.7}
            >
              <Info size={11} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="h-1 bg-background rounded-full overflow-hidden">
          <View
            className="h-full rounded-full"
            style={{
              width: `${Math.max(masteryScore, 4)}%`,
              backgroundColor: getMasteryColor(masteryScore),
            }}
          />
        </View>

        {topSubstitution && (
          <Text
            className="text-[9px] font-bold text-error mt-1 truncate"
            numberOfLines={1}
          >
            ⚠ /{topSubstitution}/
          </Text>
        )}
      </View>
    </View>
  )
}

export default function IpaScreen() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  
  const user = useAuthStore((s) => s.user)
  const userId = user?.user_id || (user as any)?.id || ''

  const [selectedAccent, setSelectedAccent] = useState<'us' | 'uk'>('us')
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedPhonemeItem, setSelectedPhonemeItem] = useState<BackendIpaSymbol | null>(null)
  const [practiceModalVisible, setPracticeModalVisible] = useState(false)
  const [practicePhoneme, setPracticePhoneme] = useState<string | undefined>(undefined)
  const [practiceMode, setPracticeMode] = useState<'TARGETED' | 'FREE_PRACTICE'>('FREE_PRACTICE')

  const searchParams = useLocalSearchParams<{ phoneme?: string; action?: string }>()
  const { playUrl, playPronunciation } = useImperativeAudioPlayer()

  const { data: ipaSymbols = [], isLoading, refetch: refetchIpaSymbols } = useIpaSymbolsQuery()
  const { data: masteryData, refetch: refetchMastery } = usePhonemeMasteryQuery(userId)

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([
        refetchIpaSymbols(),
        userId ? refetchMastery() : Promise.resolve(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [refetchIpaSymbols, userId, refetchMastery])

  useEffect(() => {
    if (searchParams.phoneme && searchParams.action === 'practice') {
      if (!userId) {
        showToast({ type: 'info', message: t('errors.unauthorized') })
        router.push('/(auth)/login')
        return
      }
      const cleanP = searchParams.phoneme.trim().replace(/^\/+|\/+$/g, '')
      setPracticePhoneme(cleanP)
      setPracticeMode('TARGETED')
      setPracticeModalVisible(true)
    }
  }, [searchParams, t, userId])

  const vowels = ipaSymbols.filter((s) => s.symbol_type === 'VOWEL')
  const diphthongs = ipaSymbols.filter((s) => s.symbol_type === 'DIPHTHONG')
  const consonants = ipaSymbols.filter((s) => s.symbol_type === 'CONSONANT')

  const handlePlayIpaSound = useCallback(
    (symbol: BackendIpaSymbol) => {
      const symbolId = symbol.id || symbol._id || symbol.symbol
      const playKey = `ipa-${symbolId}`
      setPlayingKey(playKey)

      const rawUrl: string | null | undefined =
        selectedAccent === 'us'
          ? (typeof symbol.audio_url_us === 'string' ? symbol.audio_url_us : symbol.audio_url)
          : (typeof symbol.audio_url_uk === 'string' ? symbol.audio_url_uk : symbol.audio_url)

      void playPronunciation({ word: symbol.example_word, accent: selectedAccent, audioUrl: rawUrl })

      setTimeout(() => {
        setPlayingKey((curr) => (curr === playKey ? null : curr))
      }, 1000)
    },
    [selectedAccent, playPronunciation]
  )

  const handlePlayExampleSound = useCallback(
    (symbol: BackendIpaSymbol) => {
      const symbolId = symbol.id || symbol._id || symbol.symbol
      const playKey = `ex-${symbolId}`
      setPlayingKey(playKey)

      const rawUrl: string | null | undefined =
        selectedAccent === 'us'
          ? (typeof symbol.example_audio_url_us === 'string' ? symbol.example_audio_url_us : symbol.example_audio_url)
          : (typeof symbol.example_audio_url_uk === 'string' ? symbol.example_audio_url_uk : symbol.example_audio_url)

      void playPronunciation({ word: symbol.example_word, accent: selectedAccent, audioUrl: rawUrl })

      setTimeout(() => {
        setPlayingKey((curr) => (curr === playKey ? null : curr))
      }, 1000)
    },
    [selectedAccent, playPronunciation]
  )

  const handleStartTargetedPractice = (phoneme: string) => {
    if (!userId) {
      showToast({ type: 'info', message: t('errors.unauthorized') })
      router.push('/(auth)/login')
      return
    }
    const clean = phoneme.trim().replace(/^\/+|\/+$/g, '')
    setPracticePhoneme(clean)
    setPracticeMode('TARGETED')
    setPracticeModalVisible(true)
  }

  const handleStartAdaptivePractice = () => {
    if (!userId) {
      showToast({ type: 'info', message: t('errors.unauthorized') })
      router.push('/(auth)/login')
      return
    }
    setPracticePhoneme(undefined)
    setPracticeMode('FREE_PRACTICE')
    setPracticeModalVisible(true)
  }

  const handleOpenDetailModal = (item: BackendIpaSymbol) => {
    setSelectedPhonemeItem(item)
    setDetailModalVisible(true)
  }

  const getSkillData = (symbol: string) => {
    const cleanSym = symbol.replace(/^\/+|\/+$/g, '')
    return (
      masteryData?.phoneme_skills?.[`/${cleanSym}/`] ||
      masteryData?.phoneme_skills?.[cleanSym] ||
      masteryData?.phoneme_skills?.[symbol]
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">
            {t('ipa.chartTitle')}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('ipa.chartDesc')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleStartAdaptivePractice}
          className="px-3 py-1.5 rounded-xl bg-primary flex-row items-center gap-1.5 shadow-xs"
          activeOpacity={0.85}
        >
          <Sparkles size={13} color="#ffffff" />
          <Text className="text-xs font-black text-white">
            {t('ipa.practice')}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center justify-between px-4 py-2 bg-surface border-b border-border/50">
        <Text className="text-xs font-bold text-textSecondary">
          {t('ipa.accentVoice')}
        </Text>
        <View className="flex-row items-center bg-surfaceSubtle rounded-xl p-1 border border-border/60">
          <TouchableOpacity
            onPress={() => setSelectedAccent('us')}
            className={`px-3 py-1 rounded-lg ${
              selectedAccent === 'us' ? 'bg-primary' : 'bg-transparent'
            }`}
            activeOpacity={0.8}
          >
            <Text
              className={`text-xs font-bold ${
                selectedAccent === 'us' ? 'text-white' : 'text-textTertiary'
              }`}
            >
              {t('ipa.accentUs')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setSelectedAccent('uk')}
            className={`px-3 py-1 rounded-lg ${
              selectedAccent === 'uk' ? 'bg-primary' : 'bg-transparent'
            }`}
            activeOpacity={0.8}
          >
            <Text
              className={`text-xs font-bold ${
                selectedAccent === 'uk' ? 'text-white' : 'text-textTertiary'
              }`}
            >
              {t('ipa.accentUk')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="flex-1 bg-background">
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">
            {t('ipa.loadingChart')}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          <PracticeDailyLimitNotice skill="IPA" />
          
          {masteryData?.top_chronic_phonemes && masteryData.top_chronic_phonemes.length > 0 && (
            <View className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-3.5 mb-4 shadow-2xs">
              <View className="flex-row items-center gap-2 mb-2">
                <AlertTriangle size={16} color="#f97316" />
                <Text className="text-xs font-black text-orange-900 flex-1">
                  {t('ipa.chronicErrorsFromAi')}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-2 mb-3">
                {masteryData.top_chronic_phonemes.slice(0, 4).map((p, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleStartTargetedPractice(p.expected_phoneme)}
                    className="flex-row items-center gap-1 bg-surface py-1 px-2.5 rounded-lg border border-border"
                    activeOpacity={0.8}
                  >
                    <Text className="font-mono text-xs font-bold text-textPrimary">
                      {p.expected_phoneme}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">➔</Text>
                    <Text className="font-mono text-xs font-bold text-error">
                      {p.actual_phoneme}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity
                onPress={() =>
                  handleStartTargetedPractice(
                    masteryData.top_chronic_phonemes[0]?.expected_phoneme
                  )
                }
                className="bg-primary py-2 px-3 rounded-xl flex-row items-center justify-center gap-1.5 shadow-xs"
                activeOpacity={0.85}
              >
                <Target size={13} color="#ffffff" />
                <Text className="text-xs font-black text-white">
                  {t('ipa.practiceWeakSounds')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-primary" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {t('ipa.monophthongs', { count: vowels.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {vowels.map((item) => {
                const skill = getSkillData(item.symbol)
                return (
                  <IpaCard
                    key={item.id || item._id || item.symbol}
                    item={item}
                    selectedAccent={selectedAccent}
                    playingKey={playingKey}
                    masteryScore={skill?.mastery_score || 0}
                    topSubstitution={skill?.top_substitution}
                    
                    onPlayIpa={handlePlayIpaSound}
                    onPlayExample={handlePlayExampleSound}
                    onOpenTargetedPractice={handleStartTargetedPractice}
                    onOpenDetailModal={handleOpenDetailModal}
                  />
                )
              })}
            </View>
          </View>

          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-sky-500" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {t('ipa.diphthongs', { count: diphthongs.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {diphthongs.map((item) => {
                const skill = getSkillData(item.symbol)
                return (
                  <IpaCard
                    key={item.id || item._id || item.symbol}
                    item={item}
                    selectedAccent={selectedAccent}
                    playingKey={playingKey}
                    masteryScore={skill?.mastery_score || 0}
                    topSubstitution={skill?.top_substitution}
                    
                    onPlayIpa={handlePlayIpaSound}
                    onPlayExample={handlePlayExampleSound}
                    onOpenTargetedPractice={handleStartTargetedPractice}
                    onOpenDetailModal={handleOpenDetailModal}
                  />
                )
              })}
            </View>
          </View>

          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-emerald-500" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {t('ipa.consonants', { count: consonants.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap justify-between">
              {consonants.map((item) => {
                const skill = getSkillData(item.symbol)
                return (
                  <IpaCard
                    key={item.id || item._id || item.symbol}
                    item={item}
                    selectedAccent={selectedAccent}
                    playingKey={playingKey}
                    masteryScore={skill?.mastery_score || 0}
                    topSubstitution={skill?.top_substitution}
                    
                    onPlayIpa={handlePlayIpaSound}
                    onPlayExample={handlePlayExampleSound}
                    onOpenTargetedPractice={handleStartTargetedPractice}
                    onOpenDetailModal={handleOpenDetailModal}
                  />
                )
              })}
            </View>
          </View>
        </ScrollView>
      )}
      </View>

      <PhonemeDetailModal
        visible={detailModalVisible}
        onClose={() => setDetailModalVisible(false)}
        symbolItem={selectedPhonemeItem}
        skillData={selectedPhonemeItem ? getSkillData(selectedPhonemeItem.symbol) : null}
        onPlaySound={() => selectedPhonemeItem && handlePlayIpaSound(selectedPhonemeItem)}
        onStartTargetedPractice={(sym) => {
          setDetailModalVisible(false)
          handleStartTargetedPractice(sym)
        }}
      />

      <IpaPracticeModal
        visible={practiceModalVisible}
        onClose={() => setPracticeModalVisible(false)}
        userId={userId}
        targetPhoneme={practicePhoneme}
        mode={practiceMode}
        onPracticeComplete={() => {
          refetchMastery()
        }}
      />
    </SafeAreaView>
  )
}
