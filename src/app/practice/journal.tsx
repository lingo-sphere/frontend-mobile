// Màn hình Nhật ký tiếng Anh hàng ngày kết hợp Gia sư AI chấm điểm và sửa lỗi
import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Sparkles,
  BookCheck,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  History,
  RotateCcw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { useDailyJournalPromptQuery } from '@/features/practice/hooks/use.practice.query'

interface JournalEvaluation {
  overall_score?: number
  word_count?: number
  corrected_text?: string
  improved_version?: string
  grammar_feedback?: string[]
  vocabulary_suggestions?: string[]
  teacher_advice?: string
}

const MOODS = [
  { id: 'happy', label: '😊 Vui vẻ' },
  { id: 'relaxed', label: '😌 Thư thái' },
  { id: 'thoughtful', label: '🤔 Suy ngẫm' },
  { id: 'energetic', label: '⚡ Năng lượng' },
]

export default function DailyJournalScreen() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const { data: promptData } = useDailyJournalPromptQuery()

  const [entryText, setEntryText] = useState('')
  const [selectedMood, setSelectedMood] = useState('happy')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [evaluation, setEvaluation] = useState<JournalEvaluation | null>(null)
  const [activeTab, setActiveTab] = useState<'WRITE' | 'HISTORY'>('WRITE')
  const [historyList, setHistoryList] = useState<Array<Record<string, unknown>>>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const wordCount = useMemo(() => {
    return entryText.trim().split(/\s+/).filter(Boolean).length
  }, [entryText])

  const promptTitle = promptData?.topic_vi || 'Kỷ niệm đáng nhớ trong tuần'
  const promptEn = promptData?.topic_en || 'Write about a memorable experience you had this week and what lessons you learned from it.'

  const handleSubmit = async () => {
    if (wordCount < 10) {
      Alert.alert('Chưa đủ độ dài', 'Vui lòng viết tối thiểu 10 từ tiếng Anh để AI có thể đánh giá chuẩn xác.')
      return
    }

    if (!isAuthenticated) {
      Alert.alert('Đăng nhập', 'Vui lòng đăng nhập để nộp bài và nhận phản hồi chi tiết từ Gia sư AI.')
      return
    }

    try {
      setIsSubmitting(true)
      const res = await practiceService.submitDailyJournal({
        entry_text: entryText,
        prompt_id: promptData?.id,
        mood: selectedMood,
      })

      if (res) {
        setEvaluation(res as unknown as JournalEvaluation)
      }
    } catch {
      Alert.alert('Lỗi', 'Không thể kết nối đến hệ thống đánh giá AI. Vui lòng thử lại sau.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const loadHistory = async () => {
    if (!isAuthenticated) return
    try {
      setLoadingHistory(true)
      const res = await practiceService.getDailyJournalHistory({ limit: 15 })
      setHistoryList(res || [])
    } catch {
      Alert.alert('Lỗi', 'Không thể tải lịch sử nhật ký')
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'HISTORY') {
      loadHistory()
    }
  }, [activeTab])

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-[17px] font-bold text-[#0f172a]">Nhật ký tiếng Anh hàng ngày</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Luyện viết phản xạ cùng Gia sư AI</Text>
        </View>
        <TouchableOpacity
          onPress={() => setActiveTab(activeTab === 'WRITE' ? 'HISTORY' : 'WRITE')}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <History
            size={20}
            color={activeTab === 'HISTORY' ? theme.colors.primary : theme.colors.textTertiary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4">
        {activeTab === 'HISTORY' ? (
          <View className="gap-3">
            <Text className="text-base font-bold text-[#0f172a]">Các bài nhật ký đã viết</Text>
            {loadingHistory ? (
              <ActivityIndicator size="large" color={theme.colors.primary} className="mt-8" />
            ) : historyList.length === 0 ? (
              <View className="items-center py-10">
                <Text className="text-base font-bold text-[#0f172a]">Chưa có bài nhật ký nào</Text>
                <Text className="text-[13px] text-[#64748b] mt-1.5 text-center">
                  Hãy viết trang nhật ký đầu tiên để theo dõi sự tiến bộ hàng ngày.
                </Text>
                <TouchableOpacity
                  className="mt-4 bg-[#059669] px-4.5 py-2.5 rounded-xl"
                  onPress={() => setActiveTab('WRITE')}
                  activeOpacity={0.8}
                >
                  <Text className="text-white text-sm font-bold">Viết nhật ký ngay</Text>
                </TouchableOpacity>
              </View>
            ) : (
              historyList.map((item, idx) => (
                <View key={idx} className="bg-white rounded-xl p-3.5 border border-[#e2e8f0] gap-2">
                  <View className="flex-row justify-between items-center">
                    <Text className="text-xs text-[#94a3b8]">
                      {item.created_at
                        ? new Date(String(item.created_at)).toLocaleDateString('vi-VN')
                        : 'Mới đây'}
                    </Text>
                    {item.overall_score ? (
                      <View className="bg-[#ecfdf5] px-2 py-0.5 rounded-md">
                        <Text className="text-[11px] font-bold text-[#059669]">
                          {String(item.overall_score)}/10
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-[13px] text-[#0f172a] leading-[18px]" numberOfLines={3}>
                    {String(item.entry_text || item.content || '')}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : (
          <>
            <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] gap-2">
              <View className="flex-row items-center gap-1.5">
                <BookCheck size={16} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-[#059669] uppercase">Chủ đề hôm nay</Text>
              </View>
              <Text className="text-[17px] font-bold text-[#0f172a]">{promptTitle}</Text>
              <Text className="text-sm italic text-[#64748b] leading-5">"{promptEn}"</Text>

              <View className="flex-row flex-wrap gap-2 mt-1">
                <Text className="text-[11px] text-[#94a3b8] bg-[#f8fafc] px-2 py-1 rounded-md">💡 Viết từ 30-100 từ</Text>
                <Text className="text-[11px] text-[#94a3b8] bg-[#f8fafc] px-2 py-1 rounded-md">💡 Sử dụng thì quá khứ/hiện tại</Text>
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-[13px] font-semibold text-[#64748b]">Tâm trạng hôm nay của bạn:</Text>
              <View className="flex-row flex-wrap gap-2">
                {MOODS.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    className={`border px-3 py-1.5 rounded-full ${
                      selectedMood === m.id ? 'bg-[#ecfdf5] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                    }`}
                    onPress={() => setSelectedMood(m.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`text-xs ${
                        selectedMood === m.id ? 'text-[#059669] font-bold' : 'text-[#64748b]'
                      }`}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] gap-3">
              <View className="flex-row justify-between items-center">
                <Text className="text-sm font-bold text-[#0f172a]">Trang viết của bạn</Text>
                <Text
                  className={`text-xs font-semibold ${
                    wordCount >= 10 ? 'text-[#16a34a]' : 'text-[#94a3b8]'
                  }`}
                >
                  {wordCount} từ (tối thiểu 10 từ)
                </Text>
              </View>

              <TextInput
                className="h-[140px] bg-[#f8fafc] rounded-xl p-3 text-sm text-[#0f172a] border border-[#f1f5f9] leading-5"
                multiline
                placeholder="Hôm nay bạn trải qua những điều gì? Hãy viết bằng tiếng Anh tại đây..."
                placeholderTextColor={theme.colors.textTertiary}
                value={entryText}
                onChangeText={setEntryText}
                textAlignVertical="top"
              />

              <TouchableOpacity
                className={`flex-row items-center justify-center bg-[#059669] py-3 rounded-xl ${
                  (wordCount < 10 || isSubmitting) ? 'opacity-50' : ''
                }`}
                onPress={handleSubmit}
                disabled={wordCount < 10 || isSubmitting}
                activeOpacity={0.8}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Sparkles size={16} color="#FFF" className="mr-1.5" />
                    <Text className="text-white text-[15px] font-bold">Gia sư AI Chấm bài</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {evaluation ? (
              <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] gap-3.5">
                <View className="flex-row items-center gap-3">
                  <View className="flex-row items-baseline bg-[#ecfdf5] px-3 py-1.5 rounded-xl">
                    <Text className="text-2xl font-extrabold text-[#059669]">
                      {evaluation.overall_score || 8.5}
                    </Text>
                    <Text className="text-xs text-[#059669] ml-0.5">/10</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-base font-bold text-[#0f172a]">Đánh giá từ Gia sư AI</Text>
                    <Text className="text-xs text-[#94a3b8] mt-0.5">
                      Đã phân tích {evaluation.word_count || wordCount} từ
                    </Text>
                  </View>
                </View>

                {evaluation.corrected_text || evaluation.improved_version ? (
                  <View className="bg-[#ecfdf5] rounded-xl p-3 border border-[#a7f3d0] gap-1.5">
                    <View className="flex-row items-center gap-1.5">
                      <CheckCircle2 size={16} color={theme.colors.success} />
                      <Text className="text-[13px] font-bold text-[#0f172a]">Bản viết trau chuốt chuẩn xác</Text>
                    </View>
                    <Text className="text-[13px] text-[#0f172a] leading-[19px]">
                      {evaluation.corrected_text || evaluation.improved_version}
                    </Text>
                  </View>
                ) : null}

                {evaluation.grammar_feedback && evaluation.grammar_feedback.length > 0 ? (
                  <View className="bg-[#fffbeb] rounded-xl p-3 border border-[#fde68a] gap-1.5">
                    <View className="flex-row items-center gap-1.5">
                      <AlertTriangle size={16} color={theme.colors.warning} />
                      <Text className="text-[13px] font-bold text-[#0f172a]">Nhận xét Ngữ pháp</Text>
                    </View>
                    {evaluation.grammar_feedback.map((item, idx) => (
                      <Text key={idx} className="text-[13px] text-[#64748b] leading-[18px] ml-1.5">
                        • {item}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {evaluation.teacher_advice ? (
                  <View className="bg-[#ecfdf5] rounded-xl p-3 border border-[#e2e8f0] gap-1.5">
                    <View className="flex-row items-center gap-1.5">
                      <Lightbulb size={16} color={theme.colors.primary} />
                      <Text className="text-[13px] font-bold text-[#0f172a]">Lời khuyên tiến bộ</Text>
                    </View>
                    <Text className="text-[13px] text-[#0f172a] leading-[18px]">{evaluation.teacher_advice}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  className="flex-row items-center justify-center py-2.5 rounded-xl bg-[#ecfdf5]"
                  onPress={() => {
                    setEvaluation(null)
                    setEntryText('')
                  }}
                  activeOpacity={0.8}
                >
                  <RotateCcw size={16} color={theme.colors.primary} className="mr-1.5" />
                  <Text className="text-sm font-bold text-[#059669]">Viết bài nhật ký mới</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
