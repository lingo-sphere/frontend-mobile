// Màn hình bảng phiên âm quốc tế IPA 44 âm tương tác phát âm chuẩn trên di động
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import { ArrowLeft, Volume2, Mic } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useIpaSymbolsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendIpaSymbol } from '@/features/vocabulary/services/vocabulary.service'

function IpaCard({
  item,
  isPlaying,
  onPlay,
}: {
  item: BackendIpaSymbol
  isPlaying: boolean
  onPlay: (item: BackendIpaSymbol) => void
}) {
  return (
    <TouchableOpacity
      className={`w-[22%] flex-grow bg-card rounded-xl py-3 px-1.5 items-center border border-border ${
        isPlaying ? 'border-primary bg-primaryLight scale-105' : ''
      }`}
      onPress={() => onPlay(item)}
      activeOpacity={0.7}
    >
      <Text className="text-lg font-extrabold text-primary font-mono">/{item.symbol}/</Text>
      <Text className="text-xs font-semibold text-textPrimary mt-1 text-center">{item.example_word}</Text>
      <Text className="text-[10px] text-textTertiary font-mono mt-0.5 text-center">{item.example_word_ipa}</Text>
      <View className="mt-1">
        <Volume2
          size={12}
          color={isPlaying ? theme.colors.primary : theme.colors.textTertiary}
        />
      </View>
    </TouchableOpacity>
  )
}

export default function IpaScreen() {
  const { data: ipaSymbols = [], isLoading } = useIpaSymbolsQuery()
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  const player = useAudioPlayer(audioUrl)

  const vowels = ipaSymbols.filter((s) => s.symbol_type === 'VOWEL')
  const diphthongs = ipaSymbols.filter((s) => s.symbol_type === 'DIPHTHONG')
  const consonants = ipaSymbols.filter((s) => s.symbol_type === 'CONSONANT')

  const handlePlaySound = (symbol: BackendIpaSymbol) => {
    const soundKey = symbol._id || symbol.id
    setPlayingId(soundKey)

    const url = symbol.audio_url || symbol.example_audio_url
    if (url) {
      setAudioUrl(url)
      player.replace(url)
      player.play()
    }

    setTimeout(() => {
      setPlayingId(null)
    }, 800)
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-border bg-card">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-textPrimary">Bảng ký hiệu IPA</Text>
          <Text className="text-xs text-textTertiary mt-0.5">44 âm chuẩn quốc tế</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/practice/speaking')}
          className="w-10 h-10 rounded-full bg-primaryLight items-center justify-center"
          activeOpacity={0.7}
        >
          <Mic size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-textSecondary">Đang tải 44 ký hiệu IPA...</Text>
        </View>
      ) : (
        <ScrollView contentContainerClassName="p-4 gap-5">
          <View className="bg-primaryLight p-3.5 rounded-xl border border-border">
            <Text className="text-sm font-bold text-primary">Cách luyện tập phát âm</Text>
            <Text className="text-[13px] text-textSecondary mt-1 leading-[18px]">
              Chạm vào bất kỳ ô nào để nghe phát âm mẫu chuẩn xác của từng nguyên âm
              và phụ âm trong tiếng Anh.
            </Text>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-primary" />
              <Text className="text-[15px] font-bold text-textPrimary">
                1. Nguyên âm đơn (Monophthongs) - {vowels.length} âm
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2.5">
              {vowels.map((item, idx) => (
                <IpaCard
                  key={item._id || item.id || `vowel-${idx}`}
                  item={item}
                  isPlaying={playingId === (item._id || item.id)}
                  onPlay={handlePlaySound}
                />
              ))}
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-info" />
              <Text className="text-[15px] font-bold text-textPrimary">
                2. Nguyên âm đôi (Diphthongs) - {diphthongs.length} âm
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2.5">
              {diphthongs.map((item, idx) => (
                <IpaCard
                  key={item._id || item.id || `diph-${idx}`}
                  item={item}
                  isPlaying={playingId === (item._id || item.id)}
                  onPlay={handlePlaySound}
                />
              ))}
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-success" />
              <Text className="text-[15px] font-bold text-textPrimary">
                3. Phụ âm (Consonants) - {consonants.length} âm
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2.5">
              {consonants.map((item, idx) => (
                <IpaCard
                  key={item._id || item.id || `cons-${idx}`}
                  item={item}
                  isPlaying={playingId === (item._id || item.id)}
                  onPlay={handlePlaySound}
                />
              ))}
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
