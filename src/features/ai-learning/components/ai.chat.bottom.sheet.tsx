// Component BottomSheet tương tác trò chuyện với Gia sư AI Gemini hỗ trợ hiệu ứng chuyển động mượt mà và giao diện cao cấp
import { useState, useRef, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  type ScrollViewInstance,
  ActivityIndicator,
  Animated,
  Easing,
  PanResponder,
  Modal,
  StyleSheet,
  Platform,
  Keyboard,
  useWindowDimensions,
  LayoutAnimation,
  UIManager,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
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
  X,
  RotateCcw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { MarkdownText } from '@/components/ui/markdown/markdown.text'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAiQuotaQuery, useAiChatMutation } from '@/features/ai-learning/hooks/use.ai.query'
import { isAiQuotaExhausted, prepareAiChatSubmission } from '@/features/ai-learning/lib/ai.chat.utils'
import type { AiChatMessage } from '@/features/ai-learning/services/ai.service'

interface AiChatBottomSheetProps {
  visible: boolean
  onClose: () => void
}

export function AiChatBottomSheet({ visible, onClose }: AiChatBottomSheetProps) {
  const { t, i18n } = useTranslation()
  const insets = useSafeAreaInsets()
  const { height: screenHeight } = useWindowDimensions()

  const [sheetVisible, setSheetVisible] = useState(visible)
  const [isExpanded, setIsExpanded] = useState(false)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const [inputText, setInputText] = useState('')
  const [isInputFocused, setIsInputFocused] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const initialGreeting = useMemo<AiChatMessage>(
    () => ({
      role: 'assistant',
      content: t('aiScreen.tutorGreeting'),
    }),
    [t]
  )

  const [messages, setMessages] = useState<AiChatMessage[]>([initialGreeting])

  const scrollViewRef = useRef<ScrollViewInstance>(null)
  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(screenHeight)).current
  const prevVisibleRef = useRef(visible)
  const isClosingRef = useRef(false)

  const { data: quotaData } = useAiQuotaQuery()
  const chatMutation = useAiChatMutation()

  const standardHeight = Math.min(Math.round(screenHeight * 0.74), screenHeight - insets.top - 16)
  const expandedHeight = Math.min(Math.round(screenHeight * 0.94), screenHeight - insets.top - 8)

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height)
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true })
      }, 100)
    })
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0)
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const handleDismiss = () => {
    if (isClosingRef.current) return
    isClosingRef.current = true
    Keyboard.dismiss()

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: screenHeight,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSheetVisible(false)
      isClosingRef.current = false
      onClose()
    })
  }

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      isClosingRef.current = false
      setSheetVisible(true)
      fadeAnim.setValue(0)
      slideAnim.setValue(screenHeight)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 24,
          mass: 0.85,
          stiffness: 220,
          useNativeDriver: true,
        }),
      ]).start()
    } else if (!visible && prevVisibleRef.current) {
      handleDismiss()
    }
    prevVisibleRef.current = visible
  }, [visible])

  const toggleExpand = () => {
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true)
    }
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut)
    setIsExpanded((prev) => !prev)
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dy) > 8 && Math.abs(gestureState.dy) > Math.abs(gestureState.dx)
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          slideAnim.setValue(gestureState.dy)
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > 110 || gestureState.vy > 0.65) {
          handleDismiss()
        } else if (gestureState.dy < -50 && !isExpanded) {
          toggleExpand()
          Animated.spring(slideAnim, {
            toValue: 0,
            damping: 20,
            mass: 0.8,
            stiffness: 220,
            useNativeDriver: true,
          }).start()
        } else {
          Animated.spring(slideAnim, {
            toValue: 0,
            damping: 22,
            mass: 0.85,
            stiffness: 240,
            useNativeDriver: true,
          }).start()
        }
      },
    })
  ).current

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true })
      }, 150)
    }
  }, [visible, messages, chatMutation.isPending])

  const handleResetChat = () => {
    setMessages([initialGreeting])
    setInputText('')
    setErrorMessage(null)
  }

  const currentUser = useAuthStore((st) => st.user)
  const isPremiumUser = Boolean(currentUser?.is_premium || quotaData?.is_premium)
  const isUnlimitedUser = Boolean(isPremiumUser || quotaData?.chat?.is_unlimited)
  const isOutOfQuota = isAiQuotaExhausted(isPremiumUser, isUnlimitedUser, quotaData?.chat?.remaining ?? 5)

  const handleSendMessage = (textToSend?: string, isRetry = false) => {
    const raw = (textToSend ?? inputText).trim()
    if ((!raw && !isRetry) || chatMutation.isPending) return
    if (isOutOfQuota) {
      setErrorMessage(t('aiScreen.outOfQuotaMsg', { defaultValue: 'Bạn đã dùng hết lượt hỏi AI hôm nay.' }))
      return
    }

    setErrorMessage(null)
    const { nextMessages, messageToSend, historyForApi } = prepareAiChatSubmission(messages, raw, isRetry)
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
              content: data.response || t('aiScreen.tutorGreeting'),
            },
          ])
        },
        onError: (err) => {
          setErrorMessage(err.message || t('errors.networkError'))
        },
      }
    )
  }

  const remainingQuota = quotaData?.chat.remaining ?? 5
  const isUnlimited = isUnlimitedUser

  const suggestedPrompts = [
    { icon: '🎯', text: t('aiScreen.suggestedPrompt1') },
    { icon: '✍️', text: t('aiScreen.suggestedPrompt2') },
    { icon: '🎧', text: t('aiScreen.suggestedPrompt3') },
    { icon: '💡', text: t('aiScreen.suggestedPrompt4') },
  ]

  if (!sheetVisible && !visible) return null

  return (
    <Modal
      visible={sheetVisible}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <View style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(15, 23, 42, 0.6)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleDismiss}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <View style={styles.sheetWrapper} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                height: isExpanded ? expandedHeight : standardHeight,
                paddingBottom: Platform.OS === 'ios' ? (keyboardHeight > 0 ? keyboardHeight : insets.bottom + 6) : insets.bottom + 6,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <View {...panResponder.panHandlers} className="w-full bg-surface">
              <View className="items-center pt-2.5 pb-1">
                <View className="w-12 h-1.5 rounded-full bg-slate-300" />
              </View>

              <View className="flex-row items-center justify-between px-4 py-2.5 border-b border-border/70">
                <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                  <View className="w-10 h-10 rounded-2xl bg-violet-600 items-center justify-center border border-violet-400/50 shadow-sm shadow-violet-500/20">
                    <Sparkles size={20} color="#ffffff" strokeWidth={2.2} />
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-base font-black text-textPrimary tracking-tight" numberOfLines={1}>
                        {t('aiScreen.tutorTitle')}
                      </Text>
                      <View className="bg-violet-100 px-1.5 py-0.5 rounded-md">
                        <Text className="text-[9px] font-black text-violet-800">PRO</Text>
                      </View>
                    </View>
                    <View className="flex-row items-center gap-1.5 mt-0.5">
                      <View className="w-2 h-2 rounded-full bg-emerald-500" />
                      <Text className="text-[11px] font-bold text-textTertiary" numberOfLines={1}>
                        {t('aiScreen.online')}
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="flex-row items-center gap-1.5">
                  {messages.length > 1 && (
                    <TouchableOpacity
                      onPress={handleResetChat}
                      className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                      activeOpacity={0.7}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityLabel={t('aiScreen.resetConversation')}
                    >
                      <RotateCcw size={14} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={toggleExpand}
                    className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel={isExpanded ? t('aiScreen.minimize') : t('aiScreen.expand')}
                  >
                    {isExpanded ? (
                      <Minimize2 size={15} color={theme.colors.textSecondary} />
                    ) : (
                      <Maximize2 size={15} color={theme.colors.textSecondary} />
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleDismiss}
                    className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Close"
                  >
                    <X size={15} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View className="flex-row items-center justify-between px-4 py-2 bg-violet-50/70 border-b border-violet-100">
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={13} color="#7c3aed" />
                  <Text className="text-xs font-bold text-violet-900">{t('aiScreen.quotaLabel')}</Text>
                </View>

                {isUnlimited ? (
                  <View className="flex-row items-center gap-1 bg-violet-600 px-2.5 py-0.5 rounded-full shadow-xs">
                    <Zap size={11} color="#ffffff" />
                    <Text className="text-[11px] font-black text-white">{t('aiScreen.unlimitedQuota')}</Text>
                  </View>
                ) : (
                  <View className="flex-row items-center gap-2">
                    <View className="flex-row items-center gap-1">
                      {Array.from({ length: Math.min(10, quotaData?.chat?.limit ?? 5) }, (_, idx) => idx + 1).map((index) => {
                        const isActive = index <= remainingQuota
                        return (
                          <View
                            key={index}
                            className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-300'}`}
                          />
                        )
                      })}
                    </View>
                    <View className="bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                      <Text className="text-[10px] font-black text-emerald-800" style={{ fontVariant: ['tabular-nums'] }}>
                        {i18n.language === 'en'
                          ? `${Math.max(0, remainingQuota)}/${quotaData?.chat?.limit ?? 5} left today`
                          : `Còn ${Math.max(0, remainingQuota)}/${quotaData?.chat?.limit ?? 5} lượt hôm nay`}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </View>

            <ScrollView
              ref={scrollViewRef}
              className="flex-1 bg-slate-50/60"
              contentContainerClassName="p-4 pb-6 gap-3.5"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {messages.map((msg, index) => {
                const isAssistant = msg.role === 'assistant'
                return (
                  <View
                    key={index}
                    className={`flex-row items-end gap-2.5 ${isAssistant ? 'justify-start' : 'justify-end'}`}
                  >
                    {isAssistant && (
                      <View className="w-8 h-8 rounded-2xl bg-violet-100 items-center justify-center border border-violet-200 shadow-xs mb-0.5">
                        <Bot size={16} color="#7c3aed" />
                      </View>
                    )}

                    <View
                      className={`max-w-[83%] px-4 py-3 rounded-3xl shadow-xs ${
                        isAssistant
                          ? 'bg-surface border border-border/80 rounded-bl-sm'
                          : 'bg-emerald-600 rounded-br-sm'
                      }`}
                    >
                      {isAssistant ? (
                        <MarkdownText content={msg.content} fontSize={13} baseTextColor="#0f172a" />
                      ) : (
                        <Text className="text-[13px] leading-relaxed text-white font-semibold">
                          {msg.content}
                        </Text>
                      )}
                    </View>

                    {!isAssistant && (
                      <View className="w-8 h-8 rounded-2xl bg-emerald-600 items-center justify-center shadow-xs mb-0.5">
                        <User size={15} color="#ffffff" />
                      </View>
                    )}
                  </View>
                )
              })}

              {chatMutation.isPending && (
                <View className="flex-row items-end gap-2.5 justify-start">
                  <View className="w-8 h-8 rounded-2xl bg-violet-100 items-center justify-center border border-violet-200 shadow-xs mb-0.5">
                    <Bot size={16} color="#7c3aed" />
                  </View>
                  <View className="max-w-[83%] px-4 py-3 rounded-3xl bg-surface border border-violet-200/80 rounded-bl-sm flex-row items-center gap-2.5 shadow-xs">
                    <ActivityIndicator size="small" color="#7c3aed" />
                    <Text className="text-xs text-textSecondary font-medium italic">
                      {t('aiScreen.thinking')}
                    </Text>
                  </View>
                </View>
              )}

              {errorMessage && (
                <View className="flex-row items-center gap-2 bg-rose-50 p-3 rounded-2xl border border-rose-200">
                  <AlertCircle size={15} color="#e11d48" />
                  <Text className="flex-1 text-xs text-rose-800 font-semibold">{errorMessage}</Text>
                  <TouchableOpacity
                    onPress={() => handleSendMessage(undefined, true)}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-100 border border-rose-300"
                    activeOpacity={0.7}
                  >
                    <RefreshCw size={11} color="#be123c" />
                    <Text className="text-[11px] font-black text-rose-900">{t('aiScreen.tryAgain')}</Text>
                  </TouchableOpacity>
                </View>
              )}

              {messages.length <= 1 && (
                <View className="mt-2 p-3.5 bg-surface rounded-3xl border border-border/80 shadow-xs">
                  <View className="flex-row items-center gap-1.5 mb-2.5">
                    <Sparkles size={13} color="#7c3aed" />
                    <Text className="text-xs font-black text-textPrimary tracking-tight">
                      {t('aiScreen.quickSuggestions')}
                    </Text>
                  </View>
                  <View className="gap-2">
                    {suggestedPrompts.map((item, idx) => (
                      <TouchableOpacity
                        key={idx}
                        className="flex-row items-center gap-2 bg-slate-50 p-2.5 rounded-2xl border border-border/80"
                        onPress={() => handleSendMessage(item.text)}
                        activeOpacity={0.75}
                      >
                        <Text className="text-sm">{item.icon}</Text>
                        <Text className="text-xs text-textPrimary font-bold flex-1" numberOfLines={1}>
                          {item.text}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>

            <View style={styles.inputFooter}>
              <View
                style={[
                  styles.inputContainer,
                  isInputFocused ? styles.inputContainerFocused : null,
                ]}
              >
                <TextInput
                  style={styles.textInput}
                  multiline
                  placeholder={t('aiScreen.inputPlaceholder')}
                  placeholderTextColor={theme.colors.textDisabled}
                  value={inputText}
                  onChangeText={setInputText}
                  onFocus={() => {
                    setIsInputFocused(true)
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true })
                    }, 150)
                  }}
                  onBlur={() => setIsInputFocused(false)}
                />

                {Boolean(inputText.trim()) && (
                  <TouchableOpacity
                    onPress={() => setInputText('')}
                    style={styles.clearButton}
                    activeOpacity={0.7}
                  >
                    <X size={12} color="#475569" />
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.sendButton,
                    Boolean(inputText.trim()) && !chatMutation.isPending
                      ? styles.sendButtonActive
                      : null,
                  ]}
                  onPress={() => handleSendMessage()}
                  disabled={!inputText.trim() || chatMutation.isPending || isOutOfQuota}
                  activeOpacity={0.85}
                  accessibilityLabel={t('aiScreen.send')}
                >
                  <Send size={15} color="#ffffff" />
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  sheetWrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    width: '100%',
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  inputFooter: {
    padding: 14,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSubtle,
  },
  inputContainerFocused: {
    borderColor: '#7c3aed',
    backgroundColor: theme.colors.surface,
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.textPrimary,
    fontWeight: '500',
    maxHeight: 96,
    paddingTop: Platform.OS === 'ios' ? 8 : 6,
    paddingBottom: Platform.OS === 'ios' ? 8 : 6,
    textAlignVertical: 'center',
  },
  clearButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surfaceHover,
    opacity: 0.6,
  },
  sendButtonActive: {
    backgroundColor: '#7c3aed',
    opacity: 1,
    shadowColor: '#7c3aed',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
})
