/**
 * @file speaking-exercise-list.tsx
 * @description Danh mục bài tập Speaking có bộ lọc 5 Part TOEIC, Dạng bài và Độ khó
 */

import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
} from 'react-native'
import {
  Search,
  X,
  Clock,
  Play,
  Filter,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'

interface SpeakingExerciseListProps {
  exercises: BackendSpeakingExercise[]
  onSelectExercise: (exercise: BackendSpeakingExercise) => void
}

const TOEIC_PARTS = [
  { id: 'ALL', label: 'Tất cả Parts' },
  { id: 1, label: 'Part 1: Đọc to văn bản' },
  { id: 2, label: 'Part 2: Miêu tả tranh' },
  { id: 3, label: 'Part 3: Trả lời câu hỏi' },
  { id: 4, label: 'Part 4: Thông tin cho trước' },
  { id: 5, label: 'Part 5: Bày tỏ quan điểm' },
]

const EXERCISE_TYPES = [
  { id: 'ALL', label: 'Tất cả dạng bài' },
  { id: 'READ_ALOUD', label: 'Đọc to (Read Aloud)' },
  { id: 'DESCRIBE_PICTURE', label: 'Tả tranh (Picture)' },
  { id: 'SHORT_DIALOGUE', label: 'Hội thoại (Dialogue)' },
  { id: 'ANSWER_QUESTION', label: 'Trả lời Q&A' },
  { id: 'OPINION_RESPONSE', label: 'Quan điểm (Opinion)' },
  { id: 'TOPIC', label: 'Chủ đề tự do' },
]

const DIFFICULTY_LEVELS = [
  { id: 'ALL', label: 'Mọi độ khó' },
  { id: 'EASY', label: 'Dễ (Easy)' },
  { id: 'MEDIUM', label: 'Vừa (Medium)' },
  { id: 'HARD', label: 'Khó (Hard)' },
]

export function SpeakingExerciseList({
  exercises,
  onSelectExercise,
}: SpeakingExerciseListProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPart, setSelectedPart] = useState<number | 'ALL'>('ALL')
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL')

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // Tìm kiếm theo từ khóa
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const matchTitle = (ex.title || '').toLowerCase().includes(query)
        const matchTitleVi = (ex.title_vi || '').toLowerCase().includes(query)
        const matchPrompt = (ex.prompt_text_en || '').toLowerCase().includes(query)
        const matchDesc = (ex.description_vi || ex.description || '').toLowerCase().includes(query)
        if (!matchTitle && !matchTitleVi && !matchPrompt && !matchDesc) {
          return false
        }
      }

      // Lọc theo TOEIC Part
      if (selectedPart !== 'ALL') {
        const exPart = ex.toeic_part ?? 1
        if (exPart !== selectedPart) return false
      }

      // Lọc theo Dạng bài
      if (selectedType !== 'ALL') {
        if (ex.exercise_type !== selectedType) return false
      }

      // Lọc theo Độ khó
      if (selectedLevel !== 'ALL') {
        const level = (ex.difficulty_level || 'MEDIUM').toUpperCase()
        if (level !== selectedLevel) return false
      }

      return true
    })
  }, [exercises, searchQuery, selectedPart, selectedType, selectedLevel])

  const renderBadge = (type: string) => {
    switch (type) {
      case 'READ_ALOUD':
        return { label: 'Đọc to', bg: 'bg-blue-500/10', text: 'text-blue-600', border: 'border-blue-500/20' }
      case 'DESCRIBE_PICTURE':
        return { label: 'Tả tranh', bg: 'bg-emerald-500/10', text: 'text-emerald-600', border: 'border-emerald-500/20' }
      case 'SHORT_DIALOGUE':
        return { label: 'Hội thoại', bg: 'bg-purple-500/10', text: 'text-purple-600', border: 'border-purple-500/20' }
      case 'ANSWER_QUESTION':
        return { label: 'Q&A', bg: 'bg-indigo-500/10', text: 'text-indigo-600', border: 'border-indigo-500/20' }
      case 'OPINION_RESPONSE':
        return { label: 'Quan điểm', bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-500/20' }
      default:
        return { label: type, bg: 'bg-surfaceSubtle', text: 'text-textSecondary', border: 'border-border' }
    }
  }

  const renderDifficultyBadge = (level: string) => {
    switch (level?.toUpperCase()) {
      case 'EASY':
        return { label: 'Dễ', bg: 'bg-emerald-500/10', text: 'text-emerald-600' }
      case 'HARD':
        return { label: 'Khó', bg: 'bg-rose-500/10', text: 'text-rose-600' }
      default:
        return { label: 'Vừa', bg: 'bg-amber-500/10', text: 'text-amber-600' }
    }
  }

  return (
    <View className="flex-1 bg-background">
      {/* Ô tìm kiếm */}
      <View className="px-4 pt-3 pb-2 bg-surface border-b border-border/60">
        <View className="flex-row items-center bg-surfaceSubtle px-3.5 py-2.5 rounded-2xl border border-border/80">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2.5 text-xs text-textPrimary py-0"
            placeholder="Tìm theo chủ đề, tiêu đề hoặc nội dung..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <X size={15} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Bộ lọc TOEIC Parts (Ngang) */}
        <View className="mt-2.5">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {TOEIC_PARTS.map((p) => {
              const isSelected = selectedPart === p.id
              return (
                <TouchableOpacity
                  key={p.id}
                  className={`px-3 py-1.5 rounded-xl border ${
                    isSelected
                      ? 'bg-primary border-primary shadow-xs'
                      : 'bg-surface border-border/70'
                  }`}
                  onPress={() => setSelectedPart(p.id as number | 'ALL')}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                    }`}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Bộ lọc Dạng bài & Độ khó */}
        <View className="mt-2 mb-1">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {EXERCISE_TYPES.map((t) => {
              const isSelected = selectedType === t.id
              return (
                <TouchableOpacity
                  key={t.id}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-purple-600 border-purple-600'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                  onPress={() => setSelectedType(t.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-white' : 'text-textTertiary'
                    }`}
                  >
                    {t.label}
                  </Text>
                </TouchableOpacity>
              )
            })}

            <View className="w-[1px] bg-border my-0.5 mx-0.5" />

            {DIFFICULTY_LEVELS.map((lvl) => {
              const isSelected = selectedLevel === lvl.id
              return (
                <TouchableOpacity
                  key={lvl.id}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-amber-600 border-amber-600'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                  onPress={() => setSelectedLevel(lvl.id)}
                  activeOpacity={0.8}
                >
                  <Text
                    className={`text-[10px] font-semibold ${
                      isSelected ? 'text-white' : 'text-textTertiary'
                    }`}
                  >
                    {lvl.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      </View>

      {/* Danh sách bài tập */}
      <FlatList
        data={filteredExercises}
        keyExtractor={(item) => item._id}
        contentContainerClassName="p-4 pb-20"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-xs font-bold text-textTertiary uppercase tracking-wider">
              {filteredExercises.length} Bài tập phù hợp
            </Text>
            {(selectedPart !== 'ALL' || selectedType !== 'ALL' || selectedLevel !== 'ALL' || searchQuery.length > 0) && (
              <TouchableOpacity
                onPress={() => {
                  setSelectedPart('ALL')
                  setSelectedType('ALL')
                  setSelectedLevel('ALL')
                  setSearchQuery('')
                }}
              >
                <Text className="text-xs font-bold text-primary">Đặt lại bộ lọc</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const typeBadge = renderBadge(item.exercise_type || 'READ_ALOUD')
          const diffBadge = renderDifficultyBadge(item.difficulty_level || 'MEDIUM')

          return (
            <TouchableOpacity
              className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3"
              onPress={() => onSelectExercise(item)}
              activeOpacity={0.8}
            >
              {/* Badges Header */}
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-2">
                  <View className="bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
                    <Text className="text-[10px] font-black text-primary">
                      Part {item.toeic_part ?? 1}
                    </Text>
                  </View>
                  <View className={`${typeBadge.bg} ${typeBadge.border} px-2 py-0.5 rounded-lg border`}>
                    <Text className={`text-[10px] font-bold ${typeBadge.text}`}>
                      {typeBadge.label}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className={`${diffBadge.bg} px-2 py-0.5 rounded-lg`}>
                    <Text className={`text-[10px] font-bold ${diffBadge.text}`}>
                      {diffBadge.label}
                    </Text>
                  </View>
                  <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                    <Text className="text-[10px] font-bold text-textTertiary">
                      {item.cefr_level || 'B1'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Title & Desc */}
              <Text className="text-sm font-black text-textPrimary leading-5 mb-1.5">
                {item.title_vi || item.title}
              </Text>
              <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
                {item.prompt_text_en || item.description_vi || item.description || 'Luyện phát âm chuẩn xác với AI'}
              </Text>

              {/* Footer info: time limits + action button */}
              <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
                <View className="flex-row items-center gap-3">
                  <View className="flex-row items-center gap-1">
                    <Clock size={12} color={theme.colors.textTertiary} />
                    <Text className="text-[11px] font-medium text-textTertiary">
                      Chuẩn bị: {item.preparation_time_seconds ?? 45}s
                    </Text>
                  </View>
                  <View className="w-[1px] h-3 bg-border" />
                  <Text className="text-[11px] font-medium text-textTertiary">
                    Nói: {item.response_time_seconds ?? 45}s
                  </Text>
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
          <View className="items-center justify-center py-12">
            <View className="w-14 h-14 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
              <Filter size={24} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-sm font-bold text-textPrimary mb-1">
              Không tìm thấy bài tập phù hợp
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[260px] leading-5 mb-4">
              Hãy thử chọn Part khác hoặc xóa bộ lọc để xem các bài tập Speaking khác.
            </Text>
            <TouchableOpacity
              className="bg-primary px-4 py-2 rounded-xl"
              onPress={() => {
                setSelectedPart('ALL')
                setSelectedType('ALL')
                setSelectedLevel('ALL')
                setSearchQuery('')
              }}
            >
              <Text className="text-xs font-bold text-primaryForeground">Xem tất cả bài tập</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  )
}

