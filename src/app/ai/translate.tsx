// Màn hình Dịch thuật đa ngữ cảnh thông minh bằng Gemini AI trích xuất từ vựng và ngữ pháp
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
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
import { showAlert } from '@/components/ui/feedback/feedback.service'

export default function AiTranslationScreen() {
  const { t } = useTranslation()
  const tones = useMemo(() => [
    { id: 'standard', label: t('aiScreen.toneStandard') },
    { id: 'formal', label: t('aiScreen.toneFormal') },
    { id: 'academic', label: t('aiScreen.toneAcademic') },
    { id: 'casual', label: t('aiScreen.toneCasual') },
  ], [t])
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
      showAlert({
        title: t('aiScreen.translateErrorTitle'),
        message: t('aiScreen.translateErrorMsg'),
        type: 'error',
      })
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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('aiScreen.translateTitle')}</Text>
          <Text className="text-xs text-textSecondary font-medium">{t('aiScreen.translateSubtitle')}</Text>
        </View>
        {isPremium ? (
          <View className="flex-row items-center bg-warningSoft px-2.5 py-1 rounded-xl border border-warning/30 gap-1">
            <Crown size={12} color={theme.colors.warning} />
            <Text className="text-[11px] font-black text-warning">PRO</Text>
          </View>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center bg-surface rounded-2xl p-2.5 border border-primary/10 shadow-sm">
          <View className="flex-1 items-center py-2">
            <Text className="text-sm font-bold text-textPrimary">
              {sourceLang === 'en' ? t('aiScreen.langEn') : t('aiScreen.langVi')}
            </Text>
          </View>

          <TouchableOpacity
            className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center border border-primary/20 shadow-sm"
            onPress={handleSwapLanguages}
            activeOpacity={0.7}
          >
            <ArrowLeftRight size={18} color={theme.colors.primary} />
          </TouchableOpacity>

          <View className="flex-1 items-center py-2">
            <Text className="text-sm font-bold text-textPrimary">
              {targetLang === 'en' ? t('aiScreen.langEn') : t('aiScreen.langVi')}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2">
          {tones.map((item) => {
            const isSelected = selectedTone === item.id
            return (
              <TouchableOpacity
                key={item.id}
                className={`flex-1 py-2 rounded-2xl border items-center transition-all ${
                  isSelected
                    ? 'bg-primary border-primary shadow-sm'
                    : 'bg-surface border-primary/10'
                }`}
                onPress={() => setSelectedTone(item.id)}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-xs ${
                    isSelected ? 'text-white font-bold' : 'text-textSecondary font-semibold'
                  }`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-primary/10 gap-3 shadow-sm">
          <TextInput
            className="h-[120px] text-sm text-textPrimary leading-relaxed"
            multiline
            placeholder={t('aiScreen.sourceTextPlaceholder')}
            placeholderTextColor={theme.colors.textDisabled}
            value={sourceText}
            onChangeText={setSourceText}
            textAlignVertical="top"
          />

          <View className="flex-row justify-between items-center pt-3 border-t border-primary/10">
            <Text className="text-xs text-textSecondary font-medium">{t('aiScreen.charactersCount', { count: sourceText.length })}</Text>
            <TouchableOpacity
              className={`flex-row items-center bg-primary px-5 py-2.5 rounded-2xl shadow-sm ${
                (!sourceText.trim() || isLoading) ? 'opacity-50' : ''
              }`}
              onPress={handleTranslate}
              disabled={!sourceText.trim() || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={theme.colors.white} />
              ) : (
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={16} color={theme.colors.white} />
                  <Text className="text-white text-xs font-bold">{t('common.translate', { defaultValue: 'Translate' })}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {result ? (
          <View className="bg-surface rounded-3xl p-5 border border-primary/10 gap-4 shadow-sm">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold text-textSecondary uppercase tracking-wider">{t('aiScreen.aiTranslationHeader')}</Text>
              <TouchableOpacity
                className="flex-row items-center bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20 gap-1.5"
                onPress={() => handlePlayAudio(result.translated_text)}
                activeOpacity={0.7}
              >
                <Volume2 size={16} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-primary">{t('aiScreen.listen')}</Text>
              </TouchableOpacity>
            </View>

            <Text className="text-base font-bold text-textPrimary leading-relaxed">{result.translated_text}</Text>

            {result.context_explanation ? (
              <View className="bg-primarySoft/60 rounded-2xl p-3.5 gap-1.5 border border-primary/15">
                <View className="flex-row items-center gap-1.5">
                  <Lightbulb size={16} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">{t('aiScreen.contextExplanation')}</Text>
                </View>
                <Text className="text-xs text-textPrimary leading-relaxed">{result.context_explanation}</Text>
              </View>
            ) : null}

            {result.key_vocabulary && result.key_vocabulary.length > 0 ? (
              <View className="bg-warningSoft/50 rounded-2xl p-3.5 gap-2.5 border border-warning/30">
                <View className="flex-row items-center gap-1.5">
                  <BookOpen size={16} color={theme.colors.warning} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {t('aiScreen.keyVocabExtracted')}
                  </Text>
                </View>
                <View className="gap-2">
                  {result.key_vocabulary.map((v, idx) => (
                    <View key={idx} className="bg-surface p-2.5 rounded-xl border border-warning/20">
                      <View className="flex-row justify-between items-center">
                        <Text className="text-sm font-bold text-textPrimary">{v.word}</Text>
                        {v.part_of_speech ? (
                          <View className="bg-primarySoft px-2 py-0.5 rounded-md">
                            <Text className="text-[10px] font-bold text-primary">{v.part_of_speech}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text className="text-xs text-textSecondary mt-0.5">{v.meaning}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            {result.grammar_notes && result.grammar_notes.length > 0 ? (
              <View className="gap-1.5">
                <Text className="text-xs font-bold text-textPrimary">{t('aiScreen.grammarNotes')}</Text>
                {result.grammar_notes.map((note, idx) => (
                  <Text key={idx} className="text-xs text-textSecondary leading-relaxed">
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
