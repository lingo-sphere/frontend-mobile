// Màn hình Trung tâm trợ giúp và hỗ trợ kỹ thuật học viên LingoSphere giao diện hiện đại đa kênh.
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Linking,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Headphones, ShieldCheck, ExternalLink } from 'lucide-react-native'
import { SupportHero } from '@/features/support/components/support-hero'
import { SupportChannels } from '@/features/support/components/support-channels'
import { SupportFaqList } from '@/features/support/components/support-faq-list'
import { SupportTicketModal } from '@/features/support/components/support-ticket-modal'
import { showAlert } from '@/components/ui/feedback/feedback.service'

export default function SupportScreen() {
  const { i18n } = useTranslation()
  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [ticketModalVisible, setTicketModalVisible] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  const onRefresh = () => {
    setRefreshing(true)
    setTimeout(() => {
      setRefreshing(false)
    }, 600)
  }

  const handleShowTerms = (type: 'privacy' | 'terms') => {
    if (type === 'privacy') {
      showAlert({
        title: isEnglish ? 'Privacy Policy' : 'Chính sách bảo mật',
        message: isEnglish
          ? 'LingoSphere is committed to protecting your personal data, study progress, and privacy under international data protection standards.'
          : 'LingoSphere cam kết bảo mật tuyệt đối thông tin cá nhân, kết quả học tập và thông tin giao dịch của học viên theo tiêu chuẩn bảo mật dữ liệu quốc tế.',
        type: 'info',
      })
    } else {
      showAlert({
        title: isEnglish ? 'Terms of Service' : 'Điều khoản sử dụng',
        message: isEnglish
          ? 'By using LingoSphere, you agree to our standard terms of educational service, intellectual property, and fair practice rules.'
          : 'Khi sử dụng LingoSphere, bạn đồng ý với các điều khoản về bản quyền nội dung học liệu, quy định thi cử công bằng và quyền lợi gói VIP.',
        type: 'info',
      })
    }
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-slate-100">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl bg-slate-50 items-center justify-center border border-slate-200/80 active:bg-slate-100"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color="#334155" />
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-base font-black text-slate-900 tracking-tight">
            {isEnglish ? 'Help & Support' : 'Trợ giúp & Hỗ trợ'}
          </Text>
          <Text className="text-[10px] font-semibold text-slate-400">
            {isEnglish ? 'Customer Care Center' : 'Trung tâm chăm sóc học viên'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setTicketModalVisible(true)}
          className="w-10 h-10 rounded-2xl bg-emerald-50 items-center justify-center border border-emerald-100 active:bg-emerald-100"
          activeOpacity={0.7}
        >
          <Headphones size={18} color="#059669" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#059669']} />}
      >
        <SupportHero
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onTagSelect={(tag) => setSearchQuery(tag)}
          isEnglish={isEnglish}
        />

        <SupportChannels
          onOpenTicket={() => setTicketModalVisible(true)}
          isEnglish={isEnglish}
        />

        <SupportFaqList
          searchQuery={searchQuery}
          isEnglish={isEnglish}
        />

        <View className="mt-4 pt-5 border-t border-slate-200/60 items-center space-y-3">
          <View className="flex-row items-center gap-1.5 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/80">
            <View className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <Text className="text-[11px] font-bold text-emerald-800">
              {isEnglish ? 'All systems operational' : 'Tất cả máy chủ hoạt động bình thường'}
            </Text>
          </View>

          <View className="flex-row items-center gap-4">
            <TouchableOpacity onPress={() => handleShowTerms('privacy')} activeOpacity={0.7}>
              <Text className="text-xs font-bold text-emerald-700">
                {isEnglish ? 'Privacy Policy' : 'Chính sách bảo mật'}
              </Text>
            </TouchableOpacity>
            <Text className="text-slate-300">•</Text>
            <TouchableOpacity onPress={() => handleShowTerms('terms')} activeOpacity={0.7}>
              <Text className="text-xs font-bold text-emerald-700">
                {isEnglish ? 'Terms of Service' : 'Điều khoản sử dụng'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text className="text-[10px] font-medium text-slate-400 text-center">
            LingoSphere Mobile • v1.0.1 (Build 58)
          </Text>
        </View>
      </ScrollView>

      <SupportTicketModal
        visible={ticketModalVisible}
        onClose={() => setTicketModalVisible(false)}
        isEnglish={isEnglish}
      />
    </SafeAreaView>
  )
}
