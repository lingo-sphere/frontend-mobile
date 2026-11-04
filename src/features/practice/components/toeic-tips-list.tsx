/**
 * @file toeic-tips-list.tsx
 * @description Component hiển thị danh sách Mẹo và Chiến thuật làm bài thi TOEIC theo từng Kỹ năng & Part trên Mobile
 */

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
import { Image } from 'expo-image'
import {
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Headphones,
  BookOpen,
  Mic,
  PenTool,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicTipsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { ToeicTip } from '@/features/vocabulary/services/vocabulary.service'
import { resolveMediaUrl } from '@/lib/media.utils'

const SKILL_TABS = [
  { id: 'ALL', label: 'Tất cả', icon: Sparkles },
  { id: 'LISTENING', label: 'Listening', icon: Headphones },
  { id: 'READING', label: 'Reading', icon: BookOpen },
  { id: 'SPEAKING', label: 'Speaking', icon: Mic },
  { id: 'WRITING', label: 'Writing', icon: PenTool },
]

const PART_FILTERS: Record<string, Array<{ id: string; label: string }>> = {
  LISTENING: [
    { id: 'ALL', label: 'Tất cả Part' },
    { id: 'PART_1', label: 'Part 1: Tranh ảnh' },
    { id: 'PART_2', label: 'Part 2: Hỏi & Đáp' },
    { id: 'PART_3', label: 'Part 3: Hội thoại' },
    { id: 'PART_4', label: 'Part 4: Bài nói ngắn' },
  ],
  READING: [
    { id: 'ALL', label: 'Tất cả Part' },
    { id: 'PART_5', label: 'Part 5: Điền câu' },
    { id: 'PART_6', label: 'Part 6: Điền đoạn văn' },
    { id: 'PART_7', label: 'Part 7: Đọc hiểu' },
  ],
}

function ToeicTipCard({ tip }: { tip: ToeicTip }) {
  const [expanded, setExpanded] = useState(false)

  const skillBadgeColor = useMemo(() => {
    switch (tip.skill) {
      case 'LISTENING':
        return { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-600' }
      case 'READING':
        return { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-600' }
      case 'SPEAKING':
        return { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-600' }
      case 'WRITING':
        return { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-600' }
      default:
        return { bg: 'bg-primary/10', border: 'border-primary/20', text: 'text-primary' }
    }
  }, [tip.skill])

  return (
    <View className="bg-surface rounded-2xl border border-border/80 shadow-sm mb-3.5 overflow-hidden">
      {/* Thumbnail Banner nếu có */}
      {tip.image_url ? (
        <Image
          source={{ uri: resolveMediaUrl(tip.image_url) }}
          className="w-full h-32 bg-surfaceSubtle"
          contentFit="cover"
          transition={300}
        />
      ) : null}

      <View className="p-4">
        {/* Header Tags */}
        <View className="flex-row items-center justify-between gap-2 mb-2">
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <View className={`px-2 py-0.5 rounded-md border ${skillBadgeColor.bg} ${skillBadgeColor.border}`}>
              <Text className={`text-[10px] font-black uppercase ${skillBadgeColor.text}`}>
                {tip.skill}
              </Text>
            </View>

            {tip.part ? (
              <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/60">
                <Text className="text-[10px] font-bold text-textSecondary">{tip.part.replace('_', ' ')}</Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            onPress={() => setExpanded(!expanded)}
            className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
            activeOpacity={0.7}
          >
            {expanded ? (
              <ChevronUp size={16} color={theme.colors.textSecondary} />
            ) : (
              <ChevronDown size={16} color={theme.colors.textSecondary} />
            )}
          </TouchableOpacity>
        </View>

        {/* Title & Summary */}
        <TouchableOpacity onPress={() => setExpanded(!expanded)} activeOpacity={0.8}>
          <Text className="text-sm font-bold text-textPrimary leading-5 mb-1">{tip.title}</Text>
          <Text className="text-xs text-textSecondary leading-5">{tip.summary}</Text>
        </TouchableOpacity>

        {/* Expanded Details */}
        {expanded ? (
          <View className="mt-4 pt-3.5 border-t border-border/60 gap-3.5">
            {/* Chi tiết nội dung / hướng dẫn */}
            {tip.content_markdown ? (
              <View className="bg-surfaceSubtle rounded-xl p-3 border border-border/60">
                <Text className="text-xs text-textPrimary leading-5">{tip.content_markdown}</Text>
              </View>
            ) : null}

            {/* Chiến thuật cốt lõi (Key Takeaways) */}
            {tip.key_takeaways && tip.key_takeaways.length > 0 ? (
              <View className="bg-emerald-500/10 rounded-xl p-3 border border-emerald-500/20 gap-2">
                <View className="flex-row items-center gap-1.5">
                  <CheckCircle2 size={15} color="#059669" />
                  <Text className="text-xs font-bold text-emerald-900">Chiến thuật ăn điểm</Text>
                </View>
                {tip.key_takeaways.map((item, idx) => (
                  <View key={idx} className="flex-row items-start gap-1.5">
                    <Text className="text-emerald-700 font-bold text-xs">•</Text>
                    <Text className="flex-1 text-xs text-emerald-800 leading-4">{item}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Bẫy đề thi cần tránh (Traps) */}
            {tip.traps && tip.traps.length > 0 ? (
              <View className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20 gap-2">
                <View className="flex-row items-center gap-1.5">
                  <AlertTriangle size={15} color={theme.colors.warning} />
                  <Text className="text-xs font-bold text-amber-900">Bẫy đề thi thường gặp</Text>
                </View>
                {tip.traps.map((trap, idx) => (
                  <View key={idx} className="flex-row items-start gap-1.5">
                    <Text className="text-amber-700 font-bold text-xs">•</Text>
                    <Text className="flex-1 text-xs text-amber-800 leading-4">{trap}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Ví dụ thực chiến & Giải thích (Examples) */}
            {tip.examples && tip.examples.length > 0 ? (
              <View className="gap-2">
                <View className="flex-row items-center gap-1.5">
                  <Lightbulb size={15} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-textPrimary">Ví dụ thực tế & Phân tích bẫy</Text>
                </View>

                {tip.examples.map((ex, idx) => (
                  <View key={idx} className="bg-surfaceSubtle rounded-xl p-3 border border-border/80 gap-2">
                    <Text className="text-xs font-bold text-textPrimary">{ex.question}</Text>

                    {ex.options && ex.options.length > 0 ? (
                      <View className="gap-1 pl-1">
                        {ex.options.map((opt, optIdx) => (
                          <Text
                            key={optIdx}
                            className={`text-[11px] leading-4 ${
                              opt.includes(ex.correct_answer) || opt.startsWith(ex.correct_answer)
                                ? 'text-primary font-bold'
                                : 'text-textSecondary'
                            }`}
                          >
                            {opt}
                          </Text>
                        ))}
                      </View>
                    ) : null}

                    {ex.explanation ? (
                      <View className="bg-surface rounded-lg p-2.5 border border-border/60">
                        <Text className="text-[11px] font-bold text-primary mb-0.5">
                          ✓ Đáp án: {ex.correct_answer}
                        </Text>
                        <Text className="text-[11px] text-textSecondary leading-4">{ex.explanation}</Text>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </View>
  )
}

export function ToeicTipsList() {
  const [selectedSkill, setSelectedSkill] = useState('ALL')
  const [selectedPart, setSelectedPart] = useState('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  const { data: tips = [], isLoading } = useToeicTipsQuery({
    skill: selectedSkill !== 'ALL' ? selectedSkill : undefined,
    part: selectedPart !== 'ALL' ? selectedPart : undefined,
  })

  // Khi chuyển skill thì reset part filter
  const handleSelectSkill = (skill: string) => {
    setSelectedSkill(skill)
    setSelectedPart('ALL')
  }

  const activePartOptions = useMemo(() => {
    return PART_FILTERS[selectedSkill] || []
  }, [selectedSkill])

  const filteredTips = useMemo(() => {
    return tips.filter((t) => {
      if (selectedSkill !== 'ALL' && t.skill !== selectedSkill) return false
      if (selectedPart !== 'ALL' && t.part !== selectedPart) return false

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchTitle = t.title.toLowerCase().includes(q)
        const matchSummary = t.summary.toLowerCase().includes(q)
        const matchContent = (t.content_markdown || '').toLowerCase().includes(q)
        return matchTitle || matchSummary || matchContent
      }

      return true
    })
  }, [tips, selectedSkill, selectedPart, searchQuery])

  return (
    <View className="flex-1 bg-surfaceSubtle">
      {/* Search & Skill Tabs Header */}
      <View className="px-4 pt-3 pb-2.5 bg-surface border-b border-border/60 gap-2.5">
        {/* Search Input */}
        <View className="flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder="Tìm kiếm mẹo, bẫy đề thi theo từ khóa..."
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>

        {/* Skill Selector Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 pb-1"
        >
          {SKILL_TABS.map((tab) => {
            const Icon = tab.icon
            const isSelected = selectedSkill === tab.id
            return (
              <TouchableOpacity
                key={tab.id}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                  isSelected
                    ? 'bg-primary border-primary shadow-sm'
                    : 'bg-surface border-border'
                }`}
                onPress={() => handleSelectSkill(tab.id)}
                activeOpacity={0.7}
              >
                <Icon
                  size={13}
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

        {/* Part Sub-filters (nếu chọn Listening hoặc Reading) */}
        {activePartOptions.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-1.5"
          >
            {activePartOptions.map((part) => {
              const isSelected = selectedPart === part.id
              return (
                <TouchableOpacity
                  key={part.id}
                  className={`px-2.5 py-1 rounded-lg border ${
                    isSelected
                      ? 'bg-primary/10 border-primary/30'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                  onPress={() => setSelectedPart(part.id)}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      isSelected ? 'text-primary' : 'text-textTertiary'
                    }`}
                  >
                    {part.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* Main List */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">
            Đang tải cẩm nang chiến thuật TOEIC...
          </Text>
        </View>
      ) : filteredTips.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 py-16">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Không tìm thấy mẹo làm bài</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            Chưa có chiến thuật phù hợp với bộ lọc hiện tại. Vui lòng thử chọn kỹ năng hoặc Part khác.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredTips}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-12"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => <ToeicTipCard tip={item} />}
        />
      )}
    </View>
  )
}
export default ToeicTipsList

