// Hook theo dõi trạng thái bàn phím và tự động cuộn ô nhập bài viết lên trên bàn phím trong phòng thi.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentRef, type RefObject } from 'react'
import { Keyboard, Platform, type ScrollView } from 'react-native'

interface UseExamKeyboardOptions {
  scrollRef: RefObject<ComponentRef<typeof ScrollView> | null>
  isWritingActive: boolean
}

export function useExamKeyboard({ scrollRef, isWritingActive }: UseExamKeyboardOptions) {
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const writingActiveRef = useRef(isWritingActive)
  useLayoutEffect(() => {
    writingActiveRef.current = isWritingActive
  }, [isWritingActive])

  const clearPendingScroll = useCallback(() => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current)
      scrollTimerRef.current = null
    }
  }, [])

  const scrollWritingIntoView = useCallback(
    (animated = true, delayMs = 120) => {
      clearPendingScroll()
      scrollTimerRef.current = setTimeout(() => {
        scrollTimerRef.current = null
        scrollRef.current?.scrollToEnd({ animated })
      }, delayMs)
    },
    [clearPendingScroll, scrollRef],
  )

  const dismissKeyboard = useCallback(() => {
    clearPendingScroll()
    Keyboard.dismiss()
  }, [clearPendingScroll])

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true)
      if (writingActiveRef.current) {
        scrollWritingIntoView(true, Platform.OS === 'ios' ? 140 : 100)
      }
    })

    const didShowSub =
      Platform.OS === 'ios'
        ? Keyboard.addListener('keyboardDidShow', () => {
            if (writingActiveRef.current) {
              scrollWritingIntoView(true, 40)
            }
          })
        : null

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false)
    })

    return () => {
      showSub.remove()
      didShowSub?.remove()
      hideSub.remove()
      clearPendingScroll()
    }
  }, [clearPendingScroll, scrollWritingIntoView])

  return {
    keyboardVisible,
    scrollWritingIntoView,
    dismissKeyboard,
  }
}
