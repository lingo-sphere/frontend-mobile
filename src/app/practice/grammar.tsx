// Màn hình Thư viện Ngữ pháp TOEIC trọng điểm tra cứu lý thuyết ví dụ và cấu trúc câu
import React, { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Lightbulb,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useGrammarPointsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendGrammarPoint } from '@/features/vocabulary/services/vocabulary.service'

function GrammarItemCard({ item }: { item: BackendGrammarPoint }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0]">
      <TouchableOpacity
        className="flex-row justify-between items-start"
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View className="flex-1 mr-2.5">
          <View className="flex-row gap-1.5 mb-1.5">
            <View className="bg-[#ecfdf5] px-2 py-0.5 rounded-md">
              <Text className="text-[11px] font-bold text-[#059669]">{item.cefr_level || 'B1'}</Text>
            </View>
            <View className="bg-[#f8fafc] px-2 py-0.5 rounded-md">
              <Text className="text-[11px] font-semibold text-[#94a3b8]">{item.category}</Text>
            </View>
          </View>
          <Text className="text-base font-bold text-[#0f172a]">{item.title_vi || item.title_en}</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{item.title_en}</Text>
        </View>

        {expanded ? (
          <ChevronUp size={20} color={theme.colors.textTertiary} />
        ) : (
          <ChevronDown size={20} color={theme.colors.textTertiary} />
        )}
      </TouchableOpacity>

      {item.structure_form ? (
        <View className="mt-2.5 bg-[#f8fafc] rounded-lg p-2.5 border border-[#f1f5f9]">
          <Text className="text-[11px] text-[#94a3b8] font-semibold">Cấu trúc:</Text>
          <Text className="text-[13px] font-bold text-[#059669] font-mono mt-0.5">{item.structure_form}</Text>
        </View>
      ) : null}

      {expanded ? (
        <View className="mt-3.5 pt-3 border-t border-[#f1f5f9] gap-3">
          {item.rule_vi || item.description_vi ? (
            <View className="gap-1">
              <Text className="text-[13px] font-bold text-[#0f172a]">Quy tắc & Cách dùng:</Text>
              <Text className="text-[13px] text-[#64748b] leading-[19px]">
                {item.rule_vi || item.description_vi || item.description_en}
              </Text>
            </View>
          ) : null}

          {item.examples && item.examples.length > 0 ? (
            <View className="gap-1.5">
              <Text className="text-[13px] font-bold text-[#0f172a]">Ví dụ minh họa:</Text>
              {item.examples.map((ex, idx) => (
                <View key={idx} className="bg-[#f8fafc] rounded-lg p-2.5 gap-0.5">
                  <Text className="text-[13px] font-semibold text-[#0f172a]">{ex.sentence_en}</Text>
                  {ex.sentence_vi ? (
                    <Text className="text-xs text-[#94a3b8]">{ex.sentence_vi}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {item.common_mistakes ? (
            <View className="bg-[#fffbeb] rounded-lg p-2.5 border border-[#fde68a] gap-1">
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={15} color={theme.colors.warning} />
                <Text className="text-xs font-bold text-[#d97706]">Lỗi sai thường gặp</Text>
              </View>
              <Text className="text-xs text-[#64748b] leading-[17px]">{item.common_mistakes}</Text>
            </View>
          ) : null}

          {item.usage_notes ? (
            <View className="bg-[#ecfdf5] rounded-lg p-2.5 border border-[#e2e8f0] gap-1">
              <View className="flex-row items-center gap-1.5">
                <Lightbulb size={15} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-[#059669]">Mẹo thi TOEIC</Text>
              </View>
              <Text className="text-xs text-[#64748b] leading-[17px]">{item.usage_notes}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export default function GrammarLibraryScreen() {
  const { data: grammarList = [], isLoading } = useGrammarPointsQuery()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  const categories = useMemo(() => {
    const set = new Set<string>()
    grammarList.forEach((g) => {
      if (g.category) set.add(g.category)
    })
    return ['ALL', ...Array.from(set)]
  }, [grammarList])

  const filteredList = useMemo(() => {
    return grammarList.filter((g) => {
      const matchCat = selectedCategory === 'ALL' || g.category === selectedCategory
      const query = searchQuery.trim().toLowerCase()
      const matchQuery =
        !query ||
        g.title_en?.toLowerCase().includes(query) ||
        g.title_vi?.toLowerCase().includes(query) ||
        g.structure_form?.toLowerCase().includes(query)
      return matchCat && matchQuery
    })
  }, [grammarList, selectedCategory, searchQuery])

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
          <Text className="text-lg font-bold text-[#0f172a]">Ngữ pháp TOEIC</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Trọng điểm Part 5 & Part 6</Text>
        </View>
        <View className="w-10" />
      </View>

      <View className="px-4 pt-3 pb-2 bg-white border-b border-[#f1f5f9] gap-2.5">
        <View className="flex-row items-center bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 h-[42px]">
          <Search size={18} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-sm text-[#0f172a]"
            placeholder="Tìm điểm ngữ pháp, thì, liên từ..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(cat) => cat}
          contentContainerClassName="gap-2 pb-1"
          renderItem={({ item }) => (
            <TouchableOpacity
              className={`px-3.5 py-1.5 rounded-full border ${
                selectedCategory === item
                  ? 'bg-[#059669] border-[#059669]'
                  : 'bg-[#f8fafc] border-[#e2e8f0]'
              }`}
              onPress={() => setSelectedCategory(item)}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-semibold ${
                  selectedCategory === item ? 'text-white' : 'text-[#64748b]'
                }`}
              >
                {item === 'ALL' ? 'Tất cả' : item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải danh sách điểm ngữ pháp...</Text>
        </View>
      ) : filteredList.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <BookOpen size={48} color={theme.colors.textTertiary} />
          <Text className="text-base font-bold text-[#0f172a] mt-3.5">Không tìm thấy điểm ngữ pháp</Text>
          <Text className="text-[13px] text-[#64748b] text-center mt-1.5">
            Thử tìm kiếm với từ khóa khác hoặc chuyển sang danh mục khác.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 gap-3"
          renderItem={({ item }) => <GrammarItemCard item={item} />}
        />
      )}
    </SafeAreaView>
  )
}
