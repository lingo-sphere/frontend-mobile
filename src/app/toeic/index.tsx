// Màn hình danh sách đề thi TOEIC phân loại Full Test và luyện từng Part
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  Clock,
  HelpCircle,
  Award,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FileText,
  History,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamsQuery, useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'

export default function ToeicExamListScreen() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const { data: exams, isLoading, isError, refetch } = useToeicExamsQuery()
  const { data: placementExams } = useActivePlacementExamsQuery()

  const allExams = useMemo(() => {
    const map = new Map<string, BackendToeicExam>()
    ;(exams || []).forEach((e) => map.set(e._id, e))
    ;(placementExams || []).forEach((e) => map.set(e._id, e))
    return Array.from(map.values())
  }, [exams, placementExams])

  const filteredExams = allExams.filter((exam) => {
    const matchesSearch =
      exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exam.code && exam.code.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesType =
      selectedType === 'ALL' ||
      (selectedType === 'FULL_TEST' && exam.exam_type === 'FULL_TEST' && !exam.is_system_placement) ||
      (selectedType === 'MINI_TEST' && exam.exam_type !== 'FULL_TEST' && !exam.is_system_placement) ||
      (selectedType === 'PLACEMENT' && exam.is_system_placement)
    return matchesSearch && matchesType
  })

  const primaryPlacement = placementExams && placementExams.length > 0 ? placementExams[0] : null

  const handleStartExam = (exam: BackendToeicExam) => {
    router.push({
      pathname: '/toeic/[examId]',
      params: { examId: exam._id },
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải danh sách đề thi TOEIC...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải danh sách đề thi</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#059669] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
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
          <Text className="text-base font-bold text-[#0f172a]">Phòng thi TOEIC Online</Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">Chuẩn cấu trúc ETS 200 câu • 120 phút</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/toeic/history')}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <History size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredExams}
        keyExtractor={(item) => item._id}
        contentContainerClassName="p-4 pb-12"
        ListHeaderComponent={
          <View>
            <View className="flex-row items-center bg-white rounded-lg px-3 h-11 border border-[#e2e8f0] mb-4">
              <Search size={18} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 text-sm text-[#0f172a] ml-2"
                placeholder="Tìm đề thi theo tên, mã đề (ETS 2024, Test 1...)"
                placeholderTextColor={theme.colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            {primaryPlacement && (
              <TouchableOpacity
                className="bg-gradient-to-r bg-[#4338ca] p-4 rounded-xl mb-4 border border-[#3730a3]"
                onPress={() => handleStartExam(primaryPlacement)}
                activeOpacity={0.88}
              >
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-1.5 bg-white/20 px-2.5 py-0.5 rounded-full">
                    <Sparkles size={12} color="#ffffff" />
                    <Text className="text-[11px] font-bold text-white">ĐỀ XUẤT ĐẦU VÀO</Text>
                  </View>
                  <Text className="text-xs font-semibold text-white/80">
                    {primaryPlacement.duration_minutes || 60} phút
                  </Text>
                </View>
                <Text className="text-base font-bold text-white mb-1">
                  {primaryPlacement.title || 'Bài thi Đánh giá Trình độ Phân loại'}
                </Text>
                <Text className="text-xs text-white/80 leading-4 mb-3">
                  Xác định chuẩn xác trình độ hiện tại của bạn để nhận lộ trình học tập cá nhân hóa.
                </Text>
                <View className="flex-row items-center justify-between">
                  <Text className="text-xs font-semibold text-[#86efac]">
                    Miễn phí • Đầy đủ Listening & Reading
                  </Text>
                  <View className="flex-row items-center gap-1 bg-white px-3 py-1.5 rounded-lg">
                    <Text className="text-xs font-bold text-[#4338ca]">Vào thi ngay</Text>
                    <ChevronRight size={14} color="#4338ca" />
                  </View>
                </View>
              </TouchableOpacity>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-row gap-2 mb-4">
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${selectedType === 'ALL' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}
                onPress={() => setSelectedType('ALL')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedType === 'ALL' ? 'text-white' : 'text-[#64748b]'}`}>
                  Tất cả ({allExams.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${selectedType === 'PLACEMENT' ? 'bg-[#4338ca] border-[#4338ca]' : 'bg-white border-[#e2e8f0]'}`}
                onPress={() => setSelectedType('PLACEMENT')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedType === 'PLACEMENT' ? 'text-white' : 'text-[#64748b]'}`}>
                  Thi phân loại ({placementExams?.length || 0})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${selectedType === 'FULL_TEST' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}
                onPress={() => setSelectedType('FULL_TEST')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedType === 'FULL_TEST' ? 'text-white' : 'text-[#64748b]'}`}>
                  Full Test (120 phút)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-3 py-1.5 rounded-full border ${selectedType === 'MINI_TEST' ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}
                onPress={() => setSelectedType('MINI_TEST')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-semibold ${selectedType === 'MINI_TEST' ? 'text-white' : 'text-[#64748b]'}`}>
                  Mini Test & Rút gọn
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            className="bg-white rounded-xl p-4 border border-[#e2e8f0] mb-4"
            onPress={() => handleStartExam(item)}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1 bg-[#ecfdf5] px-2 py-0.5 rounded">
                <FileText size={12} color={theme.colors.primary} />
                <Text className="text-[11px] font-bold text-[#059669]">{item.code || 'TOEIC ETS'}</Text>
              </View>
              <View className="bg-[#fffbeb] px-2 py-0.5 rounded">
                <Text className="text-[10px] font-bold text-[#d97706]">
                  {item.exam_type === 'FULL_TEST' ? '200 CÂU' : `${item.total_questions} CÂU`}
                </Text>
              </View>
            </View>

            <Text className="text-base font-bold text-[#0f172a] leading-5 mb-1">{item.title}</Text>
            {item.description ? (
              <Text className="text-[13px] text-[#64748b] leading-[18px] mb-2.5" numberOfLines={2}>
                {item.description}
              </Text>
            ) : null}

            <View className="flex-row items-center justify-between pt-2.5 border-t border-[#e2e8f0]">
              <View className="flex-row items-center gap-1.5">
                <Clock size={14} color={theme.colors.textSecondary} />
                <Text className="text-xs text-[#64748b] font-medium">{item.duration_minutes} phút</Text>
                <Text className="text-xs text-[#94a3b8]">•</Text>
                <Award size={14} color={theme.colors.streak} />
                <Text className="text-xs text-[#64748b] font-medium">{item.attempts_count ?? 0} lượt thi</Text>
              </View>

              <View className="flex-row items-center gap-1 bg-[#059669] px-3 py-1.5 rounded-md">
                <Text className="text-xs font-bold text-white">Vào thi</Text>
                <ChevronRight size={14} color="#ffffff" />
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View className="p-8 items-center justify-center">
            <HelpCircle size={44} color={theme.colors.textTertiary} />
            <Text className="text-base font-bold text-[#0f172a] mt-3">Không tìm thấy đề thi phù hợp</Text>
            <Text className="text-[13px] text-[#64748b] text-center mt-1 leading-[18px]">
              Thử tìm kiếm với từ khóa khác hoặc chuyển sang danh mục khác.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}
