// Component BottomSheet tương tác trò chuyện với Gia sư AI Gemini trên ứng dụng di động.
import React, { useState, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import {
  Sparkles,
  Send,
  Bot,
  User,
  AlertCircle,
  RefreshCw,
  Zap,
  Maximize2,
  Minimize2,
} from 'lucide-react-native'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { theme } from '@/styles/theme'
import { MarkdownText } from '@/components/ui/markdown/markdown.text'
import { useAiQuotaQuery, useAiChatMutation } from '@/features/ai-learning/hooks/use.ai.query'
import type { AiChatMessage } from '@/features/ai-learning/services/ai.service'

const SUGGESTED_PROMPTS = [
  'Giải thích câu hỏi ngữ pháp TOEIC',
  'Sửa lỗi bài viết tiếng Anh',
  'Mẹo thi TOEIC Listening Part 3 & 4',
  'Cách phân biệt Among và Between',
]

interface AiChatBottomSheetProps {
  visible: boolean
  onClose: () => void
}

export function AiChatBottomSheet({ visible, onClose }: AiChatBottomSheetProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Xin chào! Mình là Gia sư AI Gemini của LingoSphere. Bạn đang gặp thắc mắc về ngữ pháp, từ vựng hay muốn mình giải thích chi tiết câu hỏi bài thi nào?',
    },
  ])
  const [inputText, setInputText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)
  const scrollViewRef = useRef<ScrollView>(null)

  const { data: quotaData } = useAiQuotaQuery()
  const chatMutation = useAiChatMutation()

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true })
      }, 200)
    }
  }, [visible, messages, chatMutation.isPending])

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
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title="Gia sư AI Gemini"
      subtitle="Trợ lý ngôn ngữ thông minh 24/7"
      heightRatio={isExpanded ? 0.94 : 0.78}
      maxHeightRatio={isExpanded ? 0.96 : 0.85}
      scrollable={false}
      headerRight={
        <TouchableOpacity
          onPress={() => setIsExpanded(!isExpanded)}
          className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={isExpanded ? 'Thu nhỏ' : 'Phóng to'}
        >
          {isExpanded ? (
            <Minimize2 size={15} color={theme.colors.textSecondary} />
          ) : (
            <Maximize2 size={15} color={theme.colors.textSecondary} />
          )}
        </TouchableOpacity>
      }
      footer={
        <View className="flex-row items-center gap-2">
          <TextInput
            className="flex-1 min-h-[42px] max-h-[90px] bg-surfaceSubtle rounded-2xl px-3.5 py-2 text-sm text-textPrimary border border-border"
            multiline
            placeholder="Hỏi Gia sư AI bất cứ điều gì..."
            placeholderTextColor={theme.colors.textDisabled}
            value={inputText}
            onChangeText={setInputText}
            onFocus={() => {
              setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true })
              }, 150)
            }}
          />
          <TouchableOpacity
            className={`w-10 h-10 rounded-2xl bg-ai items-center justify-center shadow-xs ${
              (!inputText.trim() || chatMutation.isPending) ? 'opacity-40' : ''
            }`}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || chatMutation.isPending}
            activeOpacity={0.85}
          >
            <Send size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>
      }
    >
      <View className="flex-1">
        <View className="flex-row items-center justify-between px-4 py-2 bg-surfaceSubtle border-b border-border">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={theme.colors.ai} />
            <Text className="text-xs font-bold text-textPrimary">Hạn mức phản hồi</Text>
          </View>
          <View className="flex-row items-center gap-1 bg-primarySoft px-2.5 py-1 rounded-full border border-primary/20">
            <Zap size={11} color={theme.colors.primary} />
            <Text className="text-[11px] font-bold text-primary">Còn {remainingQuota}/5 câu hôm nay</Text>
          </View>
        </View>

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
                  <View className="w-7 h-7 rounded-full bg-ai/15 items-center justify-center border border-ai/20">
                    <Bot size={14} color={theme.colors.ai} />
                  </View>
                )}

                <View
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl shadow-xs ${
                    isAssistant
                      ? 'bg-surface border border-border rounded-bl-xs'
                      : 'bg-primary rounded-br-xs'
                  }`}
                >
                  {isAssistant ? (
                    <MarkdownText content={msg.content} fontSize={13} baseTextColor="#0f172a" />
                  ) : (
                    <Text className="text-[13px] leading-relaxed text-white font-medium">
                      {msg.content}
                    </Text>
                  )}
                </View>

                {!isAssistant && (
                  <View className="w-7 h-7 rounded-full bg-primary items-center justify-center">
                    <User size={14} color="#ffffff" />
                  </View>
                )}
              </View>
            )
          })}

          {chatMutation.isPending && (
            <View className="flex-row items-end gap-2 justify-start">
              <View className="w-7 h-7 rounded-full bg-ai/15 items-center justify-center border border-ai/20">
                <Bot size={14} color={theme.colors.ai} />
              </View>
              <View className="max-w-[82%] px-3.5 py-2.5 rounded-2xl bg-surface border border-border rounded-bl-xs flex-row items-center gap-2 shadow-xs">
                <ActivityIndicator size="small" color={theme.colors.ai} />
                <Text className="text-xs text-textSecondary italic">Gemini AI đang soạn câu trả lời...</Text>
              </View>
            </View>
          )}

          {errorMessage && (
            <View className="flex-row items-center gap-2 bg-error/10 p-2.5 rounded-xl border border-error/20">
              <AlertCircle size={14} color={theme.colors.error} />
              <Text className="flex-1 text-[11px] text-error font-medium">{errorMessage}</Text>
              <TouchableOpacity
                onPress={() => handleSendMessage(messages[messages.length - 1]?.content)}
                className="flex-row items-center gap-1 px-2 py-0.5 rounded-lg bg-error/20"
              >
                <RefreshCw size={10} color={theme.colors.error} />
                <Text className="text-[10px] font-bold text-error">Thử lại</Text>
              </TouchableOpacity>
            </View>
          )}

          {messages.length <= 1 && (
            <View className="mt-2 p-3 bg-surface rounded-2xl border border-border shadow-xs">
              <Text className="text-[11px] font-bold text-textPrimary mb-2">Gợi ý câu hỏi nhanh:</Text>
              <View className="flex-row flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <TouchableOpacity
                    key={idx}
                    className="bg-primarySoft px-3 py-1.5 rounded-full border border-primary/20"
                    onPress={() => handleSendMessage(prompt)}
                    activeOpacity={0.8}
                  >
                    <Text className="text-[11px] text-primary font-bold">{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </AppBottomSheet>
  )
}
