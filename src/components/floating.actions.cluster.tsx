// Component cụm nút nổi góc dưới bên phải gồm nút chat AI nằm trên nút chat cộng đồng cho ứng dụng di động.
import React, { useState } from 'react'
import { View, TouchableOpacity, Platform, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { MessageCircle, Sparkles } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { AiChatBottomSheet } from '@/features/ai-learning/components/ai.chat.bottom.sheet'

export function FloatingActionsCluster() {
  const router = useRouter()
  const [isAiSheetVisible, setIsAiSheetVisible] = useState(false)

  return (
    <>
      <AiChatBottomSheet
        visible={isAiSheetVisible}
        onClose={() => setIsAiSheetVisible(false)}
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.container,
          { bottom: Platform.OS === 'ios' ? 96 : 80 },
        ]}
      >
        <TouchableOpacity
          onPress={() => setIsAiSheetVisible(true)}
          style={[styles.button, styles.aiButton]}
          activeOpacity={0.85}
          accessibilityLabel="Hỏi Gia sư AI"
        >
          <Sparkles size={20} color="#ffffff" strokeWidth={2.2} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push('/community')}
          style={[styles.button, styles.communityButton]}
          activeOpacity={0.85}
          accessibilityLabel="Mở chat cộng đồng"
        >
          <MessageCircle size={20} color="#ffffff" strokeWidth={2.2} />
        </TouchableOpacity>
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: 16,
    alignItems: 'center',
    gap: 10,
    zIndex: 99,
    elevation: 10,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  aiButton: {
    backgroundColor: '#059669',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  communityButton: {
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
})
