// Modal xem chi tiết mục từ vựng: phát âm US/UK (kèm auto-generate), nghĩa, ví dụ, đồng/trái nghĩa và lưu từng nghĩa vào Sổ tay
import { useEffect, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { Volume2, Bookmark } from 'lucide-react-native'
import { AppModal } from '@/components/ui/modal/app.modal'
import { theme } from '@/styles/theme'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { showToast } from '@/components/ui/feedback/feedback.service'
import {
  vocabularyService,
  type LexicalItemDetail,
} from '@/features/vocabulary/services/vocabulary.service'

interface VocabularyDetailModalProps {
  visible: boolean
  wordId: string | null
  userId?: string
  onClose: () => void
  onSavedChange?: (wordId: string, hasAnySaved: boolean) => void
}

interface NormalizedMeaning {
  index: number
  partOfSpeech: string
  definition: string
  examples: Array<{ en: string; vi: string }>
  synonyms: string[]
  antonyms: string[]
  patterns: string[]
}

function normalizeMeanings(detail: LexicalItemDetail): NormalizedMeaning[] {
  if (Array.isArray(detail.meanings) && detail.meanings.length > 0) {
    return detail.meanings.map((m, index) => ({
      index,
      partOfSpeech: m.part_of_speech || m.pos || '',
      definition: m.meaning_vi || m.definition || '',
      examples: Array.isArray(m.examples)
        ? m.examples.map((ex) => ({ en: ex.en || ex.e || '', vi: ex.vi || ex.v || '' })).filter((ex) => ex.en)
        : [],
      synonyms: Array.isArray(m.synonyms) ? m.synonyms : [],
      antonyms: Array.isArray(m.antonyms) ? m.antonyms : [],
      patterns: Array.isArray(m.usage_patterns) ? m.usage_patterns : [],
    }))
  }

  if (Array.isArray(detail.m) && detail.m.length > 0) {
    return detail.m.map((m, index) => ({
      index,
      partOfSpeech: m.p || '',
      definition: m.d || '',
      examples: Array.isArray(m.ex)
        ? m.ex.map((ex) => ({ en: ex.e || '', vi: ex.v || '' })).filter((ex) => ex.en)
        : [],
      synonyms: Array.isArray(m.syn) ? m.syn : [],
      antonyms: Array.isArray(m.ant) ? m.ant : [],
      patterns: Array.isArray(m.pat) ? m.pat : [],
    }))
  }

  return []
}

export function VocabularyDetailModal({
  visible,
  wordId,
  userId,
  onClose,
  onSavedChange,
}: VocabularyDetailModalProps) {
  const { t, i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const { playPronunciation } = useImperativeAudioPlayer()

  const [detail, setDetail] = useState<LexicalItemDetail | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [savedIndices, setSavedIndices] = useState<Set<number>>(new Set())
  const [togglingIndex, setTogglingIndex] = useState<number | null>(null)
  const [audioLoadingAccent, setAudioLoadingAccent] = useState<'us' | 'uk' | null>(null)

  useEffect(() => {
    if (!visible || !wordId) {
      setDetail(null)
      setSavedIndices(new Set())
      setLoadError(false)
      return
    }

    let cancelled = false
    setIsLoading(true)
    setLoadError(false)

    Promise.all([
      vocabularyService.getLexicalItemById(wordId),
      userId
        ? vocabularyService.getSavedMeaningIndices(userId, wordId).catch(() => [])
        : Promise.resolve([] as number[]),
    ])
      .then(([item, indices]) => {
        if (cancelled) return
        setDetail(item)
        setSavedIndices(new Set(indices))
      })
      .catch(() => {
        if (!cancelled) setLoadError(true)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [visible, wordId, userId])

  const wordText = detail?.word || detail?.w || ''
  const ipaText = detail?.ipa || detail?.p || ''
  const cefrText = detail?.cefr_level || detail?.cefr || detail?.l || ''
  const audioUs = detail?.audio_url_us || detail?.us
  const audioUk = detail?.audio_url_uk || detail?.uk

  const handlePlayAudio = async (accent: 'us' | 'uk') => {
    if (!wordText) return
    const existingUrl = accent === 'uk' ? audioUk : audioUs

    const generateAudio = async (): Promise<string | undefined> => {
      const generated = await vocabularyService.autoGenerateAudio({
        lexical_item_id: detail?._id || detail?.id || wordId || undefined,
        word: wordText,
        accent,
        cefr_level: cefrText || 'B1',
      })
      const newUrl = accent === 'uk' ? generated.audio_url_uk : generated.audio_url_us
      if (newUrl) {
        setDetail((prev) =>
          prev
            ? {
                ...prev,
                audio_url_us: accent === 'us' ? newUrl : prev.audio_url_us,
                audio_url_uk: accent === 'uk' ? newUrl : prev.audio_url_uk,
              }
            : prev,
        )
      }
      return newUrl
    }

    if (existingUrl) {
      await playPronunciation({
        word: wordText,
        accent,
        audioUrl: existingUrl,
        onMissingAudio: generateAudio,
      })
      return
    }

    setAudioLoadingAccent(accent)
    try {
      const newUrl = await generateAudio()
      await playPronunciation({ word: wordText, accent, audioUrl: newUrl })
    } catch {
      await playPronunciation({ word: wordText, accent })
    } finally {
      setAudioLoadingAccent(null)
    }
  }

  const handleToggleSaveMeaning = async (meaningIndex: number) => {
    if (!userId || !wordId) {
      showToast({
        title: t('auth.login'),
        message: t('vocabExtra.loginToSave'),
        type: 'info',
      })
      return
    }

    const currentlySaved = savedIndices.has(meaningIndex)
    setTogglingIndex(meaningIndex)
    try {
      if (currentlySaved) {
        await vocabularyService.unsaveVocabulary(userId, wordId, meaningIndex)
      } else {
        await vocabularyService.saveVocabulary(userId, wordId, meaningIndex)
      }
      setSavedIndices((prev) => {
        const next = new Set(prev)
        if (currentlySaved) {
          next.delete(meaningIndex)
        } else {
          next.add(meaningIndex)
        }
        onSavedChange?.(wordId, next.size > 0)
        return next
      })
    } catch {
      showToast({
        title: t('common.error'),
        message: t('vocabExtra.cannotUpdateSaveStatus'),
        type: 'error',
      })
    } finally {
      setTogglingIndex(null)
    }
  }

  const meanings = detail ? normalizeMeanings(detail) : []

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={wordText || t('vocabExtra.lookupDetailTitle')}
      subtitle={ipaText ? `/${ipaText}/` : undefined}
      maxWidth={460}
    >
      {isLoading ? (
        <View className="py-10 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs text-textSecondary mt-2">
            {t('vocabExtra.lookingUpDict')}
          </Text>
        </View>
      ) : loadError || !detail ? (
        <View className="py-8 items-center justify-center">
          <Text className="text-xs font-semibold text-textSecondary text-center">
            {t('vocabExtra.lookupFailed')}
          </Text>
        </View>
      ) : (
        <ScrollView style={{ maxHeight: 440 }} showsVerticalScrollIndicator={false}>
          <View className="flex-row flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-border/70">
            <View className="flex-row items-center gap-2">
              {cefrText ? (
                <View className="bg-successSoft px-2.5 py-1 rounded-lg border border-success/20">
                  <Text className="text-[11px] font-black text-success">{cefrText}</Text>
                </View>
              ) : null}
              <Text className="text-xs text-textTertiary font-medium">
                {t('vocabExtra.meaningCountLabel', { count: meanings.length })}
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              {(['us', 'uk'] as const).map((accent) => {
                const busy = audioLoadingAccent === accent
                return (
                  <TouchableOpacity
                    key={accent}
                    onPress={() => void handlePlayAudio(accent)}
                    disabled={busy}
                    className="flex-row items-center gap-1 bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20"
                    activeOpacity={0.75}
                  >
                    {busy ? (
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                    ) : (
                      <Volume2 size={14} color={theme.colors.primary} />
                    )}
                    <Text className="text-[11px] font-black text-primary uppercase">{accent}</Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          <View className="gap-3">
            {meanings.map((m) => {
              const isSaved = savedIndices.has(m.index)
              const isToggling = togglingIndex === m.index

              return (
                <View
                  key={m.index}
                  className="bg-surfaceSubtle rounded-2xl p-3.5 border border-border/70"
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                      {m.partOfSpeech ? (
                        <View className="self-start bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20 mb-1.5">
                          <Text className="text-[10px] font-extrabold text-primary">
                            {m.partOfSpeech}
                          </Text>
                        </View>
                      ) : null}
                      <Text className="text-sm font-bold text-textPrimary leading-5">
                        {m.definition}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => void handleToggleSaveMeaning(m.index)}
                      disabled={isToggling}
                      className={`w-9 h-9 rounded-xl items-center justify-center border ${
                        isSaved ? 'bg-primary border-primary' : 'bg-surface border-border'
                      }`}
                      activeOpacity={0.75}
                    >
                      {isToggling ? (
                        <ActivityIndicator
                          size="small"
                          color={isSaved ? '#ffffff' : theme.colors.primary}
                        />
                      ) : (
                        <Bookmark
                          size={15}
                          color={isSaved ? '#ffffff' : theme.colors.primary}
                          fill={isSaved ? '#ffffff' : 'transparent'}
                        />
                      )}
                    </TouchableOpacity>
                  </View>

                  {m.examples.length > 0 ? (
                    <View className="mt-2.5 bg-surface rounded-xl p-2.5 border border-border/60 gap-1.5">
                      {m.examples.slice(0, 3).map((ex, idx) => (
                        <View key={idx}>
                          <Text className="text-xs italic text-textPrimary leading-4">"{ex.en}"</Text>
                          {ex.vi ? (
                            <Text className="text-[11px] text-textTertiary mt-0.5">{ex.vi}</Text>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {m.synonyms.length > 0 || m.antonyms.length > 0 || m.patterns.length > 0 ? (
                    <View className="mt-2.5 gap-1">
                      {m.synonyms.length > 0 ? (
                        <Text className="text-[11px] text-textSecondary">
                          <Text className="font-bold text-textPrimary">
                            {isEn ? 'Synonyms: ' : 'Đồng nghĩa: '}
                          </Text>
                          {m.synonyms.join(', ')}
                        </Text>
                      ) : null}
                      {m.antonyms.length > 0 ? (
                        <Text className="text-[11px] text-textSecondary">
                          <Text className="font-bold text-textPrimary">
                            {isEn ? 'Antonyms: ' : 'Trái nghĩa: '}
                          </Text>
                          {m.antonyms.join(', ')}
                        </Text>
                      ) : null}
                      {m.patterns.length > 0 ? (
                        <Text className="text-[11px] text-textSecondary">
                          <Text className="font-bold text-textPrimary">
                            {isEn ? 'Usage: ' : 'Cấu trúc: '}
                          </Text>
                          {m.patterns.join(' • ')}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              )
            })}
          </View>
        </ScrollView>
      )}
    </AppModal>
  )
}
