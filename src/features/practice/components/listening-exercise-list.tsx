/**
 * @file listening-exercise-list.tsx
 * @description Danh mục bài tập luyện nghe có bộ lọc 6 phân hệ (Part 1, 2, 3, 4, Dictation, Topic),
 * lọc theo độ khó, CEFR level và tìm kiếm bài tập trên Mobile.
 */

import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import {
  Search,
  X,
  Play,
  Clock,
  Filter,
  Camera,
  MessageSquare,
  Users,
  Mic,
  PenTool,
  Grid,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { ListeningTabType } from '@/features/practice/types/listening-practice'
import {
  usePart1QuestionsQuery,
  usePart2QuestionsQuery,
  usePart3ConversationsQuery,
  usePart4TalksQuery,
  useDictationExercisesQuery,
} from '@/features/practice/hooks/use.practice.query'

interface ListeningExerciseListProps {
  initialTab?: ListeningTabType
  onSelectExercise: (type: ListeningTabType, exercise: any) => void
}

const TABS: Array<{ id: ListeningTabType; label: string; icon: any }> = [
  { id: 'PART_1', label: 'Part 1: Tranh', icon: Camera },
  { id: 'PART_2', label: 'Part 2: Hỏi-Đáp', icon: MessageSquare },
  { id: 'PART_3', label: 'Part 3: Hội thoại', icon: Users },
  { id: 'PART_4', label: 'Part 4: Bài nói', icon: Mic },
  { id: 'DICTATION', label: 'Dictation', icon: PenTool },
  { id: 'TOPIC', label: 'Chủ đề', icon: Grid },
]

const DIFFICULTY_LEVELS = [
  { id: 'ALL', label: 'Tất cả độ khó' },
  { id: 'EASY', label: 'Dễ (Easy)' },
  { id: 'MEDIUM', label: 'Vừa (Medium)' },
  { id: 'HARD', label: 'Khó (Hard)' },
]

const CEFR_LEVELS = [
  { id: 'ALL', label: 'Tất cả CEFR' },
  { id: 'A1', label: 'A1' },
  { id: 'A2', label: 'A2' },
  { id: 'B1', label: 'B1' },
  { id: 'B2', label: 'B2' },
  { id: 'C1', label: 'C1' },
]

export function ListeningExerciseList({
  initialTab = 'PART_1',
  onSelectExercise,
}: ListeningExerciseListProps) {
  const [activeTab, setActiveTab] = useState<ListeningTabType>(initialTab)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDifficulty, setSelectedDifficulty] = useState('ALL')
  const [selectedCefr, setSelectedCefr] = useState('ALL')

  // Queries cho từng Part
  const queryParams = {
    page: 1,
    limit: 20,
    difficulty: selectedDifficulty !== 'ALL' ? selectedDifficulty : undefined,
    cefr_level: selectedCefr !== 'ALL' ? selectedCefr : undefined,
  }

  const part1Query = usePart1QuestionsQuery(queryParams, activeTab === 'PART_1')
  const part2Query = usePart2QuestionsQuery(queryParams, activeTab === 'PART_2')
  const part3Query = usePart3ConversationsQuery(queryParams, activeTab === 'PART_3')
  const part4Query = usePart4TalksQuery(queryParams, activeTab === 'PART_4')
  const dictationQuery = useDictationExercisesQuery(queryParams, activeTab === 'DICTATION' || activeTab === 'TOPIC')

  const currentQuery =
    activeTab === 'PART_1'
      ? part1Query
      : activeTab === 'PART_2'
      ? part2Query
      : activeTab === 'PART_3'
      ? part3Query
      : activeTab === 'PART_4'
      ? part4Query
      : dictationQuery

  const rawItems = currentQuery.data?.items || []

  // Lọc theo tìm kiếm từ khóa
  const filteredItems = rawItems.filter((item: any) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase().trim()
    const titleMatch = (item.title || '').toLowerCase().includes(q)
    const titleViMatch = (item.title_vi || '').toLowerCase().includes(q)
    const transcriptMatch = (item.transcript || '').toLowerCase().includes(q)
    return titleMatch || titleViMatch || transcriptMatch
  })

  const formatSeconds = (secs?: number) => {
    if (!secs) return '30s'
    const mins = Math.floor(secs / 60)
    const s = Math.floor(secs % 60)
    if (mins > 0) return `${mins}m ${s > 0 ? `${s}s` : ''}`
    return `${s}s`
  }

  return (
    <View className="flex-1 bg-background">
      {/* 1. Thanh 6 Tabs Chọn Part */}
      <View className="bg-surface border-b border-border/70 pt-2 pb-2.5 px-4">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id
            const IconComp = tab.icon
            return (
              <TouchableOpacity
                key={tab.id}
                className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
                  isSelected
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => {
                  setActiveTab(tab.id)
                  setSearchQuery('')
                }}
                activeOpacity={0.8}
              >
                <IconComp
                  size={14}
                  color={isSelected ? '#ffffff' : theme.colors.textSecondary}
                />
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {/* 2. Thanh Tìm Kiếm */}
        <View className="flex-row items-center bg-surfaceSubtle px-3.5 py-2.5 rounded-2xl border border-border/80 mt-2.5">
          <Search size={15} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary py-0"
            placeholder="Tìm theo chủ đề, tiêu đề hoặc nội dung..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={15} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* 3. Bộ lọc Độ khó & CEFR Level */}
        <View className="mt-2">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {DIFFICULTY_LEVELS.map((diff) => {
              const isSelected = selectedDifficulty === diff.id
              return (
                <TouchableOpacity
                  key={diff.id}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-amber-600 border-amber-600'
                      : 'bg-surfaceSubtle border-border'
                  }`}
                  onPress={() => setSelectedDifficulty(diff.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-white' : 'text-textTertiary'
                    }`}
                  >
                    {diff.label}
                  </Text>
                </TouchableOpacity>
              )
            })}

            <View className="w-[1px] bg-border my-0.5 mx-0.5" />

            {CEFR_LEVELS.map((cefr) => {
              const isSelected = selectedCefr === cefr.id
              return (
                <TouchableOpacity
                  key={cefr.id}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600'
                      : 'bg-surfaceSubtle border-border'
                  }`}
                  onPress={() => setSelectedCefr(cefr.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-white' : 'text-textTertiary'
                    }`}
                  >
                    {cefr.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      </View>

      {/* 4. Danh sách bài tập */}
      {currentQuery.isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs text-textSecondary font-semibold mt-3">
            Đang tải danh sách bài nghe...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id || Math.random().toString()}
          contentContainerClassName="p-4 pb-20"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs font-bold text-textTertiary uppercase tracking-wider">
                {filteredItems.length} Bài nghe {activeTab.replace('_', ' ')}
              </Text>
              {(selectedDifficulty !== 'ALL' || selectedCefr !== 'ALL' || searchQuery.length > 0) && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedDifficulty('ALL')
                    setSelectedCefr('ALL')
                    setSearchQuery('')
                  }}
                >
                  <Text className="text-xs font-bold text-primary">Đặt lại bộ lọc</Text>
                </TouchableOpacity>
              )}
            </View>
          }
          renderItem={({ item }: { item: any }) => {
            const hasMultipleQuestions = item.questions && item.questions.length > 0
            const diffColor =
              item.difficulty_level === 'HARD'
                ? 'bg-rose-500/10 text-rose-600'
                : item.difficulty_level === 'EASY'
                ? 'bg-emerald-500/10 text-emerald-600'
                : 'bg-amber-500/10 text-amber-600'

            return (
              <TouchableOpacity
                className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3"
                onPress={() => onSelectExercise(activeTab, item)}
                activeOpacity={0.8}
              >
                {/* Header Badges */}
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-2">
                    <View className="bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
                      <Text className="text-[10px] font-black text-primary">
                        {activeTab.replace('_', ' ')}
                      </Text>
                    </View>
                    {item.picture_type && (
                      <View className="bg-blue-500/10 px-2 py-0.5 rounded-lg border border-blue-500/20">
                        <Text className="text-[10px] font-bold text-blue-600">
                          {item.picture_type}
                        </Text>
                      </View>
                    )}
                    {item.question_type && (
                      <View className="bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20">
                        <Text className="text-[10px] font-bold text-purple-700">
                          {item.question_type}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View className="flex-row items-center gap-1.5">
                    <View className={`${diffColor} px-2 py-0.5 rounded-lg`}>
                      <Text className="text-[10px] font-bold">
                        {item.difficulty_level || 'MEDIUM'}
                      </Text>
                    </View>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                      <Text className="text-[10px] font-bold text-textTertiary">
                        {item.cefr_level || 'B1'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Tiêu đề & Nội dung mô tả */}
                <Text className="text-sm font-black text-textPrimary leading-5 mb-1.5">
                  {item.title_vi || item.title}
                </Text>
                <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
                  {item.description_vi || item.description || item.transcript || 'Nghe và hoàn thành câu hỏi trắc nghiệm.'}
                </Text>

                {/* Footer thông số: Thời lượng audio, số câu hỏi & nút luyện */}
                <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
                  <View className="flex-row items-center gap-3">
                    <View className="flex-row items-center gap-1">
                      <Clock size={12} color={theme.colors.textTertiary} />
                      <Text className="text-[11px] font-medium text-textTertiary">
                        {formatSeconds(item.duration_seconds || item.audio_duration_seconds)}
                      </Text>
                    </View>

                    {hasMultipleQuestions && (
                      <>
                        <View className="w-[1px] h-3 bg-border" />
                        <Text className="text-[11px] font-bold text-primary">
                          {item.questions.length} Câu hỏi trắc nghiệm
                        </Text>
                      </>
                    )}
                  </View>

                  <View className="flex-row items-center gap-1 bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/20">
                    <Play size={11} color={theme.colors.primary} fill={theme.colors.primary} />
                    <Text className="text-xs font-bold text-primary">Luyện ngay</Text>
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
          ListEmptyComponent={
            <View className="items-center justify-center py-16">
              <View className="w-14 h-14 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
                <Filter size={24} color={theme.colors.textTertiary} />
              </View>
              <Text className="text-sm font-bold text-textPrimary mb-1">
                Không tìm thấy bài nghe phù hợp
              </Text>
              <Text className="text-xs text-textSecondary text-center max-w-[260px] leading-5 mb-4">
                Hãy thử chọn Part khác hoặc xóa bộ lọc để khám phá các bài luyện nghe khác.
              </Text>
              <TouchableOpacity
                className="bg-primary px-4 py-2 rounded-xl"
                onPress={() => {
                  setSelectedDifficulty('ALL')
                  setSelectedCefr('ALL')
                  setSearchQuery('')
                }}
              >
                <Text className="text-xs font-bold text-primaryForeground">Xem tất cả bài tập</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  )
}
