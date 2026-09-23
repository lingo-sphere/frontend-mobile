// Màn hình bảng phiên âm quốc tế IPA 44 âm tương tác phát âm chuẩn trên di động
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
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
      style={[styles.symbolCard, isPlaying && styles.symbolCardPlaying]}
      onPress={() => onPlay(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.symbolText}>/{item.symbol}/</Text>
      <Text style={styles.exampleWord}>{item.example_word}</Text>
      <Text style={styles.exampleIpa}>{item.example_word_ipa}</Text>
      <View style={styles.audioIconWrap}>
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Bảng ký hiệu IPA</Text>
          <Text style={styles.headerSubtitle}>44 âm chuẩn quốc tế</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/practice/speaking')}
          style={styles.headerActionButton}
          activeOpacity={0.7}
        >
          <Mic size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải 44 ký hiệu IPA...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.guideBox}>
            <Text style={styles.guideTitle}>Cách luyện tập phát âm</Text>
            <Text style={styles.guideDesc}>
              Chạm vào bất kỳ ô nào để nghe phát âm mẫu chuẩn xác của từng nguyên âm
              và phụ âm trong tiếng Anh.
            </Text>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: theme.colors.primary }]} />
              <Text style={styles.sectionTitle}>
                1. Nguyên âm đơn (Monophthongs) - {vowels.length} âm
              </Text>
            </View>
            <View style={styles.grid}>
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

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: theme.colors.secondary }]} />
              <Text style={styles.sectionTitle}>
                2. Nguyên âm đôi (Diphthongs) - {diphthongs.length} âm
              </Text>
            </View>
            <View style={styles.grid}>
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

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionDot, { backgroundColor: theme.colors.success }]} />
              <Text style={styles.sectionTitle}>
                3. Phụ âm (Consonants) - {consonants.length} âm
              </Text>
            </View>
            <View style={styles.grid}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  headerActionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  guideBox: {
    backgroundColor: theme.colors.primaryLight,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  guideTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  guideDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  symbolCard: {
    width: '22%',
    flexGrow: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  symbolCardPlaying: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
    transform: [{ scale: 1.05 }],
  },
  symbolText: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.colors.primary,
    fontFamily: 'monospace',
  },
  exampleWord: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginTop: 4,
    textAlign: 'center',
  },
  exampleIpa: {
    fontSize: 10,
    color: theme.colors.textTertiary,
    fontFamily: 'monospace',
    marginTop: 1,
    textAlign: 'center',
  },
  audioIconWrap: {
    marginTop: 4,
  },
})
