// Bảng tra từ nhanh cho Reading: tra từ điển, nghe phát âm và lưu từ vựng bền vững vào sổ từ.

import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Bookmark, BookmarkCheck, Volume2, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { vocabularyKeys } from '@/features/vocabulary/keys/vocabulary.keys'
import { vocabularyService, type LookupResultItem } from '@/features/vocabulary/services/vocabulary.service'
import { normalizeIpaPronunciation } from '@/features/vocabulary/lib/meaning.presentation'
import { useTheme } from '@/contexts/theme.context'

export function cleanReadingWord(raw: string): string {
  return raw.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').replace(/['’]s$/i, '')
}

export function ReadingWordLookupSheet({
  word,
  onClose,
}: {
  word: string
  onClose: () => void
}) {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.user_id || state.user?.id)
  const { playPronunciation } = useImperativeAudioPlayer()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState<LookupResultItem[]>([])
  const [saved, setSaved] = useState<Record<string, boolean>>({})
  const [saving, setSaving] = useState('')

  const load = useCallback(async () => {
    if (!word) return
    setLoading(true)
    setError('')
    setResults([])
    try {
      const res = await vocabularyService.lookup(word, 4)
      setResults(res.results)
      if (userId) {
        const entries = await Promise.all(
          res.results.map(async (item) => {
            try {
              const indices = await vocabularyService.getSavedMeaningIndices(String(userId), item.id)
              return [item.id, indices.includes(0)] as const
            } catch {
              return [item.id, false] as const
            }
          }),
        )
        setSaved(Object.fromEntries(entries))
      }
    } catch {
      setError(vi ? 'Chưa tra được từ này. Hãy thử lại.' : 'Could not look up this word. Please retry.')
    } finally {
      setLoading(false)
    }
  }, [word, userId, vi])

  useEffect(() => {
    void load()
  }, [load])

  const toggleSave = async (item: LookupResultItem) => {
    if (!userId) {
      setError(vi ? 'Hãy đăng nhập để lưu từ vựng.' : 'Sign in to save vocabulary.')
      return
    }
    setSaving(item.id)
    try {
      if (saved[item.id]) {
        await vocabularyService.unsaveVocabulary(String(userId), item.id, 0)
        setSaved((prev) => ({ ...prev, [item.id]: false }))
      } else {
        await vocabularyService.saveVocabulary(String(userId), item.id, 0)
        setSaved((prev) => ({ ...prev, [item.id]: true }))
      }
      void queryClient.invalidateQueries({ queryKey: vocabularyKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['vocabulary', 'saved', 'summary', String(userId)] })
    } catch {
      setError(vi ? 'Chưa lưu được từ vựng. Hãy thử lại.' : 'Could not save this word. Please retry.')
    } finally {
      setSaving('')
    }
  }

  return (
    <Modal visible={!!word} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={vi ? 'Đóng' : 'Close'}
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <View
          className="bg-surface rounded-t-3xl p-5 gap-3 max-h-[75%]"
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-black text-textPrimary">{word}</Text>
            <TouchableOpacity accessibilityLabel={vi ? 'Đóng' : 'Close'} onPress={onClose}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          {loading ? <ActivityIndicator color={colors.primary} /> : null}
          {error ? (
            <View className="flex-row items-center justify-between bg-errorSoft p-3 rounded-xl">
              <Text className="text-xs text-error flex-1">{error}</Text>
              <TouchableOpacity onPress={() => void load()}>
                <Text className="text-xs font-bold text-error">{vi ? 'Thử lại' : 'Retry'}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          {!loading && !error && results.length === 0 ? (
            <Text className="text-sm text-textSecondary">
              {vi ? 'Không tìm thấy từ này trong từ điển.' : 'No dictionary entry found.'}
            </Text>
          ) : null}
          {results.length > 0 ? (
            <ScrollView
              style={{ maxHeight: 360 }}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 10 }}
            >
              {results.map((item) => (
                <View key={item.id} className="border border-border/70 rounded-2xl p-3 gap-1">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 mr-2">
                      <Text className="text-base font-black text-textPrimary">
                        {item.word}
                        {item.pos.length ? (
                          <Text className="text-xs font-semibold text-textTertiary">
                            {'  '}({item.pos.join(', ')})
                          </Text>
                        ) : null}
                      </Text>
                      {normalizeIpaPronunciation(item.ipa, item.word) ? <Text className="text-xs text-textSecondary font-mono">/{normalizeIpaPronunciation(item.ipa, item.word)}/</Text> : null}
                    </View>
                    <TouchableOpacity
                      accessibilityLabel={vi ? 'Nghe phát âm' : 'Play pronunciation'}
                      onPress={() => void playPronunciation({ word: item.word, accent: 'us' })}
                      className="p-2"
                    >
                      <Volume2 size={18} color={colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityLabel={saved[item.id] ? (vi ? 'Bỏ lưu' : 'Unsave') : vi ? 'Lưu từ' : 'Save word'}
                      disabled={saving === item.id}
                      onPress={() => void toggleSave(item)}
                      className="p-2"
                    >
                      {saved[item.id] ? (
                        <BookmarkCheck size={18} color={colors.success} />
                      ) : (
                        <Bookmark size={18} color={colors.textSecondary} />
                      )}
                    </TouchableOpacity>
                  </View>
                  {item.meaning ? (
                    <Text className="text-sm text-textPrimary leading-5">{item.meaning}</Text>
                  ) : null}
                </View>
              ))}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  )
}
