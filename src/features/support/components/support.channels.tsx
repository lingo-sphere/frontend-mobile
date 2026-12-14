// Component hiển thị các kênh liên hệ và hỗ trợ trực tiếp của LingoSphere phong cách FinPay
import { View, Text, TouchableOpacity, Linking } from 'react-native'
import { router } from 'expo-router'
import { Bot, PhoneCall, Mail, MessageSquare, ChevronRight } from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface SupportChannelsProps {
  onOpenTicket: () => void
  isEnglish: boolean
}

export function SupportChannels({ onOpenTicket, isEnglish }: SupportChannelsProps) {
  useUiLanguage()
  const handleCallHotline = async () => {
    try {
      await Linking.openURL('tel:19006868')
    } catch {
      showToast({
        type: 'info',
        message: isEnglish ? 'Hotline: 1900 6868 (8:00 - 21:00)' : 'Tổng đài hỗ trợ: 1900 6868 (8:00 - 21:00)',
      })
    }
  }

  const handleOpenEmail = async () => {
    try {
      await Linking.openURL('mailto:support@lingosphere.vn?subject=Yêu%20cầu%20hỗ%20trợ%20học%20viên%20LingoSphere')
    } catch {
      showToast({
        type: 'info',
        message: tUi('Email hỗ trợ: support@lingosphere.vn'),
      })
    }
  }

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 12 }}>
        <Text style={{ fontSize: 13, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5, color: '#0F172A' }}>
          {isEnglish ? 'Direct Support Channels' : 'Kênh hỗ trợ trực tiếp'}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(16, 185, 129, 0.12)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' }} />
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>
            {isEnglish ? 'Online' : 'Trực tuyến'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => router.push('/ai/chat')}
        style={{
          backgroundColor: '#ffffff',
          borderRadius: 20,
          padding: 16,
          borderWidth: 1,
          borderColor: '#F1F5F9',
          elevation: 2,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 6,
          marginBottom: 12,
        }}
        activeOpacity={0.7}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 16,
                backgroundColor: '#EEF2FF',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <Bot size={22} color="#2B35CE" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: '900', color: '#0F172A' }}>
                  {isEnglish ? 'AI Tutor LingoBot' : 'Trợ lý AI LingoBot (24/7)'}
                </Text>
                <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                  <Text style={{ fontSize: 9, fontWeight: '900', color: '#2B35CE' }}>AI SMART</Text>
                </View>
              </View>
              <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                {isEnglish ? 'Instant answers for grammar, vocabulary & app usage' : 'Giải đáp ngay lập tức ngữ pháp, từ vựng và bài tập'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color="#94A3B8" />
        </View>
      </TouchableOpacity>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <TouchableOpacity
          onPress={onOpenTicket}
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 14,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            elevation: 2,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 6,
          }}
          activeOpacity={0.7}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 14,
              backgroundColor: '#EEF2FF',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <MessageSquare size={18} color="#2B35CE" />
          </View>
          <Text style={{ fontSize: 12, fontWeight: '900', color: '#0F172A' }}>
            {isEnglish ? 'Submit Ticket' : 'Gửi yêu cầu'}
          </Text>
          <Text style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }}>
            {isEnglish ? 'Response within 2h' : 'Phản hồi trong 2 giờ'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCallHotline}
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 14,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            elevation: 2,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 6,
          }}
          activeOpacity={0.7}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 14,
              backgroundColor: 'rgba(2, 132, 199, 0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <PhoneCall size={18} color="#0284C7" />
          </View>
          <Text style={{ fontSize: 12, fontWeight: '900', color: '#0F172A' }}>
            {isEnglish ? 'Call Hotline' : 'Tổng đài'}
          </Text>
          <Text style={{ fontSize: 10, fontWeight: '800', color: '#0284C7', marginTop: 2 }}>
            1900 6868
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleOpenEmail}
          style={{
            flex: 1,
            backgroundColor: '#ffffff',
            borderRadius: 20,
            padding: 14,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            elevation: 2,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.04,
            shadowRadius: 6,
          }}
          activeOpacity={0.7}
        >
          <View
            style={{
              width: 38,
              height: 38,
              borderRadius: 14,
              backgroundColor: 'rgba(245, 158, 11, 0.12)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 10,
            }}
          >
            <Mail size={18} color="#F59E0B" />
          </View>
          <Text style={{ fontSize: 12, fontWeight: '900', color: '#0F172A' }}>
            {isEnglish ? 'Send Email' : 'Email'}
          </Text>
          <Text style={{ fontSize: 10, color: '#94A3B8', marginTop: 2 }} numberOfLines={1}>
            support@...
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
