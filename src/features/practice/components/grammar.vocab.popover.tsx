/**
 * @file grammar-vocab-popover.tsx
 * @description Component tra từ nhanh 1-chạm (Quick Vocab Popover) tích hợp trong bài tập ngữ pháp trên Mobile
 */

import { useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Search, X, Volume2, Bookmark, BookmarkCheck } from 'lucide-react-native'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { theme } from '@/styles/theme'
import type { TargetVocabularyRef } from '@/features/practice/types/grammar.practice'

interface GrammarVocabPopoverProps {
  vocabularies?: TargetVocabularyRef[]
}

export function GrammarVocabPopover({ vocabularies = [] }: GrammarVocabPopoverProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const [selectedWord, setSelectedWord] = useState<TargetVocabularyRef | null>(null)
  const [savedWords, setSavedWords] = useState<Record<string, boolean>>({})

  const { playPronunciation } = useImperativeAudioPlayer()

  if (!vocabularies || vocabularies.length === 0) {
    return null
  }

  const handlePlayAudio = () => {
    if (!selectedWord) return
    void playPronunciation({
      word: selectedWord.word,
      accent: 'us',
      audioUrl: selectedWord.us_audio,
    })
  }

  const handleSaveWord = (word: string) => {
    setSavedWords((prev) => ({ ...prev, [word]: true }))
  }

  return (
    <View className="mt-3">
      {/* Target Vocab Pills / Chips */}
      <View className="flex-row items-center flex-wrap gap-1.5">
        <Text className="text-[10px] font-black uppercase tracking-wider text-textTertiary mr-1">
          {isVi ? 'Từ vựng liên kết:' : 'Linked vocabulary:'}
        </Text>
        {vocabularies.map((item, idx) => {
          const isSelected = selectedWord?.word === item.word
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => setSelectedWord(isSelected ? null : item)}
              activeOpacity={0.75}
              className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
                isSelected
                  ? 'bg-primary border-primary shadow-sm'
                  : 'bg-primary/10 border-primary/20'
              }`}
            >
              <Search size={11} color={isSelected ? '#ffffff' : theme.colors.primary} />
              <Text
                className={`text-xs font-black ${
                  isSelected ? 'text-white' : 'text-primary'
                }`}
              >
                {item.word}
              </Text>
              {item.pos ? (
                <Text
                  className={`text-[10px] font-bold ${
                    isSelected ? 'text-white/80' : 'text-primary/70'
                  }`}
                >
                  ({item.pos})
                </Text>
              ) : null}
            </TouchableOpacity>
          )
        })}
      </View>

      {/* Popover Card */}
      {selectedWord ? (
        <View className="mt-2.5 rounded-2xl border border-primary/30 bg-surface p-3.5 shadow-md">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 mr-2">
              <View className="flex-row items-center gap-2">
                <Text className="text-base font-black text-textPrimary">
                  {selectedWord.word}
                </Text>
                {selectedWord.pos ? (
                  <View className="bg-primary/10 px-1.5 py-0.5 rounded-md border border-primary/20">
                    <Text className="text-[10px] font-black text-primary uppercase">
                      {selectedWord.pos}
                    </Text>
                  </View>
                ) : null}
              </View>

              {selectedWord.ipa ? (
                <View className="flex-row items-center gap-2 mt-0.5">
                  <Text className="font-mono text-xs text-textSecondary font-medium">
                    /{selectedWord.ipa}/
                  </Text>
                  {selectedWord.us_audio ? (
                    <TouchableOpacity
                      onPress={handlePlayAudio}
                      className="w-6 h-6 rounded-full bg-primary/10 items-center justify-center"
                      activeOpacity={0.7}
                    >
                      <Volume2 size={13} color={theme.colors.primary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>

            <TouchableOpacity
              onPress={() => setSelectedWord(null)}
              className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={14} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Meaning box */}
          <View className="mt-2.5 rounded-xl bg-surfaceSubtle p-2.5 border border-border/60">
            <Text className="text-[9px] font-black uppercase text-textTertiary tracking-wider">
              {isVi ? 'Nghĩa trong câu này:' : 'Meaning in this sentence:'}
            </Text>
            <Text className="text-xs font-bold text-textPrimary mt-0.5">
              {selectedWord.meaning_vi}
            </Text>
          </View>

          {/* Save button */}
          <View className="mt-2.5 pt-2 border-t border-border/40 flex-row items-center justify-between">
            <Text className="text-[10px] text-textTertiary font-medium">
              {isVi ? 'Từ vựng liên kết bài tập' : 'Linked exercise vocabulary'}
            </Text>

            <TouchableOpacity
              onPress={() => handleSaveWord(selectedWord.word)}
              disabled={savedWords[selectedWord.word]}
              className={`flex-row items-center gap-1 px-2.5 py-1 rounded-lg ${
                savedWords[selectedWord.word]
                  ? 'bg-emerald-500/15'
                  : 'bg-primary/10'
              }`}
            >
              {savedWords[selectedWord.word] ? (
                <>
                  <BookmarkCheck size={12} color={theme.colors.success} />
                  <Text className="text-[11px] font-bold text-emerald-700">
                    {isVi ? 'Đã lưu' : 'Saved'}
                  </Text>
                </>
              ) : (
                <>
                  <Bookmark size={12} color={theme.colors.primary} />
                  <Text className="text-[11px] font-bold text-primary">
                    {isVi ? 'Lưu từ này' : 'Save word'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  )
}

