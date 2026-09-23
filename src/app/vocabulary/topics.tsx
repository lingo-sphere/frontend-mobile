// Màn hình khám phá danh mục chủ đề từ vựng phân loại theo trình độ CEFR và tìm kiếm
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
  BookOpen,
  Sparkles,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FolderOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTopicsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendTopic } from '@/features/vocabulary/services/vocabulary.service'

const CEFR_LEVELS = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

export default function VocabularyTopicsScreen() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL')

  const {
    data: topics = [],
    isLoading,
    isError,
    refetch,
  } = useTopicsQuery(selectedLevel !== 'ALL' ? { cefr_level: selectedLevel } : undefined)

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const matchSearch =
        t.name_vi.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.name_en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.slug.toLowerCase().includes(searchQuery.toLowerCase())
      return matchSearch
    })
  }, [topics, searchQuery])

  const getCefrBadgeStyle = (level: string) => {
    switch (level.toUpperCase()) {
      case 'A1':
      case 'A2':
        return 'bg-[#ecfdf5] border-[#a7f3d0] text-[#059669]'
      case 'B1':
      case 'B2':
        return 'bg-[#eff6ff] border-[#bfdbfe] text-[#2563eb]'
      case 'C1':
      case 'C2':
        return 'bg-[#faf5ff] border-[#e9d5ff] text-[#7c3aed]'
      default:
        return 'bg-[#f1f5f9] border-[#cbd5e1] text-[#475569]'
    }
  }

  const handleSelectTopic = (topic: BackendTopic) => {
    router.push({
      pathname: '/(tabs)/vocabulary',
    })
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải danh mục chủ đề từ vựng...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải danh sách chủ đề</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">
          Vui lòng kiểm tra kết nối mạng và thử lại
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-[#059669] px-5 py-2.5 rounded-lg"
          onPress={() => refetch()}
          activeOpacity={0.8}
        >
          <RefreshCw size={18} color="#ffffff" className="mr-1.5" />
          <Text className="text-sm font-semibold text-white">Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-bold text-[#0f172a]">Chủ Đề Từ Vựng</Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">Xây dựng vốn từ theo khung chuẩn CEFR</Text>
        </View>
        <View className="w-10" />
      </View>

      <FlatList
        data={filteredTopics}
        keyExtractor={(item) => item._id}
        contentContainerClassName="p-4 pb-12"
        ListHeaderComponent={
          <View className="mb-3">
            <View className="flex-row items-center bg-white rounded-lg px-3 h-11 border border-[#e2e8f0] mb-3">
              <Search size={18} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 text-sm text-[#0f172a] ml-2"
                placeholder="Tìm chủ đề (Công việc, Du lịch, Công nghệ...)"
                placeholderTextColor={theme.colors.textTertiary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-row gap-2 pb-1">
              {CEFR_LEVELS.map((lvl) => {
                const isSelected = selectedLevel === lvl
                return (
                  <TouchableOpacity
                    key={lvl}
                    className={`px-3 py-1.5 rounded-full border ${
                      isSelected ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                    }`}
                    onPress={() => setSelectedLevel(lvl)}
                    activeOpacity={0.8}
                  >
                    <Text className={`text-xs font-semibold ${isSelected ? 'text-white' : 'text-[#64748b]'}`}>
                      {lvl === 'ALL' ? 'Tất cả cấp độ' : `Trình độ ${lvl}`}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            className="bg-white rounded-xl p-4 border border-[#e2e8f0] mb-3"
            onPress={() => handleSelectTopic(item)}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2">
                <View className="w-9 h-9 rounded-lg bg-[#ecfdf5] items-center justify-center">
                  <BookOpen size={18} color={theme.colors.primary} />
                </View>
                <View>
                  <Text className="text-base font-bold text-[#0f172a]">{item.name_vi}</Text>
                  <Text className="text-xs text-[#64748b]">{item.name_en}</Text>
                </View>
              </View>
              <View className={`px-2.5 py-0.5 rounded-full border ${getCefrBadgeStyle(item.cefr_level)}`}>
                <Text className="text-[11px] font-bold">{item.cefr_level}</Text>
              </View>
            </View>

            {item.description_vi ? (
              <Text className="text-xs text-[#64748b] leading-4 mb-3" numberOfLines={2}>
                {item.description_vi}
              </Text>
            ) : null}

            <View className="flex-row items-center justify-between pt-2 border-t border-[#f1f5f9]">
              <View className="flex-row items-center gap-1">
                <Sparkles size={13} color="#f59e0b" />
                <Text className="text-xs font-semibold text-[#0f172a]">{item.lexical_count || 0} từ vựng</Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Text className="text-xs font-bold text-[#059669]">Khám phá</Text>
                <ChevronRight size={14} color="#059669" />
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View className="p-8 items-center justify-center">
            <FolderOpen size={48} color={theme.colors.textTertiary} />
            <Text className="text-base font-bold text-[#0f172a] mt-3">Không tìm thấy chủ đề phù hợp</Text>
            <Text className="text-xs text-[#64748b] text-center mt-1">
              Thử tìm kiếm với từ khóa khác hoặc chọn trình độ khác
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}
