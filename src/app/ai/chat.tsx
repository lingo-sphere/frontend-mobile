// Màn hình trò chuyện trực tiếp cùng Gia sư AI Gemini giải thích bài tập và ngữ pháp tiếng Anh
import { useState, useRef, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  type ScrollViewInstance,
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
  RotateCcw,
  Crown,
  Zap,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAiQuotaQuery, useAiChatMutation } from '@/features/ai-learning/hooks/use.ai.query'
import {
  isAiQuotaExhausted,
  prepareAiChatSubmission,
} from '@/features/ai-learning/lib/ai.chat.utils'
import type { AiChatMessage } from '@/features/ai-learning/services/ai.service'
import { MarkdownText } from '@/components/ui/markdown/markdown.text'

export default function AiTutorChatScreen() {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const suggestedPrompts = useMemo(
    () => [
      t('aiScreen.suggestedPrompt1'),
      t('aiScreen.suggestedPrompt2'),
      t('aiScreen.suggestedPrompt3'),
      t('aiScreen.suggestedPrompt4'),
    ],
    [t],
  )
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      role: 'assistant',
      content: t('aiScreen.tutorGreeting'),
    },
  ])
  const [inputText, setInputText] = useState('')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const scrollViewRef = useRef<ScrollViewInstance>(null)

  const { data: quotaData } = useAiQuotaQuery(isAuthenticated)
  const chatMutation = useAiChatMutation()

  const isPremiumUser = Boolean(user?.is_premium || quotaData?.is_premium)
  const isUnlimited = Boolean(isPremiumUser || quotaData?.chat?.is_unlimited)
  const remainingQuota = quotaData?.chat?.remaining ?? 5
  const isOutOfQuota = isAiQuotaExhausted(isPremiumUser, isUnlimited, remainingQuota)

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true })
  }, [messages, chatMutation.isPending])

  const handleResetChat = () => {
    setMessages([{ role: 'assistant', content: t('aiScreen.tutorGreeting') }])
    setErrorMessage(null)
    setInputText('')
  }

  const handleSendMessage = (textToSend?: string, isRetry = false) => {
    const raw = (textToSend ?? inputText).trim()
    if ((!raw && !isRetry) || chatMutation.isPending) return
    if (isOutOfQuota) {
      setErrorMessage(
        t('aiScreen.outOfQuotaMsg', {
          defaultValue: 'Bạn đã dùng hết lượt hỏi AI hôm nay. Nâng cấp VIP để chat không giới hạn.',
        }),
      )
      return
    }

    setErrorMessage(null)
    const { nextMessages, messageToSend, historyForApi } = prepareAiChatSubmission(
      messages,
      raw,
      isRetry,
    )
    if (!messageToSend) return

    setMessages(nextMessages)
    if (!isRetry) setInputText('')

    chatMutation.mutate(
      { message: messageToSend, history: historyForApi },
      {
        onSuccess: (data) => {
          setMessages((prev) => [
            ...prev,
            {
              role: 'assistant',
              content: data.response || t('aiScreen.receivedNoResponse'),
            },
          ])
        },
        onError: (err) => {
          setErrorMessage(err.message || t('aiScreen.cannotConnectTutor'))
        },
      },
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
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
          <Text className="text-[11px] text-textSecondary font-medium mt-0.5">
            {t('aiScreen.tutorSubtitle')}
          </Text>
        </View>

        <View className="flex-row items-center gap-1.5">
          {messages.length > 1 ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('aiScreen.resetChat', { defaultValue: 'Đặt lại cuộc trò chuyện' })}
              onPress={handleResetChat}
              className="w-9 h-9 rounded-full bg-surfaceSubtle border border-border items-center justify-center"
              activeOpacity={0.75}
            >
              <RotateCcw size={15} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          ) : null}

          {isUnlimited ? (
            <View className="flex-row items-center gap-1 bg-warningSoft px-2.5 py-1.5 rounded-full border border-warning/30">
              <Crown size={12} color={theme.colors.warning} />
              <Text className="text-xs font-black text-warning">VIP</Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1 bg-primarySoft px-2.5 py-1.5 rounded-full border border-primary/20">
              <Zap size={12} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
                {i18n.language === 'en'
                  ? `${Math.max(0, remainingQuota)}/${quotaData?.chat?.limit ?? 5} left today`
                  : `Còn ${Math.max(0, remainingQuota)}/${quotaData?.chat?.limit ?? 5} lượt hôm nay`}
              </Text>
            </View>
          )}
        </View>
      </View>

      <KeyboardAvoidingView
        className="flex-1 bg-background"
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
                  {isAssistant ? (
                    <MarkdownText content={msg.content} fontSize={14} baseTextColor={theme.colors.textPrimary} />
                  ) : (
                    <Text className="text-sm leading-relaxed text-white font-medium">
                      {msg.content}
                    </Text>
                  )}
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
                <Text className="text-xs text-textSecondary italic">
                  {t('aiScreen.thinking', { defaultValue: 'Gia sư AI đang suy nghĩ...' })}
                </Text>
              </View>
            </View>
          )}

          {errorMessage && (
            <View className="flex-row items-center gap-2 bg-error/10 p-3 rounded-2xl border border-error/20">
              <AlertCircle size={16} color={theme.colors.error} />
              <Text className="flex-1 text-xs text-error font-medium">{errorMessage}</Text>
              {!isOutOfQuota ? (
                <TouchableOpacity
                  onPress={() => handleSendMessage(undefined, true)}
                  className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-error/20"
                >
                  <RefreshCw size={12} color={theme.colors.error} />
                  <Text className="text-[11px] font-bold text-error">{t('aiScreen.tryAgain')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {isOutOfQuota && (
            <TouchableOpacity
              onPress={() => router.push('/upgrade')}
              className="flex-row items-center justify-between bg-warningSoft border border-warning/30 p-3.5 rounded-2xl"
              activeOpacity={0.85}
            >
              <View className="flex-1 mr-2">
                <Text className="text-xs font-black text-warning">
                  {t('aiScreen.outOfQuotaTitle', { defaultValue: 'Đã hết lượt hỏi AI hôm nay' })}
                </Text>
                <Text className="text-[11px] text-textSecondary mt-0.5">
                  {t('aiScreen.upgradeForUnlimited', { defaultValue: 'Nâng cấp VIP để chat không giới hạn với Gia sư AI.' })}
                </Text>
              </View>
              <Crown size={18} color={theme.colors.warning} />
            </TouchableOpacity>
          )}

          {messages.length <= 1 && !isOutOfQuota && (
            <View className="mt-4 p-4 bg-surface rounded-3xl border border-primary/10 shadow-sm">
              <Text className="text-xs font-bold text-textPrimary mb-3">
                {t('aiScreen.quickSuggestions')}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {suggestedPrompts.map((prompt, idx) => (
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
            editable={!isOutOfQuota}
            placeholder={
              isOutOfQuota
                ? t('aiScreen.outOfQuotaPlaceholder', { defaultValue: 'Hết lượt hỏi hôm nay — Nâng cấp VIP để tiếp tục' })
                : t('aiScreen.inputPlaceholder')
            }
            placeholderTextColor={theme.colors.textDisabled}
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity
            className={`w-11 h-11 rounded-2xl bg-ai items-center justify-center shadow-sm ${
              !inputText.trim() || chatMutation.isPending || isOutOfQuota ? 'opacity-40' : ''
            }`}
            onPress={() => handleSendMessage()}
            disabled={!inputText.trim() || chatMutation.isPending || isOutOfQuota}
            activeOpacity={0.85}
          >
            <Send size={18} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
