import { ReadingWordLookupSheet } from './reading.word.lookup.sheet'
/**
 * @file grammar-vocab-popover.tsx
 * @description Component tra từ nhanh 1-chạm (Quick Vocab Popover) tích hợp trong bài tập ngữ pháp trên Mobile
 */

import { useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import { Search, X, Volume2, Bookmark } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { useTheme } from '@/contexts/theme.context'
import type { TargetVocabularyRef } from '@/features/practice/types/grammar.practice'

interface GrammarVocabPopoverProps {
  vocabularies?: TargetVocabularyRef[]
}

export function GrammarVocabPopover({ vocabularies = [] }: GrammarVocabPopoverProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const [selectedWord, setSelectedWord] = useState<TargetVocabularyRef | null>(null)
  const [lookupWord, setLookupWord] = useState('')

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

  return (
    <View className="mt-3">
      <ReadingWordLookupSheet word={lookupWord} onClose={() => setLookupWord('')} />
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
              <Search size={11} color={isSelected ? '#ffffff' : colors.primary} />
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

              <View className="flex-row items-center gap-2 mt-1">
                {selectedWord.ipa ? (
                  <Text className="font-mono text-xs text-textSecondary font-medium">
                    /{selectedWord.ipa}/
                  </Text>
                ) : null}
                <TouchableOpacity
                  onPress={handlePlayAudio}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={isVi ? 'Nghe phát âm' : 'Play pronunciation'}
                  className="w-9 h-9 rounded-full bg-primary/10 items-center justify-center"
                  activeOpacity={0.7}
                >
                  <Volume2 size={15} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setSelectedWord(null)}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Đóng' : 'Close'}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={16} color={colors.textSecondary} />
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
              {isVi ? 'Từ vựng liên kết bài tập' : 'Exercise vocabulary'}
            </Text>

            <TouchableOpacity
              onPress={() => setLookupWord(selectedWord.word)}
              className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10"
            >
              <Bookmark size={12} color={colors.primary} />
              <Text className="text-[11px] font-bold text-primary">
                {isVi ? 'Lưu từ này' : 'Save this word'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </View>
  )
}

