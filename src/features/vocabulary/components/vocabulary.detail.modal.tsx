// Modal xem chi tiết mục từ vựng đồng bộ hoàn toàn hợp đồng dữ liệu và trải nghiệm với Web.
import { useEffect, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  LogIn,
  Star,
  Volume2,
} from 'lucide-react-native'
import { AppModal } from '@/components/ui/modal/app.modal'
import { useTheme } from '@/contexts/theme.context'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import {
  vocabularyService,
  type LexicalItemDetail,
} from '@/features/vocabulary/services/vocabulary.service'
import {
  getMeaningPresentation,
  normalizeIpaPronunciation,
} from '@/features/vocabulary/lib/meaning.presentation'

interface VocabularyDetailModalProps {
  visible: boolean
  wordId: string | null
  userId?: string
  onClose: () => void
  onSavedChange?: (wordId: string, hasAnySaved: boolean) => void
}

export function VocabularyDetailModal({
  visible,
  wordId,
  userId,
  onClose,
  onSavedChange,
}: VocabularyDetailModalProps) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const queryClient = useQueryClient()
  const isEn = i18n.language.startsWith('en')
  const { playPronunciation, stop } = useImperativeAudioPlayer()

  const [detail, setDetail] = useState<LexicalItemDetail | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [savedIndices, setSavedIndices] = useState<Set<number>>(new Set())
  const [togglingIndex, setTogglingIndex] = useState<number | null>(null)
  const [playingAccent, setPlayingAccent] = useState<'us' | 'uk' | null>(null)

  useEffect(() => {
    if (!visible || !wordId) {
      stop()
      setDetail(null)
      setSavedIndices(new Set())
      setLoadError(false)
      setPlayingAccent(null)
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
      stop()
    }
  }, [visible, wordId, userId, stop])

  const wordText = detail?.word ?? ''
  const ipaText = normalizeIpaPronunciation(detail?.pronunciation, detail?.word)
  const cefrText = detail?.cefr_level ?? ''
  const lexicalType = detail?.lexical_type ?? ''
  const meanings = detail?.meanings ?? []

  const handlePlayAudio = async (accent: 'us' | 'uk') => {
    if (!detail || !wordText) return
    const existingUrl =
      accent === 'uk' ? detail.audio_url_uk : detail.audio_url_us

    const generateAudio = async (): Promise<string | undefined> => {
      const generated = await vocabularyService.autoGenerateAudio({
        lexical_item_id: detail._id || detail.id || wordId || undefined,
        word: wordText,
        accent,
        cefr_level: cefrText || 'B1',
      })
      const newUrl =
        accent === 'uk' ? generated.audio_url_uk : generated.audio_url_us
      if (newUrl) {
        setDetail((prev) =>
          prev
            ? {
                ...prev,
                audio_url_us:
                  generated.audio_url_us || prev.audio_url_us,
                audio_url_uk:
                  generated.audio_url_uk || prev.audio_url_uk,
              }
            : prev,
        )
      }
      return newUrl
    }

    setPlayingAccent(accent)
    try {
      if (existingUrl) {
        await playPronunciation({
          word: wordText,
          accent,
          audioUrl: existingUrl,
          onMissingAudio: generateAudio,
        })
      } else {
        const newUrl = await generateAudio()
        await playPronunciation({ word: wordText, accent, audioUrl: newUrl })
      }
    } catch {
      await playPronunciation({ word: wordText, accent })
    } finally {
      setPlayingAccent(null)
    }
  }

  const handleToggleSaveMeaning = async (meaningIndex: number) => {
    if (!userId || !wordId || !detail) {
      showToast({
        title: t('auth.login'),
        message: t('vocabExtra.loginToSave'),
        type: 'info',
      })
      return
    }

    const lexicalItemId = detail._id || detail.id || wordId
    const currentlySaved = savedIndices.has(meaningIndex)
    setTogglingIndex(meaningIndex)
    try {
      if (currentlySaved) {
        await vocabularyService.unsaveVocabulary(
          userId,
          lexicalItemId,
          meaningIndex,
        )
      } else {
        await vocabularyService.saveVocabulary(
          userId,
          lexicalItemId,
          meaningIndex,
        )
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
      void queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      void queryClient.invalidateQueries({
        queryKey: ['vocabulary', 'saved', 'summary', userId],
      })
      showToast({
        type: 'success',
        title: wordText,
        message: currentlySaved
          ? isEn
            ? `Unsaved meaning #${meaningIndex + 1}`
            : `Đã bỏ lưu nghĩa #${meaningIndex + 1}`
          : isEn
            ? `Saved meaning #${meaningIndex + 1}`
            : `Đã lưu nghĩa #${meaningIndex + 1}`,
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

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={wordText || t('vocabExtra.lookupDetailTitle')}
      subtitle={ipaText ? `/${ipaText}/` : undefined}
      maxWidth={480}
    >
      {isLoading ? (
        <View className="py-12 items-center justify-center">
          <ActivityIndicator size="large" color={colors.primary} />
          <Text className="text-xs text-textSecondary mt-2">
            {t('vocabExtra.lookingUpDict')}
          </Text>
        </View>
      ) : loadError || !detail ? (
        <View className="py-10 items-center justify-center gap-2">
          <BookOpen size={36} color={colors.textTertiary} />
          <Text className="text-xs font-semibold text-textSecondary text-center">
            {t('vocabExtra.lookupFailed')}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={{ maxHeight: 460 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="flex-row flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-border/70">
            <View className="flex-row flex-wrap items-center gap-2">
              {cefrText ? (
                <View className="bg-primarySoft px-2.5 py-1 rounded-full border border-primary/20">
                  <Text className="text-[11px] font-black text-primary">
                    {cefrText}
                  </Text>
                </View>
              ) : null}
              {lexicalType ? (
                <View className="bg-surfaceSubtle px-2.5 py-1 rounded-full border border-border">
                  <Text className="text-[11px] font-bold text-textSecondary">
                    {lexicalType}
                  </Text>
                </View>
              ) : null}
              <Text className="text-xs text-textTertiary font-medium">
                {t('vocabExtra.meaningCountLabel', { count: meanings.length })}
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              {(['us', 'uk'] as const).map((accent) => {
                const busy = playingAccent === accent
                return (
                  <TouchableOpacity
                    key={accent}
                    onPress={() => void handlePlayAudio(accent)}
                    disabled={busy}
                    className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                      busy
                        ? 'bg-primary border-primary'
                        : 'bg-primarySoft border-primary/20'
                    }`}
                    activeOpacity={0.75}
                  >
                    {busy ? (
                      <ActivityIndicator
                        size="small"
                        color={colors.primaryForeground}
                      />
                    ) : (
                      <Volume2 size={14} color={colors.primary} />
                    )}
                    <Text
                      className={`text-[11px] font-black ${
                        busy ? 'text-primaryForeground' : 'text-primary'
                      }`}
                    >
                      {accent === 'us' ? 'en-US' : 'en-UK'}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          {ipaText ? (
            <View className="rounded-xl bg-surfaceSubtle border border-border/60 px-3.5 py-2.5 mb-3">
              <Text className="font-mono text-base font-semibold text-primary">
                /{ipaText}/
              </Text>
            </View>
          ) : null}

          {meanings.length === 0 ? (
            <View className="py-10 items-center justify-center gap-2">
              <BookOpen size={36} color={colors.textTertiary} />
              <Text className="text-xs text-textSecondary">
                {isEn
                  ? 'No meanings found for this word'
                  : 'Không tìm thấy nghĩa của từ này'}
              </Text>
            </View>
          ) : (
            <View className="gap-3 pb-2">
              {meanings.map((meaning, idx) => {
                const isSaved = savedIndices.has(idx)
                const isToggling = togglingIndex === idx
                const presentation = getMeaningPresentation(
                  meaning,
                  idx === 0 ? detail.usage_patterns : [],
                )
                const examples = (meaning.examples ?? []).filter((ex) =>
                  Boolean(ex.sentence_en?.trim()),
                )
                const synonyms = meaning.synonyms ?? []
                const antonyms = meaning.antonyms ?? []

                return (
                  <View
                    key={idx}
                    className={`rounded-2xl p-3.5 border ${
                      meaning.is_primary
                        ? 'bg-primarySoft/35 border-primary/35'
                        : 'bg-surfaceSubtle border-border/70'
                    }`}
                  >
                    <View className="flex-row items-start justify-between gap-2 mb-2">
                      <View className="flex-row flex-wrap items-center gap-1.5 flex-1">
                        {meaning.part_of_speech ? (
                          <View className="bg-primarySoft px-2.5 py-0.5 rounded-full border border-primary/20">
                            <Text className="text-[11px] font-extrabold text-primary">
                              {meaning.part_of_speech}
                            </Text>
                          </View>
                        ) : null}
                        {meaning.cefr_level ? (
                          <View className="bg-surface px-2 py-0.5 rounded-full border border-border">
                            <Text className="text-[10px] font-bold text-textSecondary">
                              {meaning.cefr_level}
                            </Text>
                          </View>
                        ) : null}
                        {meaning.is_primary ? (
                          <View className="flex-row items-center gap-1 bg-warningSoft px-2 py-0.5 rounded-full">
                            <Star size={10} color={colors.warning} />
                            <Text className="text-[10px] font-bold text-warning">
                              {isEn ? 'Primary' : 'Nghĩa chính'}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {userId ? (
                        <TouchableOpacity
                          onPress={() => void handleToggleSaveMeaning(idx)}
                          disabled={isToggling}
                          className={`flex-row items-center gap-1 px-2.5 py-1.5 rounded-full border ${
                            isSaved
                              ? 'bg-primary border-primary'
                              : 'bg-surface border-border'
                          }`}
                          activeOpacity={0.75}
                        >
                          {isToggling ? (
                            <ActivityIndicator
                              size="small"
                              color={
                                isSaved
                                  ? colors.primaryForeground
                                  : colors.primary
                              }
                            />
                          ) : isSaved ? (
                            <BookmarkCheck
                              size={13}
                              color={colors.primaryForeground}
                            />
                          ) : (
                            <Bookmark size={13} color={colors.primary} />
                          )}
                          <Text
                            className={`text-[11px] font-bold ${
                              isSaved
                                ? 'text-primaryForeground'
                                : 'text-textSecondary'
                            }`}
                          >
                            {isSaved
                              ? isEn
                                ? 'Saved'
                                : 'Đã lưu'
                              : isEn
                                ? 'Save'
                                : 'Lưu'}
                          </Text>
                        </TouchableOpacity>
                      ) : (
                        <View className="flex-row items-center gap-1 bg-surface px-2.5 py-1 rounded-full border border-border">
                          <LogIn size={12} color={colors.textTertiary} />
                          <Text className="text-[10px] font-semibold text-textTertiary">
                            {isEn ? 'Login' : 'Đăng nhập'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {presentation.definition ? (
                      <Text className="text-sm font-bold text-textPrimary leading-5">
                        {presentation.definition}
                      </Text>
                    ) : null}

                    {presentation.english ? (
                      <Text className="text-xs text-textSecondary mt-1 leading-5">
                        {presentation.english}
                      </Text>
                    ) : null}

                    {presentation.patterns.length > 0 ? (
                      <View className="mt-2.5 gap-0.5">
                        <Text className="text-[11px] font-bold text-textTertiary">
                          {isEn ? 'Usage:' : 'Cấu trúc:'}
                        </Text>
                        <Text className="text-xs text-textSecondary leading-5">
                          {presentation.patterns.join('; ')}
                        </Text>
                      </View>
                    ) : null}

                    {synonyms.length > 0 || antonyms.length > 0 ? (
                      <View className="mt-2.5 gap-2">
                        {synonyms.length > 0 ? (
                          <View className="gap-1">
                            <Text className="text-[11px] font-bold text-textTertiary">
                              {isEn ? 'Synonyms:' : 'Đồng nghĩa:'}
                            </Text>
                            <View className="flex-row flex-wrap gap-1.5">
                              {synonyms.slice(0, 5).map((syn, synIdx) => (
                                <View
                                  key={synIdx}
                                  className="bg-primarySoft px-2 py-0.5 rounded-md"
                                >
                                  <Text className="text-[11px] font-semibold text-primary">
                                    {syn}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        ) : null}
                        {antonyms.length > 0 ? (
                          <View className="gap-1">
                            <Text className="text-[11px] font-bold text-textTertiary">
                              {isEn ? 'Antonyms:' : 'Trái nghĩa:'}
                            </Text>
                            <View className="flex-row flex-wrap gap-1.5">
                              {antonyms.slice(0, 5).map((ant, antIdx) => (
                                <View
                                  key={antIdx}
                                  className="bg-errorSoft px-2 py-0.5 rounded-md"
                                >
                                  <Text className="text-[11px] font-semibold text-error">
                                    {ant}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          </View>
                        ) : null}
                      </View>
                    ) : null}

                    {examples.length > 0 ? (
                      <View className="mt-3 gap-1.5">
                        <Text className="text-[11px] font-bold text-textTertiary">
                          {isEn ? 'Examples:' : 'Ví dụ:'}
                        </Text>
                        {examples.slice(0, 2).map((ex, exIdx) => (
                          <View
                            key={exIdx}
                            className="bg-surface rounded-xl px-3 py-2 border-l-4 border-primary/60"
                          >
                            <Text className="text-xs italic text-textPrimary leading-5">
                              &quot;{ex.sentence_en}&quot;
                            </Text>
                            {ex.sentence_vi ? (
                              <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
                                {ex.sentence_vi}
                              </Text>
                            ) : null}
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </View>
          )}
        </ScrollView>
      )}
    </AppModal>
  )
}
