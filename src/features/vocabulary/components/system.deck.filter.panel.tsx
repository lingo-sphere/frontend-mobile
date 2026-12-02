// Bộ lọc Mục tiêu Band, Chủ đề từ vựng (kèm modal chọn tất cả chủ đề) và Dạng bài thi đồng bộ với Web cho danh sách bộ thẻ trên di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
} from 'react-native'
import {
  Target,
  Tag,
  BookOpen,
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'

export const SYSTEM_DECK_BAND_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả Band', labelEn: 'All Bands' },
  { value: '350-500', labelVi: 'Band 350 - 500', labelEn: 'Band 350 - 500' },
  { value: '500-650', labelVi: 'Band 500 - 650', labelEn: 'Band 500 - 650' },
  { value: '650-800', labelVi: 'Band 650 - 800', labelEn: 'Band 650 - 800' },
  { value: '800-990', labelVi: 'Band 800 - 990', labelEn: 'Band 800 - 990' },
] as const

export const SYSTEM_DECK_EXAM_PART_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả Part', labelEn: 'All Parts' },
  { value: 'PART_1', labelVi: 'Part 1 (Tranh ảnh)', labelEn: 'Part 1 (Photos)' },
  { value: 'PART_2', labelVi: 'Part 2 (Hỏi đáp)', labelEn: 'Part 2 (Q&A)' },
  {
    value: 'PART_3_4',
    labelVi: 'Part 3-4 (Hội thoại & Độc thoại)',
    labelEn: 'Part 3-4 (Conversations & Talks)',
  },
  {
    value: 'PART_5_6',
    labelVi: 'Part 5-6 (Ngữ pháp & Đoạn văn)',
    labelEn: 'Part 5-6 (Grammar & Text)',
  },
  { value: 'PART_7', labelVi: 'Part 7 (Đọc hiểu)', labelEn: 'Part 7 (Reading)' },
] as const

export interface SystemDeckFilterPanelProps {
  selectedBand: string
  onSelectBand: (value: string) => void
  selectedTopic: string
  onSelectTopic: (value: string) => void
  selectedExamPart: string
  onSelectExamPart: (value: string) => void
  availableTopics: BackendTopic[]
  hasActiveFilter: boolean
  onResetFilters: () => void
  isVietnamese: boolean
}

