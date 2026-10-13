// Màn hình bảng phiên âm quốc tế IPA 44 âm tương tác phát âm chuẩn trên di động
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
import { ArrowLeft, Volume2, Mic, Sparkles } from 'lucide-react-native'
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
      className={`w-[22%] flex-grow bg-surface rounded-2xl py-3 px-1.5 items-center border shadow-sm ${
        isPlaying ? 'border-primary bg-primarySoft/80 scale-105' : 'border-border/80'
      }`}
      onPress={() => onPlay(item)}
      activeOpacity={0.7}
    >
      <Text className="text-base font-black text-primary font-mono">/{item.symbol}/</Text>
      <Text className="text-xs font-bold text-textPrimary mt-1 text-center" numberOfLines={1}>
        {item.example_word}
      </Text>
      <Text className="text-[10px] text-textTertiary font-mono mt-0.5 text-center" numberOfLines={1}>
        {item.example_word_ipa}
      </Text>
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
  const { t } = useTranslation()
  const { data: ipaSymbols = [], isLoading } = useIpaSymbolsQuery()
  const [playingId, setPlayingId] = useState<string | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  const player = useAudioPlayer(audioUrl)

  const vowels = ipaSymbols.filter((s) => s.symbol_type === 'VOWEL')
  const diphthongs = ipaSymbols.filter((s) => s.symbol_type === 'DIPHTHONG')
  const consonants = ipaSymbols.filter((s) => s.symbol_type === 'CONSONANT')

  const handlePlaySound = (symbol: BackendIpaSymbol) => {
    const soundKey = symbol.id || symbol._id || symbol.symbol || null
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
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">{t('vocabExtra.ipaTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('vocabExtra.ipaSubtitle')}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/practice/speaking')}
          className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
          activeOpacity={0.7}
        >
          <Mic size={16} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">{t('vocabExtra.loadingIpa')}</Text>
        </View>
      ) : (
        <ScrollView contentContainerClassName="p-4 gap-4 pb-10" showsVerticalScrollIndicator={false}>
          <View className="bg-primarySoft/60 p-3.5 rounded-2xl border border-primary/20 flex-row items-start gap-2.5">
            <Sparkles size={16} color={theme.colors.primary} className="mt-0.5" />
            <View className="flex-1">
              <Text className="text-xs font-bold text-primary">{t('vocabExtra.ipaMethodTitle')}</Text>
              <Text className="text-xs text-textSecondary mt-1 leading-5">
                {t('vocabExtra.ipaMethodDesc')}
              </Text>
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-primary" />
              <Text className="text-xs font-black text-textPrimary uppercase tracking-wide">
                {t('vocabExtra.monophthongs', { count: vowels.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {vowels.map((item, idx) => {
                const itemKey = item.id || item._id || item.symbol || String(idx)
                return (
                  <IpaCard
                    key={itemKey}
                    item={item}
                    isPlaying={Boolean(playingId && playingId === itemKey)}
                    onPlay={handlePlaySound}
                  />
                )
              })}
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-sky-500" />
              <Text className="text-xs font-black text-textPrimary uppercase tracking-wide">
                {t('vocabExtra.diphthongs', { count: diphthongs.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {diphthongs.map((item, idx) => {
                const itemKey = item.id || item._id || item.symbol || String(idx)
                return (
                  <IpaCard
                    key={itemKey}
                    item={item}
                    isPlaying={Boolean(playingId && playingId === itemKey)}
                    onPlay={handlePlaySound}
                  />
                )
              })}
            </View>
          </View>

          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <View className="w-2 h-2 rounded-full bg-emerald-500" />
              <Text className="text-xs font-black text-textPrimary uppercase tracking-wide">
                {t('vocabExtra.consonants', { count: consonants.length })}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {consonants.map((item, idx) => {
                const itemKey = item.id || item._id || item.symbol || String(idx)
                return (
                  <IpaCard
                    key={itemKey}
                    item={item}
                    isPlaying={Boolean(playingId && playingId === itemKey)}
                    onPlay={handlePlaySound}
                  />
                )
              })}
            </View>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  )
}
