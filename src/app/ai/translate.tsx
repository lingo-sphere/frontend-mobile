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
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">Dịch Thuật Song Ngữ AI</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Phân tích ngữ cảnh & trích xuất từ vựng</Text>
        </View>
        {isPremium ? (
          <View className="flex-row items-center bg-[#eab308] px-2 py-1 rounded-lg gap-1">
            <Crown size={12} color="#ffffff" />
            <Text className="text-[11px] font-extrabold text-white">PRO</Text>
          </View>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <ScrollView contentContainerClassName="p-4 gap-3.5">
        <View className="flex-row items-center bg-white rounded-2xl p-2 border border-[#e2e8f0]">
          <View className="flex-1 items-center py-2">
            <Text className="text-sm font-bold text-[#0f172a]">
              {sourceLang === 'en' ? '🇬🇧 Tiếng Anh' : '🇻🇳 Tiếng Việt'}
            </Text>
          </View>

          <TouchableOpacity
            className="w-9 h-9 rounded-full bg-[#ecfdf5] items-center justify-center"
            onPress={handleSwapLanguages}
            activeOpacity={0.7}
          >
            <ArrowLeftRight size={18} color={theme.colors.primary} />
          </TouchableOpacity>

          <View className="flex-1 items-center py-2">
            <Text className="text-sm font-bold text-[#0f172a]">
              {targetLang === 'en' ? '🇬🇧 Tiếng Anh' : '🇻🇳 Tiếng Việt'}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2">
          {TONES.map((t) => (
            <TouchableOpacity
              key={t.id}
              className={`flex-1 py-1.5 rounded-lg border items-center ${
                selectedTone === t.id
                  ? 'bg-[#059669] border-[#059669]'
                  : 'bg-white border-[#e2e8f0]'
              }`}
              onPress={() => setSelectedTone(t.id)}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-semibold ${
                  selectedTone === t.id ? 'text-white font-bold' : 'text-[#64748b]'
                }`}
              >
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View className="bg-white rounded-2xl p-3.5 border border-[#e2e8f0] gap-2.5">
          <TextInput
            className="h-[120px] text-[15px] text-[#0f172a] leading-[22px]"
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

          <View className="flex-row justify-between items-center pt-2.5 border-t border-[#f1f5f9]">
            <Text className="text-xs text-[#94a3b8]">{sourceText.length} ký tự</Text>
            <TouchableOpacity
              className={`flex-row items-center bg-[#059669] px-4 py-2.5 rounded-lg ${
                (!sourceText.trim() || isLoading) ? 'opacity-50' : ''
              }`}
              onPress={handleTranslate}
              disabled={!sourceText.trim() || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Sparkles size={16} color="#FFF" className="mr-1.5" />
                  <Text className="text-white text-[13px] font-bold">Dịch bằng AI</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {result ? (
          <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] gap-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-[13px] font-bold text-[#94a3b8] uppercase">Bản dịch AI</Text>
              <TouchableOpacity
                className="flex-row items-center bg-[#ecfdf5] px-2.5 py-1 rounded-lg gap-1"
                onPress={() => handlePlayAudio(result.translated_text)}
                activeOpacity={0.7}
              >
                <Volume2 size={16} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-[#059669]">Nghe</Text>
              </TouchableOpacity>
            </View>

            <Text className="text-base font-semibold text-[#0f172a] leading-6">{result.translated_text}</Text>

            {result.context_explanation ? (
              <View className="bg-[#ecfdf5] rounded-xl p-3 gap-1">
                <View className="flex-row items-center gap-1.5">
                  <Lightbulb size={16} color={theme.colors.primary} />
                  <Text className="text-[13px] font-bold text-[#059669]">Giải thích ngữ cảnh</Text>
                </View>
                <Text className="text-[13px] text-[#64748b] leading-[18px]">{result.context_explanation}</Text>
              </View>
            ) : null}

            {result.key_vocabulary && result.key_vocabulary.length > 0 ? (
              <View className="bg-[#fffbeb] rounded-xl p-3 gap-2">
                <View className="flex-row items-center gap-1.5">
                  <BookOpen size={16} color="#d97706" />
                  <Text className="text-[13px] font-bold text-[#d97706]">
                    Từ vựng quan trọng trích xuất
                  </Text>
                </View>
                <View className="gap-2">
                  {result.key_vocabulary.map((v, idx) => (
                    <View key={idx} className="bg-white p-2 rounded-lg border border-[#fde68a]">
                      <View className="flex-row justify-between items-center">
                        <Text className="text-sm font-bold text-[#0f172a]">{v.word}</Text>
                        {v.part_of_speech ? (
                          <View className="bg-[#ecfdf5] px-1.5 py-0.5 rounded">
                            <Text className="text-[10px] font-bold text-[#059669]">{v.part_of_speech}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="text-xs text-[#64748b] mt-0.5">{v.meaning}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {result.grammar_notes && result.grammar_notes.length > 0 ? (
              <View className="gap-1">
                <Text className="text-[13px] font-bold text-[#0f172a]">Ghi chú ngữ pháp:</Text>
                {result.grammar_notes.map((note, idx) => (
                  <Text key={idx} className="text-xs text-[#64748b] leading-[18px]">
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
