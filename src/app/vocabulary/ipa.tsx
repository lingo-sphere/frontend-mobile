// Màn hình bảng phiên âm quốc tế IPA 44 âm tương tác phát âm chuẩn trên di động
import { useState, useEffect, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  Volume2,
  Sparkles,
  Target,
  Info,
  AlertTriangle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useIpaSymbolsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import { usePhonemeMasteryQuery } from '@/features/practice/hooks/use.pronunciation.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type { BackendIpaSymbol } from '@/features/vocabulary/services/vocabulary.service'
import { resolveAudioUrl } from '@/lib/media.utils'
import { PhonemeDetailModal } from '@/features/practice/components/phoneme-detail-modal'
import { IpaPracticeModal } from '@/features/practice/components/ipa-practice-modal'

interface IpaCardProps {
  item: BackendIpaSymbol
  selectedAccent: 'us' | 'uk'
  playingKey: string | null
  masteryScore: number
  topSubstitution?: string
  isVietnamese: boolean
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
  isVietnamese,
  onPlayIpa,
  onPlayExample,
  onOpenTargetedPractice,
  onOpenDetailModal,
}: IpaCardProps) {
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
      {/* 1. Nửa trên: Bấm nghe âm IPA */}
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
            {isVietnamese ? 'âm IPA' : 'Sound'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* 2. Nửa giữa: Bấm nghe từ ví dụ */}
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

      {/* 3. Nửa dưới: Mastery & Hành động */}
      <View className="mt-2.5 pt-2 border-t border-border/60">
        <View className="flex-row items-center justify-between mb-1">
          <Text
            className="text-[10px] font-black"
            style={{ color: getMasteryColor(masteryScore) }}
          >
            {masteryScore > 0 ? `${masteryScore}%` : isVietnamese ? 'Chưa luyện' : '0%'}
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

        {/* Thanh tiến độ mini */}
        <View className="h-1 bg-background rounded-full overflow-hidden">
          <View
            className="h-full rounded-full"
            style={{
              width: `${Math.max(masteryScore, 4)}%`,
              backgroundColor: getMasteryColor(masteryScore),
            }}
          />
        </View>

        {/* Cảnh báo lỗi thay thế thường gặp */}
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
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const user = useAuthStore((s) => s.user)
  const userId = user?.user_id || (user as any)?.id || ''

  const [selectedAccent, setSelectedAccent] = useState<'us' | 'uk'>('us')
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  // Modals state
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedPhonemeItem, setSelectedPhonemeItem] = useState<BackendIpaSymbol | null>(null)
  const [practiceModalVisible, setPracticeModalVisible] = useState(false)
  const [practicePhoneme, setPracticePhoneme] = useState<string | undefined>(undefined)
  const [practiceMode, setPracticeMode] = useState<'TARGETED' | 'FREE_PRACTICE'>('FREE_PRACTICE')

  const searchParams = useLocalSearchParams<{ phoneme?: string; action?: string }>()
  const player = useAudioPlayer(audioUrl)

  const { data: ipaSymbols = [], isLoading } = useIpaSymbolsQuery()
  const { data: masteryData, refetch: refetchMastery } = usePhonemeMasteryQuery(userId)

  // Tự động mở bài tập nếu có query param từ router
  useEffect(() => {
    if (searchParams.phoneme && searchParams.action === 'practice') {
      const cleanP = searchParams.phoneme.trim().replace(/^\/+|\/+$/g, '')
      setPracticePhoneme(cleanP)
      setPracticeMode('TARGETED')
      setPracticeModalVisible(true)
    }
  }, [searchParams])

  const vowels = ipaSymbols.filter((s) => s.symbol_type === 'VOWEL')
  const diphthongs = ipaSymbols.filter((s) => s.symbol_type === 'DIPHTHONG')
  const consonants = ipaSymbols.filter((s) => s.symbol_type === 'CONSONANT')

  // Phát âm ký hiệu IPA
  const handlePlayIpaSound = useCallback(
    (symbol: BackendIpaSymbol) => {
      const symbolId = symbol.id || symbol._id || symbol.symbol
      const playKey = `ipa-${symbolId}`
      setPlayingKey(playKey)

      const rawUrl: string | null =
        selectedAccent === 'us'
          ? (typeof (symbol as any).audio_url_us === 'string' ? (symbol as any).audio_url_us : symbol.audio_url)
          : (typeof (symbol as any).audio_url_uk === 'string' ? (symbol as any).audio_url_uk : symbol.audio_url)

      if (rawUrl) {
        const resolved = resolveAudioUrl(rawUrl)
        if (resolved) {
          setAudioUrl(resolved)
          try {
            player.replace(resolved)
            player.play()
          } catch (e) {
            console.warn('Audio play error:', e)
          }
        }
      }

      setTimeout(() => {
        setPlayingKey((curr) => (curr === playKey ? null : curr))
      }, 1000)
    },
    [selectedAccent, player]
  )

  // Phát từ ví dụ
  const handlePlayExampleSound = useCallback(
    (symbol: BackendIpaSymbol) => {
      const symbolId = symbol.id || symbol._id || symbol.symbol
      const playKey = `ex-${symbolId}`
      setPlayingKey(playKey)

      const rawUrl: string | null =
        selectedAccent === 'us'
          ? (typeof (symbol as any).example_audio_url_us === 'string' ? (symbol as any).example_audio_url_us : symbol.example_audio_url)
          : (typeof (symbol as any).example_audio_url_uk === 'string' ? (symbol as any).example_audio_url_uk : symbol.example_audio_url)

      if (rawUrl) {
        const resolved = resolveAudioUrl(rawUrl)
        if (resolved) {
          setAudioUrl(resolved)
          try {
            player.replace(resolved)
            player.play()
          } catch (e) {
            console.warn('Audio play error:', e)
          }
        }
      }

      setTimeout(() => {
        setPlayingKey((curr) => (curr === playKey ? null : curr))
      }, 1000)
    },
    [selectedAccent, player]
  )

  // Mở modal bài tập
  const handleStartTargetedPractice = (phoneme: string) => {
    const clean = phoneme.trim().replace(/^\/+|\/+$/g, '')
    setPracticePhoneme(clean)
    setPracticeMode('TARGETED')
    setPracticeModalVisible(true)
  }

  const handleStartAdaptivePractice = () => {
    setPracticePhoneme(undefined)
    setPracticeMode('FREE_PRACTICE')
    setPracticeModalVisible(true)
  }

  // Mở modal chi tiết
  const handleOpenDetailModal = (item: BackendIpaSymbol) => {
    setSelectedPhonemeItem(item)
    setDetailModalVisible(true)
  }

  // Helper lấy mastery data cho 1 âm vị
  const getSkillData = (symbol: string) => {
    const cleanSym = symbol.replace(/^\/+|\/+$/g, '')
    return (
      masteryData?.phoneme_skills?.[`/${cleanSym}/`] ||
      masteryData?.phoneme_skills?.[cleanSym] ||
      masteryData?.phoneme_skills?.[symbol]
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* App Header */}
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
            {isVietnamese ? 'Bảng phiên âm IPA (44 âm)' : 'IPA Phonetic Chart'}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {isVietnamese ? 'Làm chủ ngữ âm & khắc phục lỗi Speaking' : 'Master English sounds'}
          </Text>
        </View>

        {/* Nút Luyện tập thích ứng */}
        <TouchableOpacity
          onPress={handleStartAdaptivePractice}
          className="px-3 py-1.5 rounded-xl bg-primary flex-row items-center gap-1.5 shadow-xs"
          activeOpacity={0.85}
        >
          <Sparkles size={13} color="#ffffff" />
          <Text className="text-xs font-black text-white">
            {isVietnamese ? 'Luyện tập' : 'Practice'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Thanh Toggle Accent en-US / en-UK */}
      <View className="flex-row items-center justify-between px-4 py-2 bg-surface border-b border-border/50">
        <Text className="text-xs font-bold text-textSecondary">
          {isVietnamese ? 'Chuẩn giọng phát âm:' : 'Accent Voice:'}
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
              en-US (Mỹ)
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
              en-UK (Anh)
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">
            {isVietnamese ? 'Đang tải dữ liệu 44 âm IPA...' : 'Loading IPA Chart...'}
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Banner Cảnh báo lỗi phát âm mãn tính từ Speaking */}
          {masteryData?.top_chronic_phonemes && masteryData.top_chronic_phonemes.length > 0 && (
            <View className="bg-orange-500/10 border border-orange-500/30 rounded-2xl p-3.5 mb-4 shadow-2xs">
              <View className="flex-row items-center gap-2 mb-2">
                <AlertTriangle size={16} color="#f97316" />
                <Text className="text-xs font-black text-orange-900 flex-1">
                  {isVietnamese
                    ? 'Phát hiện lỗi lặp lại từ bài Speaking AI:'
                    : 'Chronic Errors from Speaking AI:'}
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
                className="bg-orange-600 py-2 px-3 rounded-xl flex-row items-center justify-center gap-1.5 shadow-xs"
                activeOpacity={0.85}
              >
                <Target size={13} color="#ffffff" />
                <Text className="text-xs font-black text-white">
                  {isVietnamese ? 'Khắc phục ngay các âm này' : 'Practice Weak Sounds Now'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* 1. Nhóm Nguyên âm đơn (Monophthongs) */}
          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-primary" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {isVietnamese ? `Nguyên âm đơn (${vowels.length} âm)` : `Monophthongs (${vowels.length})`}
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
                    isVietnamese={isVietnamese}
                    onPlayIpa={handlePlayIpaSound}
                    onPlayExample={handlePlayExampleSound}
                    onOpenTargetedPractice={handleStartTargetedPractice}
                    onOpenDetailModal={handleOpenDetailModal}
                  />
                )
              })}
            </View>
          </View>

          {/* 2. Nhóm Nguyên âm đôi (Diphthongs) */}
          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-sky-500" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {isVietnamese ? `Nguyên âm đôi (${diphthongs.length} âm)` : `Diphthongs (${diphthongs.length})`}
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
                    isVietnamese={isVietnamese}
                    onPlayIpa={handlePlayIpaSound}
                    onPlayExample={handlePlayExampleSound}
                    onOpenTargetedPractice={handleStartTargetedPractice}
                    onOpenDetailModal={handleOpenDetailModal}
                  />
                )
              })}
            </View>
          </View>

          {/* 3. Nhóm Phụ âm (Consonants) */}
          <View className="mb-5">
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-2 h-4 rounded-full bg-emerald-500" />
              <Text className="text-sm font-black text-textPrimary uppercase tracking-wide">
                {isVietnamese ? `Phụ âm (${consonants.length} âm)` : `Consonants (${consonants.length})`}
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
                    isVietnamese={isVietnamese}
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

      {/* Modal chi tiết năng lực âm vị (Phoneme Detail Modal) */}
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

      {/* Modal bài tập luyện tập IPA tương tác (Practice Modal) */}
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
