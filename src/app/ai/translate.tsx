// Màn hình Dịch thuật đa ngữ cảnh thông minh bằng Gemini AI trích xuất từ vựng và ngữ pháp
import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  Sparkles,
  ArrowLeftRight,
  Volume2,
  BookOpen,
  Lightbulb,
  Copy,
  Crown,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  aiService,
  type TranslationResponse,
} from '@/features/ai-learning/services/ai.service'

const TONES = [
  { id: 'standard', label: 'Tiêu chuẩn' },
  { id: 'formal', label: 'Trang trọng' },
  { id: 'academic', label: 'Học thuật' },
  { id: 'casual', label: 'Thân mật' },
]

export default function AiTranslationScreen() {
  const user = useAuthStore((state) => state.user)
  const isPremium = Boolean(user?.is_premium)

  const [sourceLang, setSourceLang] = useState<'en' | 'vi'>('en')
  const [targetLang, setTargetLang] = useState<'en' | 'vi'>('vi')
  const [selectedTone, setSelectedTone] = useState('standard')
  const [sourceText, setSourceText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [result, setResult] = useState<TranslationResponse | null>(null)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)

  const player = useAudioPlayer(audioUrl)

  const handleSwapLanguages = () => {
    const temp = sourceLang
    setSourceLang(targetLang)
    setTargetLang(temp)
    if (result?.translated_text) {
      setSourceText(result.translated_text)
      setResult(null)
    }
  }

  const handleTranslate = async () => {
    if (!sourceText.trim()) return

    try {
      setIsLoading(true)
      const res = await aiService.translate({
        text: sourceText.trim(),
        source_lang: sourceLang,
        target_lang: targetLang,
        requested_tone: selectedTone,
      })

      if (res) {
        setResult(res)
      }
    } catch {
      Alert.alert(
        'Lỗi dịch thuật',
        'Hệ thống AI đang bận hoặc văn bản quá dài. Vui lòng thử lại sau.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  const handlePlayAudio = (text: string) => {
    if (!text) return
    const langType = targetLang === 'en' ? '2' : '1'
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=${langType}`
    setAudioUrl(url)
    player.replace(url)
    player.play()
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
          <Text style={styles.headerTitle}>Dịch Thuật Song Ngữ AI</Text>
          <Text style={styles.headerSubtitle}>Phân tích ngữ cảnh & trích xuất từ vựng</Text>
        </View>
        {isPremium ? (
          <View style={styles.vipBadge}>
            <Crown size={12} color="#ffffff" />
            <Text style={styles.vipBadgeText}>PRO</Text>
          </View>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.langBar}>
          <View style={styles.langBox}>
            <Text style={styles.langText}>
              {sourceLang === 'en' ? '🇬🇧 Tiếng Anh' : '🇻🇳 Tiếng Việt'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.swapBtn}
            onPress={handleSwapLanguages}
            activeOpacity={0.7}
          >
            <ArrowLeftRight size={18} color={theme.colors.primary} />
          </TouchableOpacity>

          <View style={styles.langBox}>
            <Text style={styles.langText}>
              {targetLang === 'en' ? '🇬🇧 Tiếng Anh' : '🇻🇳 Tiếng Việt'}
            </Text>
          </View>
        </View>

        <View style={styles.tonesRow}>
          {TONES.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[
                styles.toneChip,
                selectedTone === t.id && styles.toneChipActive,
              ]}
              onPress={() => setSelectedTone(t.id)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.toneChipText,
                  selectedTone === t.id && styles.toneChipTextActive,
                ]}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.inputCard}>
          <TextInput
            style={styles.textInput}
            multiline
            placeholder={
              sourceLang === 'en'
                ? 'Enter English text to translate...'
                : 'Nhập văn bản tiếng Việt cần dịch...'
            }
            placeholderTextColor={theme.colors.textTertiary}
            value={sourceText}
            onChangeText={setSourceText}
            textAlignVertical="top"
          />

          <View style={styles.inputFooter}>
            <Text style={styles.charCount}>{sourceText.length} ký tự</Text>
            <TouchableOpacity
              style={[
                styles.translateBtn,
                (!sourceText.trim() || isLoading) && styles.translateBtnDisabled,
              ]}
              onPress={handleTranslate}
              disabled={!sourceText.trim() || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Sparkles size={16} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.translateBtnText}>Dịch bằng AI</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {result ? (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultHeaderTitle}>Bản dịch AI</Text>
              <TouchableOpacity
                style={styles.audioBtn}
                onPress={() => handlePlayAudio(result.translated_text)}
                activeOpacity={0.7}
              >
                <Volume2 size={16} color={theme.colors.primary} />
                <Text style={styles.audioBtnText}>Nghe</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.translatedText}>{result.translated_text}</Text>

            {result.context_explanation ? (
              <View style={styles.contextBox}>
                <View style={styles.boxHeaderRow}>
                  <Lightbulb size={16} color={theme.colors.primary} />
                  <Text style={styles.boxTitle}>Giải thích ngữ cảnh</Text>
                </View>
                <Text style={styles.boxText}>{result.context_explanation}</Text>
              </View>
            ) : null}

            {result.key_vocabulary && result.key_vocabulary.length > 0 ? (
              <View style={styles.vocabSection}>
                <View style={styles.boxHeaderRow}>
                  <BookOpen size={16} color="#d97706" />
                  <Text style={[styles.boxTitle, { color: '#d97706' }]}>
                    Từ vựng quan trọng trích xuất
                  </Text>
                </View>
                <View style={styles.vocabGrid}>
                  {result.key_vocabulary.map((v, idx) => (
                    <View key={idx} style={styles.vocabItem}>
                      <View style={styles.vocabTopRow}>
                        <Text style={styles.vocabWord}>{v.word}</Text>
                        {v.part_of_speech ? (
                          <View style={styles.posBadge}>
                            <Text style={styles.posBadgeText}>{v.part_of_speech}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.vocabMeaning}>{v.meaning}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {result.grammar_notes && result.grammar_notes.length > 0 ? (
              <View style={styles.notesSection}>
                <Text style={styles.notesSectionTitle}>Ghi chú ngữ pháp:</Text>
                {result.grammar_notes.map((note, idx) => (
                  <Text key={idx} style={styles.noteItem}>
                    • {note}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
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
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eab308',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  vipBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFF',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  langBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  langBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  langText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  swapBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tonesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toneChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  toneChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  toneChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  toneChipTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  inputCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 10,
  },
  textInput: {
    height: 120,
    fontSize: 15,
    color: theme.colors.textPrimary,
    lineHeight: 22,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
  },
  charCount: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  translateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  translateBtnDisabled: {
    opacity: 0.5,
  },
  translateBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
  resultCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 12,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resultHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textTertiary,
    textTransform: 'uppercase',
  },
  audioBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  audioBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  translatedText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    lineHeight: 24,
  },
  contextBox: {
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  boxHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boxTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  boxText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  vocabSection: {
    backgroundColor: '#fffbeb',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  vocabGrid: {
    gap: 8,
  },
  vocabItem: {
    backgroundColor: theme.colors.card,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  vocabTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vocabWord: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  posBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  posBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  vocabMeaning: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  notesSection: {
    gap: 4,
  },
  notesSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  noteItem: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
})