export function SystemDeckFilterPanel({
  selectedBand,
  onSelectBand,
  selectedTopic,
  onSelectTopic,
  selectedExamPart,
  onSelectExamPart,
  availableTopics,
  hasActiveFilter,
  onResetFilters,
  isVietnamese,
}: SystemDeckFilterPanelProps) {
  const [topicModalVisible, setTopicModalVisible] = useState(false)
  const [topicSearch, setTopicSearch] = useState('')

  const quickTopics = useMemo(() => availableTopics.slice(0, 10), [availableTopics])
  const extraTopics = useMemo(() => availableTopics.slice(10), [availableTopics])

  const selectedExtraTopic = useMemo(() => {
    if (selectedTopic === 'ALL') return null
    return (
      extraTopics.find((topic) => String(topic._id || topic.id || '') === selectedTopic) ?? null
    )
  }, [extraTopics, selectedTopic])

  const modalTopics = useMemo(() => {
    const q = topicSearch.trim().toLowerCase()
    if (!q) return availableTopics
    return availableTopics.filter((topic) => {
      const vi = (topic.name_vi || '').toLowerCase()
      const en = (topic.name_en || '').toLowerCase()
      return vi.includes(q) || en.includes(q)
    })
  }, [availableTopics, topicSearch])

  return (
    <>
      <View className="bg-surface rounded-3xl p-3.5 border border-border/80 shadow-xs mb-3 gap-3">
        <View>
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5">
              <Target size={12} color={theme.colors.primary} />
              <Text className="text-[10px] font-black uppercase tracking-wider text-textTertiary">
                {isVietnamese ? 'Mục tiêu điểm (Target Band)' : 'Target Band'}
              </Text>
            </View>
            {hasActiveFilter ? (
              <TouchableOpacity
                onPress={onResetFilters}
                activeOpacity={0.8}
                className="flex-row items-center gap-1 px-2 py-0.5 rounded-lg bg-primarySoft border border-primary/20"
              >
                <RotateCcw size={10} color={theme.colors.primary} />
                <Text className="text-[10px] font-extrabold text-primary">
                  {isVietnamese ? 'Đặt lại' : 'Reset'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-1.5"
          >
            {SYSTEM_DECK_BAND_OPTIONS.map((option) => {
              const active = selectedBand === option.value
              return (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => onSelectBand(option.value)}
                  activeOpacity={0.8}
                  className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                    active ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/70'
                  }`}
                >
                  {active ? <Check size={11} color="#ffffff" strokeWidth={2.6} /> : null}
                  <Text
                    className={`text-[11px] font-extrabold ${
                      active ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    {isVietnamese ? option.labelVi : option.labelEn}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {availableTopics.length > 0 ? (
          <View className="pt-2.5 border-t border-border/60">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1.5">
                <Tag size={12} color="#D97706" />
                <Text className="text-[10px] font-black uppercase tracking-wider text-textTertiary">
                  {isVietnamese ? 'Chủ đề từ vựng (Topic)' : 'Vocabulary Topic'}
                </Text>
              </View>
              <Text className="text-[10px] font-semibold text-textTertiary">
                {availableTopics.length}{' '}
                {isVietnamese ? 'chủ đề có sẵn' : 'topics'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="flex-row items-center gap-1.5"
            >
              <TouchableOpacity
                onPress={() => onSelectTopic('ALL')}
                activeOpacity={0.8}
                className={`px-3 py-1.5 rounded-xl border ${
                  selectedTopic === 'ALL'
                    ? 'bg-slate-900 border-slate-900'
                    : 'bg-surfaceSubtle border-border/70'
                }`}
              >
                <Text
                  className={`text-[11px] font-extrabold ${
                    selectedTopic === 'ALL' ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {isVietnamese ? 'Tất cả chủ đề' : 'All Topics'}
                </Text>
              </TouchableOpacity>

              {quickTopics.map((topic) => {
                const id = String(topic._id || topic.id || '')
                const active = selectedTopic === id
                const label = isVietnamese
                  ? topic.name_vi || topic.name_en
                  : topic.name_en || topic.name_vi
                return (
                  <TouchableOpacity
                    key={id}
                    onPress={() => onSelectTopic(active ? 'ALL' : id)}
                    activeOpacity={0.8}
                    className={`px-3 py-1.5 rounded-xl border ${
                      active ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/70'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-extrabold ${
                        active ? 'text-white' : 'text-textSecondary'
                      }`}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                )
              })}

              {extraTopics.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setTopicModalVisible(true)}
                  activeOpacity={0.8}
                  className={`flex-row items-center gap-1 px-3 py-1.5 rounded-xl border ${
                    selectedExtraTopic
                      ? 'bg-primary border-primary'
                      : 'bg-surface border-border'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-extrabold ${
                      selectedExtraTopic ? 'text-white' : 'text-textPrimary'
                    }`}
                    numberOfLines={1}
                  >
                    {selectedExtraTopic
                      ? isVietnamese
                        ? selectedExtraTopic.name_vi || selectedExtraTopic.name_en
                        : selectedExtraTopic.name_en || selectedExtraTopic.name_vi
                      : isVietnamese
                        ? `Chủ đề khác (+${extraTopics.length})`
                        : `More topics (+${extraTopics.length})`}
                  </Text>
                  <ChevronDown
                    size={12}
                    color={selectedExtraTopic ? '#ffffff' : theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              ) : null}
            </ScrollView>
          </View>
        ) : null}

        <View className="pt-2.5 border-t border-border/60">
          <View className="flex-row items-center gap-1.5 mb-2">
            <BookOpen size={12} color="#0284C7" />
            <Text className="text-[10px] font-black uppercase tracking-wider text-textTertiary">
              {isVietnamese ? 'Dạng bài thi (Exam Part)' : 'Exam Part'}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-1.5"
          >
            {SYSTEM_DECK_EXAM_PART_OPTIONS.map((option) => {
              const active = selectedExamPart === option.value
              return (
                <TouchableOpacity
                  key={option.value}
                  onPress={() => onSelectExamPart(option.value)}
                  activeOpacity={0.8}
                  className={`px-3 py-1.5 rounded-xl border ${
                    active ? 'bg-sky-600 border-sky-600' : 'bg-surfaceSubtle border-border/70'
                  }`}
                >
                  <Text
                    className={`text-[11px] font-extrabold ${
                      active ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    {isVietnamese ? option.labelVi : option.labelEn}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      </View>

      <Modal
        visible={topicModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTopicModalVisible(false)}
      >
        <View className="flex-1 bg-black/45 justify-end">
          <View className="bg-surface rounded-t-3xl max-h-[78%] pt-4 pb-8 px-4">
            <View className="flex-row items-center justify-between mb-3">
              <View>
                <Text className="text-base font-black text-textPrimary">
                  {isVietnamese ? 'Chọn chủ đề từ vựng' : 'Select Vocabulary Topic'}
                </Text>
                <Text className="text-xs text-textSecondary mt-0.5">
                  {availableTopics.length}{' '}
                  {isVietnamese ? 'chủ đề có sẵn' : 'topics available'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setTopicModalVisible(false)}
                className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
              >
                <X size={16} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center bg-surfaceSubtle rounded-2xl px-3.5 h-10 border border-border/80 mb-3">
              <Search size={15} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 text-xs text-textPrimary font-medium ml-2"
                placeholder={isVietnamese ? 'Tìm nhanh chủ đề...' : 'Search topics...'}
                placeholderTextColor={theme.colors.textDisabled}
                value={topicSearch}
                onChangeText={setTopicSearch}
              />
              {topicSearch ? (
                <TouchableOpacity onPress={() => setTopicSearch('')}>
                  <X size={15} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={modalTopics}
              keyExtractor={(item, idx) => String(item._id || item.id || idx)}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <TouchableOpacity
                  onPress={() => {
                    onSelectTopic('ALL')
                    setTopicModalVisible(false)
                    setTopicSearch('')
                  }}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl mb-1.5 border ${
                    selectedTopic === 'ALL'
                      ? 'bg-primarySoft border-primary/30'
                      : 'bg-surface border-border/60'
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      selectedTopic === 'ALL' ? 'text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {isVietnamese ? 'Tất cả chủ đề' : 'All Topics'}
                  </Text>
                  {selectedTopic === 'ALL' ? (
                    <Check size={15} color={theme.colors.primary} strokeWidth={2.5} />
                  ) : null}
                </TouchableOpacity>
              }
              renderItem={({ item }) => {
                const id = String(item._id || item.id || '')
                const active = selectedTopic === id
                const label = isVietnamese
                  ? item.name_vi || item.name_en
                  : item.name_en || item.name_vi
                const subLabel = isVietnamese ? item.name_en : item.name_vi
                return (
                  <TouchableOpacity
                    onPress={() => {
                      onSelectTopic(id)
                      setTopicModalVisible(false)
                      setTopicSearch('')
                    }}
                    className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl mb-1.5 border ${
                      active
                        ? 'bg-primarySoft border-primary/30'
                        : 'bg-surface border-border/60'
                    }`}
                  >
                    <View className="flex-1 mr-2">
                      <Text
                        className={`text-xs font-extrabold ${
                          active ? 'text-primary' : 'text-textPrimary'
                        }`}
                      >
                        {label}
                      </Text>
                      {subLabel && subLabel !== label ? (
                        <Text className="text-[11px] text-textTertiary mt-0.5">{subLabel}</Text>
                      ) : null}
                    </View>
                    {active ? (
                      <Check size={15} color={theme.colors.primary} strokeWidth={2.5} />
                    ) : null}
                  </TouchableOpacity>
                )
              }}
            />
          </View>
        </View>
      </Modal>
    </>
  )
}
