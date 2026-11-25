// Component hiển thị các kênh liên hệ và hỗ trợ trực tiếp của LingoSphere.
import { View, Text, TouchableOpacity, Linking } from 'react-native'
import { router } from 'expo-router'
import { Bot, PhoneCall, Mail, MessageSquare, ChevronRight, ShieldCheck } from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'

interface SupportChannelsProps {
  onOpenTicket: () => void
  isEnglish: boolean
}

export function SupportChannels({ onOpenTicket, isEnglish }: SupportChannelsProps) {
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
        message: 'Email hỗ trợ: support@lingosphere.vn',
      })
    }
  }

  return (
    <View className="mb-6 space-y-3">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-xs font-black uppercase tracking-wider text-slate-500">
          {isEnglish ? 'Direct Support Channels' : 'Kênh hỗ trợ trực tiếp'}
        </Text>
        <View className="flex-row items-center gap-1 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
          <View className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <Text className="text-[10px] font-bold text-emerald-700">
            {isEnglish ? 'Online' : 'Trực tuyến'}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        onPress={() => router.push('/ai/chat')}
        className="bg-surface rounded-3xl p-4 border border-border/80 shadow-2xs active:bg-slate-50"
        activeOpacity={0.7}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1 mr-3">
            <View className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 items-center justify-center mr-3 shadow-2xs">
              <Bot size={22} color="#4f46e5" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-sm font-black text-slate-800">
                  {isEnglish ? 'AI Tutor LingoBot' : 'Trợ lý AI LingoBot (24/7)'}
                </Text>
                <View className="bg-indigo-100 px-1.5 py-0.5 rounded-md">
                  <Text className="text-[9px] font-extrabold text-indigo-700">AI SMART</Text>
                </View>
              </View>
              <Text className="text-[11px] text-slate-500 mt-0.5" numberOfLines={1}>
                {isEnglish ? 'Instant answers for grammar, vocabulary & app usage' : 'Giải đáp ngay lập tức ngữ pháp, từ vựng và bài tập'}
              </Text>
            </View>
          </View>
          <ChevronRight size={18} color="#94a3b8" />
        </View>
      </TouchableOpacity>

      <View className="flex-row gap-3">
        <TouchableOpacity
          onPress={onOpenTicket}
          className="flex-1 bg-surface rounded-3xl p-3.5 border border-border/80 shadow-2xs active:bg-slate-50"
          activeOpacity={0.7}
        >
          <View className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 items-center justify-center mb-2.5">
            <MessageSquare size={18} color="#059669" />
          </View>
          <Text className="text-xs font-black text-slate-800">
            {isEnglish ? 'Submit Ticket' : 'Gửi yêu cầu'}
          </Text>
          <Text className="text-[10px] font-medium text-slate-400 mt-0.5">
            {isEnglish ? 'Response within 2h' : 'Phản hồi trong 2 giờ'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleCallHotline}
          className="flex-1 bg-surface rounded-3xl p-3.5 border border-border/80 shadow-2xs active:bg-slate-50"
          activeOpacity={0.7}
        >
          <View className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-100 items-center justify-center mb-2.5">
            <PhoneCall size={18} color="#0284c7" />
          </View>
          <Text className="text-xs font-black text-slate-800">
            {isEnglish ? 'Call Hotline' : 'Tổng đài'}
          </Text>
          <Text className="text-[10px] font-bold text-sky-600 mt-0.5">
            1900 6868
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleOpenEmail}
          className="flex-1 bg-surface rounded-3xl p-3.5 border border-border/80 shadow-2xs active:bg-slate-50"
          activeOpacity={0.7}
        >
          <View className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 items-center justify-center mb-2.5">
            <Mail size={18} color="#d97706" />
          </View>
          <Text className="text-xs font-black text-slate-800">
            {isEnglish ? 'Send Email' : 'Email'}
          </Text>
          <Text className="text-[10px] font-medium text-slate-400 mt-0.5" numberOfLines={1}>
            support@...
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}
