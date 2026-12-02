// Bảng lọc Mục tiêu Band, Chủ đề từ vựng (chọn nhiều + tìm kiếm không dấu) và Dạng bài thi có hiệu ứng spring mượt mà trên di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
  FlatList,
} from 'react-native'
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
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
import { useTheme } from '@/contexts/theme.context'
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

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

interface AnimatedFilterChipProps {
  label: string
  active: boolean
  activeBackgroundColor: string
  showCheck?: boolean
  onPress: () => void
}

function AnimatedFilterChip({
  label,
  active,
  activeBackgroundColor,
  showCheck = false,
  onPress,
}: AnimatedFilterChipProps) {
  const { colors } = useTheme()
  const scale = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.93, { damping: 16, stiffness: 320 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 14, stiffness: 260 }))
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: 12,
          borderWidth: 1,
          backgroundColor: active ? activeBackgroundColor : colors.surfaceSubtle,
          borderColor: active ? activeBackgroundColor : colors.border,
          shadowColor: active ? activeBackgroundColor : 'transparent',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: active ? 0.22 : 0,
          shadowRadius: 6,
          elevation: active ? 2 : 0,
        }}
      >
        {active && showCheck ? <Check size={11} color="#ffffff" strokeWidth={2.8} /> : null}
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: active ? '800' : '600',
            color: active ? '#ffffff' : colors.textSecondary,
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export interface SystemDeckFilterPanelProps {
  selectedBand: string
  onSelectBand: (value: string) => void
  selectedTopics: string[]
  onToggleTopic: (topicId: string) => void
  onClearTopics: () => void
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
  selectedTopics,
  onToggleTopic,
  onClearTopics,
  selectedExamPart,
  onSelectExamPart,
  availableTopics,
  hasActiveFilter,
  onResetFilters,
  isVietnamese,
}: SystemDeckFilterPanelProps) {
  const { colors, isDark } = useTheme()
  const [topicModalVisible, setTopicModalVisible] = useState(false)
  const [topicSearch, setTopicSearch] = useState('')

  const quickTopics = useMemo(() => availableTopics.slice(0, 8), [availableTopics])
  const extraTopics = useMemo(() => availableTopics.slice(8), [availableTopics])

  const selectedExtraTopics = useMemo(() => {
    const selectedSet = new Set(selectedTopics)
    return extraTopics.filter((topic) => selectedSet.has(String(topic._id || topic.id || '')))
  }, [extraTopics, selectedTopics])

  const modalTopics = useMemo(() => {
    const normalizedQuery = normalizeSearchText(topicSearch)
    if (!normalizedQuery) return availableTopics
    return availableTopics.filter((topic) => {
      const combined = normalizeSearchText(`${topic.name_vi || ''} ${topic.name_en || ''}`)
      return combined.includes(normalizedQuery)
    })
  }, [availableTopics, topicSearch])

  return (
    <>
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={{
          backgroundColor: colors.surface,
          borderRadius: 24,
          padding: 14,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 14,
          gap: 12,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.2 : 0.04,
          shadowRadius: 12,
          elevation: 2,
        }}
      >
        <View>
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5">
              <View className="w-5 h-5 rounded-md bg-primarySoft items-center justify-center">
                <Target size={11} color={colors.primary} />
              </View>
              <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                {isVietnamese ? 'Mục tiêu điểm' : 'Target Band'}
              </Text>
            </View>
            {hasActiveFilter ? (
              <TouchableOpacity
                onPress={onResetFilters}
                activeOpacity={0.78}
                className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/20"
              >
                <RotateCcw size={10} color={colors.primary} />
                <Text className="text-[10.5px] font-extrabold text-primary">
                  {isVietnamese ? 'Đặt lại' : 'Reset'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: 'row', gap: 7, paddingVertical: 2 }}
          >
            {SYSTEM_DECK_BAND_OPTIONS.map((option) => (
              <AnimatedFilterChip
                key={option.value}
                label={isVietnamese ? option.labelVi : option.labelEn}
                active={selectedBand === option.value}
                activeBackgroundColor={colors.primary}
                showCheck
                onPress={() => onSelectBand(option.value)}
              />
            ))}
          </ScrollView>
        </View>

        {availableTopics.length > 0 ? (
          <View style={{ paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-1.5">
                <View className="w-5 h-5 rounded-md bg-warningSoft items-center justify-center">
                  <Tag size={11} color="#D97706" />
                </View>
                <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                  {isVietnamese ? 'Chủ đề từ vựng' : 'Topics'}
                </Text>
              </View>
              <Text className="text-[10.5px] font-semibold text-textTertiary">
                {selectedTopics.length > 0
                  ? `${isVietnamese ? 'Đã chọn' : 'Selected'} ${selectedTopics.length} • `
                  : ''}
                {availableTopics.length} {isVietnamese ? 'chủ đề' : 'topics'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 2 }}
            >
              <AnimatedFilterChip
                label={isVietnamese ? 'Tất cả chủ đề' : 'All Topics'}
                active={selectedTopics.length === 0}
                activeBackgroundColor={isDark ? '#334155' : '#0F172A'}
                onPress={onClearTopics}
              />

              {quickTopics.map((topic) => {
                const id = String(topic._id || topic.id || '')
                const label =
                  (isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi) ||
                  ''
                return (
                  <AnimatedFilterChip
                    key={id}
                    label={label}
                    active={selectedTopics.includes(id)}
                    activeBackgroundColor={colors.primary}
                    showCheck
                    onPress={() => onToggleTopic(id)}
                  />
                )
              })}

              {extraTopics.length > 0 ? (
                <TouchableOpacity
                  onPress={() => setTopicModalVisible(true)}
                  activeOpacity={0.8}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 12,
                    borderWidth: 1,
                    backgroundColor: selectedExtraTopics.length > 0 ? colors.primarySoft : colors.surfaceSubtle,
                    borderColor: selectedExtraTopics.length > 0 ? colors.primary : colors.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '800',
                      color: selectedExtraTopics.length > 0 ? colors.primary : colors.textPrimary,
                    }}
                  >
                    {selectedExtraTopics.length > 0
                      ? isVietnamese
                        ? `Đã chọn thêm (${selectedExtraTopics.length})`
                        : `Selected (${selectedExtraTopics.length})`
                      : isVietnamese
                        ? `Chủ đề khác (+${extraTopics.length})`
                        : `More (+${extraTopics.length})`}
                  </Text>
                  <ChevronDown
                    size={13}
                    color={selectedExtraTopics.length > 0 ? colors.primary : colors.textSecondary}
                  />
                </TouchableOpacity>
              ) : null}
            </ScrollView>

            {selectedExtraTopics.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5 mt-2">
                {selectedExtraTopics.map((topic) => {
                  const id = String(topic._id || topic.id || '')
                  const label = isVietnamese
                    ? topic.name_vi || topic.name_en
                    : topic.name_en || topic.name_vi
                  return (
                    <TouchableOpacity
                      key={`extra-${id}`}
                      onPress={() => onToggleTopic(id)}
                      activeOpacity={0.78}
                      className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/25"
                    >
                      <Text className="text-[11px] font-extrabold text-primary">{label}</Text>
                      <X size={11} color={colors.primary} strokeWidth={2.5} />
                    </TouchableOpacity>
                  )
                })}
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={{ paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
          <View className="flex-row items-center gap-1.5 mb-2">
            <View className="w-5 h-5 rounded-md bg-infoSoft items-center justify-center">
              <BookOpen size={11} color="#0284C7" />
            </View>
            <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
              {isVietnamese ? 'Dạng bài thi (Exam Part)' : 'Exam Part'}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexDirection: 'row', gap: 7, paddingVertical: 2 }}
          >
            {SYSTEM_DECK_EXAM_PART_OPTIONS.map((option) => (
              <AnimatedFilterChip
                key={option.value}
                label={isVietnamese ? option.labelVi : option.labelEn}
                active={selectedExamPart === option.value}
                activeBackgroundColor="#0284C7"
                showCheck
                onPress={() => onSelectExamPart(option.value)}
              />
            ))}
          </ScrollView>
        </View>
      </Animated.View>

      <Modal
        visible={topicModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setTopicModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <View className="bg-surface rounded-t-3xl max-h-[82%] pt-4 pb-8 px-4">
            <View className="w-10 h-1 rounded-full bg-border self-center mb-3" />

            <View className="flex-row items-center justify-between mb-3">
              <View>
                <Text className="text-base font-black text-textPrimary">
                  {isVietnamese ? 'Chọn nhiều chủ đề từ vựng' : 'Select Vocabulary Topics'}
                </Text>
                <Text className="text-xs text-textSecondary mt-0.5">
                  {selectedTopics.length > 0
                    ? isVietnamese
                      ? `Đang chọn ${selectedTopics.length} / ${availableTopics.length} chủ đề`
                      : `${selectedTopics.length} / ${availableTopics.length} selected`
                    : isVietnamese
                      ? `${availableTopics.length} chủ đề có sẵn`
                      : `${availableTopics.length} topics available`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setTopicModalVisible(false)}
                className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
              >
                <X size={16} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center bg-surfaceSubtle rounded-2xl px-3.5 h-11 border border-border/80 mb-3">
              <Search size={15} color={colors.textTertiary} />
              <TextInput
                className="flex-1 text-xs text-textPrimary font-medium ml-2"
                placeholder={isVietnamese ? 'Tìm nhanh chủ đề (hỗ trợ không dấu)...' : 'Search topics...'}
                placeholderTextColor={colors.textDisabled}
                value={topicSearch}
                onChangeText={setTopicSearch}
              />
              {topicSearch ? (
                <TouchableOpacity onPress={() => setTopicSearch('')}>
                  <X size={15} color={colors.textTertiary} />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              data={modalTopics}
              keyExtractor={(item, idx) => String(item._id || item.id || idx)}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 12 }}
              ListHeaderComponent={
                <TouchableOpacity
                  onPress={onClearTopics}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl mb-1.5 border ${
                    selectedTopics.length === 0
                      ? 'bg-primarySoft border-primary/30'
                      : 'bg-surface border-border/60'
                  }`}
                >
                  <Text
                    className={`text-xs font-extrabold ${
                      selectedTopics.length === 0 ? 'text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {isVietnamese ? 'Tất cả chủ đề' : 'All Topics'}
                  </Text>
                  <View
                    className={`w-5 h-5 rounded-md items-center justify-center border ${
                      selectedTopics.length === 0
                        ? 'bg-primary border-primary'
                        : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    {selectedTopics.length === 0 ? (
                      <Check size={12} color="#ffffff" strokeWidth={3} />
                    ) : null}
                  </View>
                </TouchableOpacity>
              }
              renderItem={({ item }) => {
                const id = String(item._id || item.id || '')
                const active = selectedTopics.includes(id)
                const label = isVietnamese
                  ? item.name_vi || item.name_en
                  : item.name_en || item.name_vi
                const subLabel = isVietnamese ? item.name_en : item.name_vi
                return (
                  <TouchableOpacity
                    onPress={() => onToggleTopic(id)}
                    activeOpacity={0.78}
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
                    <View
                      className={`w-5 h-5 rounded-md items-center justify-center border ${
                        active ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                      }`}
                    >
                      {active ? <Check size={12} color="#ffffff" strokeWidth={3} /> : null}
                    </View>
                  </TouchableOpacity>
                )
              }}
            />

            <View className="flex-row gap-2.5 pt-3 border-t border-border/70">
              {selectedTopics.length > 0 ? (
                <TouchableOpacity
                  onPress={onClearTopics}
                  activeOpacity={0.82}
                  className="px-4 py-3 rounded-2xl bg-surfaceSubtle border border-border"
                >
                  <Text className="text-xs font-extrabold text-textSecondary">
                    {isVietnamese ? 'Bỏ chọn' : 'Clear'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={() => {
                  setTopicModalVisible(false)
                  setTopicSearch('')
                }}
                activeOpacity={0.85}
                className="flex-1 py-3 rounded-2xl bg-primary items-center justify-center"
              >
                <Text className="text-xs font-black text-white">
                  {selectedTopics.length > 0
                    ? isVietnamese
                      ? `Áp dụng (${selectedTopics.length} chủ đề)`
                      : `Apply (${selectedTopics.length} topics)`
                    : isVietnamese
                      ? 'Xong'
                      : 'Done'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  )
}
