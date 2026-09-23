// Màn hình Lịch sử thi TOEIC hiển thị các bài làm trước đây, điểm số và xem lại chi tiết
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Award,
  Clock,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  FileQuestion,
  Headphones,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'

export default function ToeicHistoryScreen() {
  const { data: history = [], isLoading, isError, refetch } = useToeicExamHistoryQuery()
  const [filterType, setFilterType] = useState<string>('ALL')

  const totalAttempts = history.length
  const highestScore = history.reduce(
    (max, item) => Math.max(max, item.total_scaled_score || 0),
    0,
  )
  const highestListening = history.reduce(
    (max, item) => Math.max(max, item.listening_scaled_score || 0),
    0,
  )
  const highestReading = history.reduce(
    (max, item) => Math.max(max, item.reading_scaled_score || 0),
    0,
  )

  const filteredHistory = history.filter((item) => {
    if (filterType === 'ALL') return true
    if (filterType === 'FULL_TEST') return item.exam_type === 'FULL_TEST'
    if (filterType === 'PLACEMENT') return item.exam_type === 'PLACEMENT' || item.is_system_placement
    return true
  })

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
          <Text className="text-lg font-bold text-[#0f172a]">Lịch sử thi TOEIC</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{totalAttempts} lượt làm bài</Text>
        </View>
        <View className="w-10" />
      </View>

      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refetch}
            colors={[theme.colors.primary]}
          />
        }
        contentContainerClassName="p-4 gap-3"
        ListHeaderComponent={
          <>
            <View className="flex-row gap-2.5 mb-4">
              <View className="flex-1 bg-white rounded-xl p-3 items-center border border-[#e2e8f0]">
                <View className="w-9 h-9 rounded-full bg-[#ecfdf5] items-center justify-center mb-1.5">
                  <Award size={20} color={theme.colors.primary} />
                </View>
                <Text className="text-lg font-extrabold text-[#0f172a]">{highestScore || 0}</Text>
                <Text className="text-[11px] text-[#94a3b8] mt-0.5">Điểm cao nhất</Text>
              </View>

              <View className="flex-1 bg-white rounded-xl p-3 items-center border border-[#e2e8f0]">
                <View className="w-9 h-9 rounded-full bg-[#e0e7ff] items-center justify-center mb-1.5">
                  <Headphones size={20} color="#4f46e5" />
                </View>
                <Text className="text-lg font-extrabold text-[#0f172a]">{highestListening || 0}</Text>
                <Text className="text-[11px] text-[#94a3b8] mt-0.5">Listening max</Text>
              </View>

              <View className="flex-1 bg-white rounded-xl p-3 items-center border border-[#e2e8f0]">
                <View className="w-9 h-9 rounded-full bg-[#fef3c7] items-center justify-center mb-1.5">
                  <BookOpen size={20} color="#d97706" />
                </View>
                <Text className="text-lg font-extrabold text-[#0f172a]">{highestReading || 0}</Text>
                <Text className="text-[11px] text-[#94a3b8] mt-0.5">Reading max</Text>
              </View>
            </View>

            <View className="flex-row gap-2 mb-3.5">
              {[
                { key: 'ALL', label: 'Tất cả' },
                { key: 'FULL_TEST', label: 'Full Test' },
                { key: 'PLACEMENT', label: 'Đầu vào' },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  className={`px-3.5 py-1.5 rounded-full border ${filterType === tab.key ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'}`}
                  onPress={() => setFilterType(tab.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-[13px] font-semibold ${filterType === tab.key ? 'text-white' : 'text-[#64748b]'}`}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text className="mt-2.5 text-sm text-[#64748b]">Đang tải lịch sử thi...</Text>
            </View>
          ) : isError ? (
            <View className="items-center py-10">
              <Text className="text-[15px] text-[#ef4444] font-semibold">Không thể tải lịch sử thi</Text>
              <TouchableOpacity
                className="mt-3 px-4 py-2 rounded-lg bg-[#059669]"
                onPress={() => refetch()}
                activeOpacity={0.8}
              >
                <Text className="text-white text-sm font-semibold">Thử lại</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center px-8 py-12">
              <FileQuestion size={48} color={theme.colors.textTertiary} />
              <Text className="text-[17px] font-bold text-[#0f172a] mt-4">Chưa có bài thi nào</Text>
              <Text className="text-[13px] text-[#64748b] text-center mt-1.5 leading-[18px]">
                Bạn chưa hoàn thành bài thi TOEIC nào. Hãy bắt đầu làm bài để theo dõi tiến độ điểm số.
              </Text>
              <TouchableOpacity
                className="mt-5 bg-[#059669] px-5 py-3 rounded-xl"
                onPress={() => router.push('/toeic')}
                activeOpacity={0.8}
              >
                <Text className="text-white text-[15px] font-bold">Làm đề thi ngay</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => {
          const dateStr = item.submitted_at || item.created_at
          const formattedDate = dateStr
            ? new Date(dateStr).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Mới đây'

          const durationMins = Math.round((item.total_time_seconds || 0) / 60)

          return (
            <TouchableOpacity
              className="bg-white rounded-2xl p-4 border border-[#e2e8f0]"
              onPress={() => router.push(`/toeic/attempt/${item._id}`)}
              activeOpacity={0.8}
            >
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-2.5">
                  <Text className="text-base font-bold text-[#0f172a]">{item.exam_title || item.exam_code}</Text>
                  <Text className="text-xs text-[#94a3b8] mt-1">{formattedDate}</Text>
                </View>
                <View className="flex-row items-baseline bg-[#ecfdf5] px-2.5 py-1 rounded-xl">
                  <Text className="text-xl font-extrabold text-[#059669]">
                    {item.total_scaled_score || 0}
                  </Text>
                  <Text className="text-[11px] text-[#059669] ml-0.5">/990</Text>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-3 mt-3 pt-2.5 border-t border-[#f1f5f9]">
                <View className="flex-row items-center gap-1">
                  <Headphones size={13} color="#4f46e5" />
                  <Text className="text-xs font-semibold text-[#64748b]">
                    LC: {item.listening_scaled_score || 0}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <BookOpen size={13} color="#d97706" />
                  <Text className="text-xs font-semibold text-[#64748b]">
                    RC: {item.reading_scaled_score || 0}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <CheckCircle2 size={13} color={theme.colors.success} />
                  <Text className="text-xs font-semibold text-[#64748b]">
                    {item.correct_questions || 0}/{item.total_questions || 200}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Clock size={13} color={theme.colors.textTertiary} />
                  <Text className="text-xs font-semibold text-[#64748b]">{durationMins}p</Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-[#f1f5f9]">
                <Text className="text-[13px] font-bold text-[#059669]">Xem chi tiết bài làm & giải thích</Text>
                <ChevronRight size={16} color={theme.colors.primary} />
              </View>
            </TouchableOpacity>
          )
        }}
      />
    </SafeAreaView>
  )
}
