// Màn hình quản lý Sổ tay câu sai Mistake Vault và ôn tập ngắt quãng SRS
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  BookOpen,
  Sparkles,
  AlertCircle,
  HelpCircle,
  RefreshCw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  useMyMistakesQuery,
  useReviewMistakeMutation,
  useDeleteMistakeMutation,
} from '@/features/practice/hooks/use.mistake.query'
import {
  MistakeStatus,
  type UserMistakeItem,
} from '@/features/practice/types/mistake'

export default function MistakesScreen() {
  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'DUE' | 'NEED_PRACTICE' | 'MASTERED'>('ALL')
  const { data: mistakesData, isLoading, isError, refetch } = useMyMistakesQuery()
  const reviewMutation = useReviewMistakeMutation()
  const deleteMutation = useDeleteMistakeMutation()

  const summary = mistakesData?.summary || {
    total_all: 0,
    total_due_today: 0,
    total_need_practice: 0,
    total_practicing: 0,
    total_mastered: 0,
  }

  const allItems = mistakesData?.items || []
  const filteredItems = allItems.filter((item) => {
    if (selectedFilter === 'DUE') {
      const now = new Date()
      return item.next_due_at ? new Date(item.next_due_at) <= now : false
    }
    if (selectedFilter === 'NEED_PRACTICE') {
      return item.status === MistakeStatus.NEED_PRACTICE
    }
    if (selectedFilter === 'MASTERED') {
      return item.status === MistakeStatus.MASTERED
    }
    return true
  })

  const handleDeleteMistake = (id: string) => {
    Alert.alert('Xóa câu sai', 'Bạn có chắc muốn xóa câu hỏi này khỏi sổ tay?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(id),
      },
    ])
  }

  const handleReviewAnswer = (item: UserMistakeItem, option: string) => {
    const isCorrect = option === item.correct_answer
    reviewMutation.mutate({
      mistakeId: item._id,
      payload: {
        is_correct: isCorrect,
        user_answer: option,
      },
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.warning} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải sổ tay câu sai...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải sổ tay câu sai</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#f59e0b] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" className="mr-1.5" />
          <Text className="text-sm font-semibold text-white">Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-bold text-[#0f172a]">Sổ tay câu sai (Mistake Vault)</Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">{summary.total_all} câu cần ghi nhớ</Text>
        </View>
        <View className="w-10" />
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item._id}
        contentContainerClassName="p-4 pb-12"
        ListHeaderComponent={
          <View>
            <View className="flex-row gap-2 mb-4">
              <View className="flex-1 bg-white p-4 rounded-lg items-center border border-[#e2e8f0]">
                <Text className="text-lg font-extrabold text-[#0f172a]">{summary.total_all}</Text>
                <Text className="text-[11px] text-[#64748b] mt-1">Tổng số</Text>
              </View>
              <View className="flex-1 bg-white p-4 rounded-lg items-center border border-[#f59e0b]">
                <Text className="text-lg font-extrabold text-[#f59e0b]">
                  {summary.total_due_today}
                </Text>
                <Text className="text-[11px] text-[#64748b] mt-1">Cần ôn hôm nay</Text>
              </View>
              <View className="flex-1 bg-white p-4 rounded-lg items-center border border-[#10b981]">
                <Text className="text-lg font-extrabold text-[#10b981]">
                  {summary.total_mastered}
                </Text>
                <Text className="text-[11px] text-[#64748b] mt-1">Đã nắm vững</Text>
              </View>
            </View>

            <View className="flex-row flex-wrap gap-1.5 mb-4">
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${
                  selectedFilter === 'ALL' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                }`}
                onPress={() => setSelectedFilter('ALL')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedFilter === 'ALL' ? 'text-white' : 'text-[#64748b]'}`}>
                  Tất cả
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${
                  selectedFilter === 'DUE' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                }`}
                onPress={() => setSelectedFilter('DUE')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedFilter === 'DUE' ? 'text-white' : 'text-[#64748b]'}`}>
                  Ôn hôm nay ({summary.total_due_today})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${
                  selectedFilter === 'NEED_PRACTICE' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                }`}
                onPress={() => setSelectedFilter('NEED_PRACTICE')}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs font-semibold ${
                    selectedFilter === 'NEED_PRACTICE' ? 'text-white' : 'text-[#64748b]'
                  }`}
                >
                  Cần rèn luyện
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${
                  selectedFilter === 'MASTERED' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                }`}
                onPress={() => setSelectedFilter('MASTERED')}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs font-semibold ${
                    selectedFilter === 'MASTERED' ? 'text-white' : 'text-[#64748b]'
                  }`}
                >
                  Đã thuộc
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View className="bg-white rounded-xl p-4 border border-[#e2e8f0] mb-4">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1 bg-[#ecfdf5] px-2 py-0.5 rounded">
                <BookOpen size={12} color={theme.colors.primary} />
                <Text className="text-[11px] font-bold text-[#059669]">{item.topic_name_vi || item.topic_tags?.[0] || 'TOEIC'}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDeleteMistake(item._id)}
                className="p-1"
                activeOpacity={0.7}
              >
                <Trash2 size={16} color={theme.colors.textTertiary} />
              </TouchableOpacity>
            </View>

            <Text className="text-[15px] font-bold text-[#0f172a] leading-[22px] mb-2.5">{item.question_text}</Text>

            <View className="bg-[#f8fafc] p-2.5 rounded-lg gap-1.5 mb-2.5">
              <View className="flex-row items-center gap-1.5">
                <XCircle size={16} color={theme.colors.error} />
                <Text className="text-[13px] text-[#ef4444] font-semibold">Bạn đã chọn: {item.user_answer}</Text>
              </View>
              <View className="flex-row items-center gap-1.5">
                <CheckCircle2 size={16} color={theme.colors.success} />
                <Text className="text-[13px] text-[#16a34a] font-semibold">Đáp án đúng: {item.correct_answer}</Text>
              </View>
            </View>

            {item.explanation ? (
              <View className="flex-row gap-1.5 bg-[#ecfdf5] p-2.5 rounded-lg mb-2.5">
                <Sparkles size={14} color={theme.colors.primary} />
                <Text className="flex-1 text-xs text-[#059669] leading-[18px]">{item.explanation}</Text>
              </View>
            ) : null}

            {item.options && item.options.length > 0 && (
              <View className="mb-2.5">
                <Text className="text-xs font-semibold text-[#64748b] mb-1.5">Ôn tập lại nhanh:</Text>
                <View className="flex-row flex-wrap gap-2">
                  {item.options.map((opt) => (
                    <TouchableOpacity
                      key={opt}
                      className="flex-1 min-w-[45%] bg-white border border-[#e2e8f0] py-2 px-3 rounded-lg items-center"
                      onPress={() => handleReviewAnswer(item, opt)}
                      activeOpacity={0.75}
                    >
                      <Text className="text-[13px] font-semibold text-[#0f172a]">{opt}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View className="flex-row items-center gap-1 mt-1 pt-2 border-t border-[#e2e8f0]">
              <Clock size={12} color={theme.colors.textTertiary} />
              <Text className="text-[11px] text-[#94a3b8]">
                Lần ôn tiếp: {new Date(item.next_due_at).toLocaleDateString('vi-VN')} • Đúng liên tiếp:{' '}
                {item.consecutive_correct}
              </Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View className="p-8 items-center justify-center">
            <HelpCircle size={44} color={theme.colors.textTertiary} />
            <Text className="text-base font-bold text-[#0f172a] mt-3">Không có câu sai nào</Text>
            <Text className="text-[13px] text-[#64748b] text-center mt-1 leading-[18px]">
              Tuyệt vời! Bạn không có câu sai nào trong danh mục này. Hãy tiếp tục làm bài thi và luyện tập!
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}
