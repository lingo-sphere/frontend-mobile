// Màn hình trò chuyện trực tiếp cùng Gia sư AI Gemini giải thích bài tập và ngữ pháp tiếng Anh
import { useState, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Sparkles,
  Send,
  Bot,
  User,
  AlertCircle,
  RefreshCw,
  Zap,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAiQuotaQuery, useAiChatMutation } from '@/features/ai-learning/hooks/use.ai.query'
import type { AiChatMessage } from '@/features/ai-learning/services/ai.service'

const SUGGESTED_PROMPTS = [
  'Giải thích câu hỏi ngữ pháp TOEIC',
  'Sửa lỗi bài viết tiếng Anh',
  'Mẹo thi TOEIC Listening Part 3 & 4',
  'Cách phân biệt Among và Between',
]

export default function AiTutorChatScreen() {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Xin chào! Mình là Gia sư AI Gemini của LingoSphere. Bạn đang gặp thắc mắc về ngữ pháp, từ vựng hay muốn mình giải thích chi tiết câu hỏi bài thi nào?',
    },
  ])
  const [inputText, setInputText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const scrollViewRef = useRef<ScrollView>(null)

  const { data: quotaData } = useAiQuotaQuery()
  const chatMutation = useAiChatMutation()

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true })
  }, [messages, chatMutation.isPending])

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim()
    if (!text || chatMutation.isPending) return

    setErrorMessage(null)
    const userMsg: AiChatMessage = { role: 'user', content: text }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInputText('')

    const historyForApi = updatedMessages.slice(1, -1)

    chatMutation.mutate(
      { message: text, history: historyForApi },
      {
        onSuccess: (data) => {
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: data.response || 'Mình đã nhận được câu hỏi nhưng chưa có phản hồi.',
            },
          ])
        },
        onError: (err) => {
          setErrorMessage(err.message || 'Không thể kết nối đến Gia sư AI. Vui lòng thử lại.')
        },
      }
    )
  }

  const remainingQuota = quotaData?.chat.remaining ?? 5

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-primary/10">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={16} color={theme.colors.ai} />
            <Text className="text-base font-bold text-textPrimary">{t('aiScreen.tutorTitle')}</Text>
          </View>
          <Text className="text-[11px] text-textSecondary font-medium mt-0.5">{t('aiScreen.tutorSubtitle')}</Text>
        </View>

        <View className="flex-row items-center gap-1.5 bg-primarySoft px-3 py-1.5 rounded-full border border-primary/20">
          <Zap size={12} color={theme.colors.primary} />
          <Text className="text-xs font-bold text-primary">{t('aiScreen.quotaRemaining', { count: remainingQuota })}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerClassName="p-4 pb-6 gap-3.5"
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg, index) => {
            const isAssistant = msg.role === 'assistant'
            return (
              <View
                key={index}
                className={`flex-row items-end gap-2.5 ${
                  isAssistant ? 'justify-start' : 'justify-end'
                }`}
              >
                {isAssistant && (
                  <View className="w-8 h-8 rounded-full bg-ai/15 items-center justify-center border border-ai/20">
                    <Bot size={16} color={theme.colors.ai} />
                  </View>
                )}

                <View
                  className={`max-w-[80%] px-4 py-3 rounded-2xl shadow-sm ${
                    isAssistant
                      ? 'bg-surface border border-primary/10 rounded-bl-sm'
                      : 'bg-primary rounded-br-sm'
                  }`}
                >
                  <Text
                    className={`text-sm leading-relaxed ${
                      isAssistant ? 'text-textPrimary' : 'text-white font-medium'
                    }`}
                  >
                    {msg.content}
                  </Text>
                </View>

                {!isAssistant && (
                  <View className="w-8 h-8 rounded-full bg-primary items-center justify-center">
                    <User size={16} color="#ffffff" />
                  </View>
                )}
              </View>
            )
          })}

          {chatMutation.isPending && (
            <View className="flex-row items-end gap-2.5 justify-start">
              <View className="w-8 h-8 rounded-full bg-ai/15 items-center justify-center border border-ai/20">
                <Bot size={16} color={theme.colors.ai} />
              </View>
              <View className="max-w-[80%] px-4 py-3 rounded-2xl bg-surface border border-primary/10 rounded-bl-sm flex-row items-center gap-2 shadow-sm">
                <ActivityIndicator size="small" color={theme.colors.ai} />
                <Text className="text-xs text-textSecondary italic">{t('aiScreen.translating')}</Text>
              </View>
            </View>
          )}

          {errorMessage && (
            <View className="flex-row items-center gap-2 bg-error/10 p-3 rounded-2xl border border-error/20">
              <AlertCircle size={16} color={theme.colors.error} />
              <Text className="flex-1 text-xs text-error font-medium">{errorMessage}</Text>
              <TouchableOpacity
                onPress={() => handleSendMessage(messages[messages.length - 1]?.content)}
                className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-error/20"
              >
                <RefreshCw size={12} color={theme.colors.error} />
                <Text className="text-[11px] font-bold text-error">Thử lại</Text>
              </TouchableOpacity>
            </View>
          )}

          {messages.length <= 1 && (
            <View className="mt-4 p-4 bg-surface rounded-3xl border border-primary/10 shadow-sm">
              <Text className="text-xs font-bold text-textPrimary mb-3">Gợi ý câu hỏi bắt đầu:</Text>
              <View className="flex-row flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <TouchableOpacity
                    key={idx}
                    className="bg-primarySoft px-3.5 py-2 rounded-full border border-primary/20"
                    onPress={() => handleSendMessage(prompt)}
                    activeOpacity={0.8}
                  >
                    <Text className="text-xs text-primary font-bold">{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        <View className="flex-row items-center px-4 py-3 bg-surface border-t border-primary/10 gap-2.5">
          <TextInput
            className="flex-1 min-h-[44px] max-h-[100px] bg-surfaceSubtle rounded-2xl px-4 py-2.5 text-sm text-textPrimary border border-primary/15"
            multiline
            placeholder={t('aiScreen.inputPlaceholder')}
            placeholderTextColor={theme.colors.textDisabled}
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity
            className={`w-11 h-11 rounded-2xl bg-ai items-center justify-center shadow-sm ${
              (!inputText.trim() || chatMutation.isPending) ? 'opacity-40' : ''
            }`}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || chatMutation.isPending}
            activeOpacity={0.85}
          >
            <Send size={18} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
