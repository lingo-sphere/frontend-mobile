// Modal gửi phiếu yêu cầu hỗ trợ và báo cáo sự cố dành cho học viên LingoSphere.
import { useState } from 'react'
import {
  View,
  Text,
  Modal,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Linking,
} from 'react-native'
import { X, Send, CheckCircle2, MessageSquare } from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useAuthStore } from '@/features/auth/store/auth.store'

interface SupportTicketModalProps {
  visible: boolean
  onClose: () => void
  isEnglish: boolean
}

const TOPICS = [
  { id: 'payment', labelVi: 'Thanh toán & VIP', labelEn: 'Payment & VIP' },
  { id: 'streak', labelVi: 'Lỗi Streak / Tiến độ', labelEn: 'Streak & Progress' },
  { id: 'lesson', labelVi: 'Nội dung bài học', labelEn: 'Lesson Content' },
  { id: 'bug', labelVi: 'Báo lỗi ứng dụng', labelEn: 'Bug Report' },
  { id: 'feedback', labelVi: 'Ý kiến đóng góp', labelEn: 'Feedback' },
]

export function SupportTicketModal({ visible, onClose, isEnglish }: SupportTicketModalProps) {
  const user = useAuthStore((state) => state.user)
  const [selectedTopic, setSelectedTopic] = useState<string>('payment')
  const [message, setMessage] = useState<string>('')
  const [email, setEmail] = useState<string>(user?.email || '')
  const [submitting, setSubmitting] = useState<boolean>(false)

  const handleSubmit = async () => {
    if (!message.trim()) {
      showToast({
        type: 'error',
        message: isEnglish ? 'Please enter your message details.' : 'Vui lòng nhập nội dung cần hỗ trợ.',
      })
      return
    }

    setSubmitting(true)
    try {
      const topicObj = TOPICS.find((item) => item.id === selectedTopic)
      const topicLabel = isEnglish
        ? topicObj?.labelEn || selectedTopic
        : topicObj?.labelVi || selectedTopic
      const subject = encodeURIComponent(`[LingoSphere Support] ${topicLabel}`)
      const bodyLines = [
        `${isEnglish ? 'Topic' : 'Chủ đề'}: ${topicLabel}`,
        `${isEnglish ? 'Reply email' : 'Email liên hệ'}: ${email.trim() || user?.email || 'N/A'}`,
        `${isEnglish ? 'User ID' : 'Mã tài khoản'}: ${user?.user_id || 'Guest'}`,
        '',
        message.trim(),
      ]
      const mailtoUrl = `mailto:support@lingosphere.edu.vn?subject=${subject}&body=${encodeURIComponent(bodyLines.join('\n'))}`
      const canOpen = await Linking.canOpenURL(mailtoUrl)
      if (!canOpen) {
        showToast({
          type: 'warning',
          message: isEnglish
            ? 'No email app found. Please contact support@lingosphere.edu.vn directly.'
            : 'Thiết bị chưa cài ứng dụng email. Vui lòng gửi trực tiếp đến support@lingosphere.edu.vn.',
        })
        return
      }
      await Linking.openURL(mailtoUrl)
      setMessage('')
      onClose()
      showToast({
        type: 'info',
        message: isEnglish
          ? 'Opened your email app to send the support request.'
          : 'Đã mở ứng dụng email để bạn gửi yêu cầu hỗ trợ.',
      })
    } catch {
      showToast({
        type: 'error',
        message: isEnglish
          ? 'Could not open email app. Please email support@lingosphere.edu.vn.'
          : 'Không thể mở ứng dụng email. Vui lòng liên hệ support@lingosphere.edu.vn.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/50"
      >
        <View className="bg-surface rounded-t-3xl p-5 max-h-[85%] border-t border-slate-200 shadow-xl">
          <View className="flex-row items-center justify-between pb-3 border-b border-slate-100">
            <View className="flex-row items-center gap-2.5">
              <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                <MessageSquare size={16} color="#2B35CE" />
              </View>
              <Text className="text-base font-black text-slate-800">
                {isEnglish ? 'Submit Support Request' : 'Gửi yêu cầu hỗ trợ'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} className="p-1 rounded-full active:bg-slate-100">
              <X size={18} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="py-4 space-y-4">
            <View>
              <Text className="text-xs font-bold text-slate-700 mb-2">
                {isEnglish ? 'Select Topic:' : 'Chủ đề cần hỗ trợ:'}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {TOPICS.map((topic) => {
                  const isSelected = selectedTopic === topic.id
                  return (
                    <TouchableOpacity
                      key={topic.id}
                      onPress={() => setSelectedTopic(topic.id)}
                      className={`px-3 py-1.5 rounded-xl border ${
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-slate-200 active:bg-slate-50'
                      }`}
                      activeOpacity={0.7}
                    >
                      <Text
                        className={`text-[11px] font-bold ${
                          isSelected ? 'text-white font-black' : 'text-slate-600'
                        }`}
                      >
                        {isEnglish ? topic.labelEn : topic.labelVi}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>

            <View>
              <Text className="text-xs font-bold text-slate-700 mb-1.5">
                {isEnglish ? 'Contact Email:' : 'Email nhận phản hồi:'}
              </Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="your.email@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                className="bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-slate-800 font-semibold"
              />
            </View>

            <View>
              <Text className="text-xs font-bold text-slate-700 mb-1.5">
                {isEnglish ? 'Detailed Description:' : 'Mô tả chi tiết thắc mắc hoặc sự cố:'}
              </Text>
              <TextInput
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholder={
                  isEnglish
                    ? 'Please describe your problem in detail...'
                    : 'Vui lòng mô tả chi tiết vấn đề bạn đang gặp phải (ví dụ: mã giao dịch, tên bài học, thời điểm xảy ra lỗi)...'
                }
                placeholderTextColor="#94a3b8"
                className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs text-slate-800 min-h-[100px] font-medium"
              />
            </View>

            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              className={`rounded-2xl py-3.5 flex-row items-center justify-center gap-2 shadow-xs ${
                submitting ? 'bg-indigo-400' : 'bg-primary active:bg-primaryHover'
              }`}
              activeOpacity={0.8}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <Send size={16} color="#ffffff" />
                  <Text className="text-xs font-black text-white">
                    {isEnglish ? 'Send Ticket Now' : 'Gửi yêu cầu ngay'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
