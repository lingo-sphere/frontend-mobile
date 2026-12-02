// Màn hình Trung tâm trợ giúp và hỗ trợ kỹ thuật học viên LingoSphere chuẩn phong cách FinPay
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Headphones } from 'lucide-react-native'
import { SupportHero } from '@/features/support/components/support-hero'
import { SupportChannels } from '@/features/support/components/support-channels'
import { SupportFaqList } from '@/features/support/components/support-faq-list'
import { SupportTicketModal } from '@/features/support/components/support-ticket-modal'
import { supportFaqKeys } from '@/features/support/hooks/use.support-faq.query'
import { showAlert } from '@/components/ui/feedback/feedback.service'
import { useTheme } from '@/contexts/theme.context'

export default function SupportScreen() {
  const { i18n } = useTranslation()
  const queryClient = useQueryClient()
  const { colors } = useTheme()
  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))

  const [searchQuery, setSearchQuery] = useState<string>('')
  const [ticketModalVisible, setTicketModalVisible] = useState<boolean>(false)
  const [refreshing, setRefreshing] = useState<boolean>(false)

  const onRefresh = async () => {
    setRefreshing(true)
    await queryClient.refetchQueries({ queryKey: supportFaqKeys.votes() })
    setRefreshing(false)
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
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 16,
          paddingVertical: 12,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderLight,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 16,
            backgroundColor: colors.surfaceSubtle,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: colors.borderLight,
          }}
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>

        <View style={{ alignItems: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.3 }}>
            {isEnglish ? 'Help & Support' : 'Trợ giúp & Hỗ trợ'}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 1 }}>
            {isEnglish ? 'Customer Care Center' : 'Trung tâm chăm sóc học viên'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setTicketModalVisible(true)}
          style={{
            width: 40,
            height: 40,
            borderRadius: 16,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1,
            borderColor: 'rgba(43, 53, 206, 0.2)',
          }}
          activeOpacity={0.7}
        >
          <Headphones size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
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

        <View
          style={{
            marginTop: 16,
            paddingTop: 20,
            borderTopWidth: 1,
            borderTopColor: colors.borderLight,
            alignItems: 'center',
            gap: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              backgroundColor: 'rgba(16, 185, 129, 0.12)',
              paddingHorizontal: 12,
              paddingVertical: 5,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: 'rgba(16, 185, 129, 0.25)',
            }}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#10B981' }} />
            <Text style={{ fontSize: 11, fontWeight: '800', color: '#059669' }}>
              {isEnglish ? 'All systems operational' : 'Tất cả máy chủ hoạt động bình thường'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <TouchableOpacity onPress={() => handleShowTerms('privacy')} activeOpacity={0.7}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                {isEnglish ? 'Privacy Policy' : 'Chính sách bảo mật'}
              </Text>
            </TouchableOpacity>
            <Text style={{ color: colors.textDisabled }}>•</Text>
            <TouchableOpacity onPress={() => handleShowTerms('terms')} activeOpacity={0.7}>
              <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>
                {isEnglish ? 'Terms of Service' : 'Điều khoản sử dụng'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={{ fontSize: 11, fontWeight: '500', color: colors.textDisabled, textAlign: 'center' }}>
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
