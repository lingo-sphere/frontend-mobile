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
  StyleSheet,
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
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIconButton} activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.titleRow}>
            <Sparkles size={16} color={theme.colors.ai} />
            <Text style={styles.headerTitle}>Gia sư AI Gemini</Text>
          </View>
          <Text style={styles.headerSubtitle}>Trợ lý ngôn ngữ thông minh 24/7</Text>
        </View>

        <View style={styles.quotaPill}>
          <Zap size={12} color={theme.colors.ai} />
          <Text style={styles.quotaText}>{remainingQuota} câu</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.messagesContainer}
          keyboardShouldPersistTaps="handled"
        >
          {messages.map((msg, index) => {
            const isAssistant = msg.role === 'assistant'
            return (
              <View
                key={index}
                style={[
                  styles.messageWrapper,
                  isAssistant ? styles.messageWrapperAssistant : styles.messageWrapperUser,
                ]}
              >
                {isAssistant && (
                  <View style={styles.assistantAvatar}>
                    <Bot size={16} color="#ffffff" />
                  </View>
                )}

                <View
                  style={[
                    styles.messageBubble,
                    isAssistant ? styles.messageBubbleAssistant : styles.messageBubbleUser,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      isAssistant ? styles.messageTextAssistant : styles.messageTextUser,
                    ]}
                  >
                    {msg.content}
                  </Text>
                </View>

                {!isAssistant && (
                  <View style={styles.userAvatar}>
                    <User size={16} color="#ffffff" />
                  </View>
                )}
              </View>
            )
          })}

          {chatMutation.isPending && (
            <View style={[styles.messageWrapper, styles.messageWrapperAssistant]}>
              <View style={styles.assistantAvatar}>
                <Bot size={16} color="#ffffff" />
              </View>
              <View style={[styles.messageBubble, styles.messageBubbleAssistant, styles.typingBubble]}>
                <ActivityIndicator size="small" color={theme.colors.ai} />
                <Text style={styles.typingText}>Gemini AI đang soạn câu trả lời...</Text>
              </View>
            </View>
          )}

          {errorMessage && (
            <View style={styles.errorBanner}>
              <AlertCircle size={16} color={theme.colors.error} />
              <Text style={styles.errorText}>{errorMessage}</Text>
              <TouchableOpacity
                onPress={() => handleSendMessage(messages[messages.length - 1]?.content)}
                style={styles.retryBtn}
              >
                <RefreshCw size={12} color={theme.colors.error} />
                <Text style={styles.retryText}>Thử lại</Text>
              </TouchableOpacity>
            </View>
          )}

          {messages.length <= 1 && (
            <View style={styles.suggestionsContainer}>
              <Text style={styles.suggestionsTitle}>Gợi ý câu hỏi bắt đầu:</Text>
              <View style={styles.suggestionsList}>
                {SUGGESTED_PROMPTS.map((prompt, idx) => (
                  <TouchableOpacity
                    key={idx}
                    style={styles.suggestionChip}
                    onPress={() => handleSendMessage(prompt)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.suggestionChipText}>{prompt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            multiline
            placeholder="Hỏi Gia sư AI bất cứ điều gì về tiếng Anh..."
            placeholderTextColor={theme.colors.textTertiary}
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputText.trim() || chatMutation.isPending) && styles.sendButtonDisabled,
            ]}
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  quotaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: theme.colors.aiSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  quotaText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.ai,
  },
  keyboardView: {
    flex: 1,
  },
  messagesContainer: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
    gap: 12,
  },
  messageWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  messageWrapperAssistant: {
    justifyContent: 'flex-start',
  },
  messageWrapperUser: {
    justifyContent: 'flex-end',
  },
  assistantAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.ai,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: '80%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.lg,
  },
  messageBubbleAssistant: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
  },
  messageBubbleUser: {
    backgroundColor: theme.colors.primary,
    borderBottomRightRadius: 4,
  },
  messageText: {
    fontSize: 14,
    lineHeight: 20,
  },
  messageTextAssistant: {
    color: theme.colors.textPrimary,
  },
  messageTextUser: {
    color: '#ffffff',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
  },
  typingText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: theme.colors.errorSoft,
    padding: 10,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.error,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: theme.radius.xs,
    backgroundColor: '#fee2e2',
  },
  retryText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.error,
  },
  suggestionsContainer: {
    marginTop: 20,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  suggestionsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 10,
  },
  suggestionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    backgroundColor: theme.colors.aiSoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: '#e9d5ff',
  },
  suggestionChipText: {
    fontSize: 12,
    color: theme.colors.ai,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 8,
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 14,
    color: theme.colors.textPrimary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.ai,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
})
