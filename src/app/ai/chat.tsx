// Màn hình trò chuyện trực tiếp cùng Gia sư AI Gemini giải thích bài tập và ngữ pháp tiếng Anh
import { useState, useRef, useEffect } from 'react'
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

  const remainingQuota = quotaData?.chat.remaining ?? 20

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={16} color={theme.colors.ai} />
            <Text className="text-base font-bold text-[#0f172a]">Gia sư AI Gemini</Text>
          </View>
          <Text className="text-[11px] text-[#64748b] mt-0.5">Trợ lý ngôn ngữ thông minh 24/7</Text>
        </View>

        <View className="flex-row items-center gap-1 bg-[#f5f3ff] px-2 py-1 rounded-full border border-[#e9d5ff]">
          <Zap size={12} color={theme.colors.ai} />
          <Text className="text-[11px] font-bold text-[#8b5cf6]">{remainingQuota} câu</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerClassName="p-4 pb-6 gap-3"
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg, index) => {
            const isAssistant = msg.role === 'assistant'
            return (
              <View
                key={index}
                className={`flex-row items-end gap-2 ${
                  isAssistant ? 'justify-start' : 'justify-end'
                }`}
              >
                {isAssistant && (
                  <View className="w-7 h-7 rounded-full bg-[#8b5cf6] items-center justify-center">
                    <Bot size={16} color="#ffffff" />
                  </View>
                )}

                <View
                  className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl ${
                    isAssistant
                      ? 'bg-white border border-[#e2e8f0] rounded-bl'
                      : 'bg-[#059669] rounded-br'
                  }`}
                >
                  <Text
                    className={`text-sm leading-5 ${
                      isAssistant ? 'text-[#0f172a]' : 'text-white'
                    }`}
                  >
                    {msg.content}
                  </Text>
                </View>

                {!isAssistant && (
                  <View className="w-7 h-7 rounded-full bg-[#059669] items-center justify-center">
                    <User size={16} color="#ffffff" />
                  </View>
                )}
              </View>
            )
          })}

          {chatMutation.isPending && (
            <View className="flex-row items-end gap-2 justify-start">
              <View className="w-7 h-7 rounded-full bg-[#8b5cf6] items-center justify-center">
                <Bot size={16} color="#ffffff" />
              </View>
              <View className="max-w-[80%] px-3.5 py-2.5 rounded-2xl bg-white border border-[#e2e8f0] rounded-bl flex-row items-center gap-2">
                <ActivityIndicator size="small" color={theme.colors.ai} />
                <Text className="text-xs text-[#64748b] italic">Gemini AI đang soạn câu trả lời...</Text>
              </View>
            </View>
          )}

          {errorMessage && (
            <View className="flex-row items-center gap-2 bg-[#fef2f2] p-2.5 rounded-lg border border-[#fecaca]">
              <AlertCircle size={16} color={theme.colors.error} />
              <Text className="flex-1 text-xs text-[#ef4444]">{errorMessage}</Text>
              <TouchableOpacity
                onPress={() => handleSendMessage(messages[messages.length - 1]?.content)}
                className="flex-row items-center gap-1 px-2 py-1 rounded bg-[#fee2e2]"
              >
                <RefreshCw size={12} color={theme.colors.error} />
                <Text className="text-[11px] font-bold text-[#ef4444]">Thử lại</Text>
              </TouchableOpacity>
            </View>
          )}

          {messages.length <= 1 && (
            <View className="mt-5 p-4 bg-white rounded-2xl border border-[#e2e8f0]">
              <Text className="text-[13px] font-bold text-[#0f172a] mb-2.5">Gợi ý câu hỏi bắt đầu:</Text>
              <View className="flex-row flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <TouchableOpacity
                    key={idx}
                    className="bg-[#f5f3ff] px-3 py-2 rounded-full border border-[#e9d5ff]"
                    onPress={() => handleSendMessage(prompt)}
                    activeOpacity={0.8}
                  >
                    <Text className="text-xs text-[#8b5cf6] font-semibold">{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        <View className="flex-row items-center px-4 py-2.5 bg-white border-t border-[#e2e8f0] gap-2">
          <TextInput
            className="flex-1 min-h-[40px] max-h-[100px] bg-[#f8fafc] rounded-full px-4 py-2 text-sm text-[#0f172a] border border-[#e2e8f0]"
            multiline
            placeholder="Hỏi Gia sư AI bất cứ điều gì về tiếng Anh..."
            placeholderTextColor={theme.colors.textTertiary}
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity
            className={`w-10 h-10 rounded-full bg-[#8b5cf6] items-center justify-center ${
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
