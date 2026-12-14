// Bảng lọc Mục tiêu Band, Dạng bài thi và Chọn nhiều Chủ đề dạng lưới gọn kèm hiệu ứng đóng mở accordion mượt trên di động
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  Pressable,
  type LayoutChangeEvent,
} from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  SlideInDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import {
  Target,
  Tag,
  BookOpen,
  ChevronRight,
  RotateCcw,
  Search,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { BackendTopic } from '@/features/vocabulary/schemas/vocabulary.schema'
import {
  AnimatedFilterChip,
  AnimatedSelectedTag,
  AnimatedTopicModalRow,
  CHIP_LAYOUT_TRANSITION,
} from '@/features/vocabulary/components/animated.filter.chip'

export const SYSTEM_DECK_BAND_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả', labelEn: 'All' },
  { value: '350-500', labelVi: '350 - 500', labelEn: '350 - 500' },
  { value: '500-650', labelVi: '500 - 650', labelEn: '500 - 650' },
  { value: '650-800', labelVi: '650 - 800', labelEn: '650 - 800' },
  { value: '800-990', labelVi: '800 - 990', labelEn: '800 - 990' },
] as const

export const SYSTEM_DECK_EXAM_PART_OPTIONS = [
  { value: 'ALL', labelVi: 'Tất cả Part', labelEn: 'All Parts' },
  { value: 'PART_1', labelVi: 'Part 1', labelEn: 'Part 1' },
  { value: 'PART_2', labelVi: 'Part 2', labelEn: 'Part 2' },
  { value: 'PART_3_4', labelVi: 'Part 3-4', labelEn: 'Part 3-4' },
  { value: 'PART_5_6', labelVi: 'Part 5-6', labelEn: 'Part 5-6' },
  { value: 'PART_7', labelVi: 'Part 7', labelEn: 'Part 7' },
] as const

const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1)
const CLOSE_EASING = Easing.bezier(0.4, 0, 0.2, 1)

function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

export interface SystemDeckFilterPanelProps {
  visible: boolean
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
  visible,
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
  const [hasMeasured, setHasMeasured] = useState(false)

  const lastMeasuredHeightRef = useRef(0)
  const measuredHeight = useSharedValue(0)
  const openProgress = useSharedValue(visible ? 1 : 0)

  useEffect(() => {
    openProgress.set(
      withTiming(visible ? 1 : 0, {
        duration: visible ? 320 : 240,
        easing: visible ? OPEN_EASING : CLOSE_EASING,
      }),
    )
  }, [visible, openProgress])

  const handleContentLayout = (event: LayoutChangeEvent) => {
    const nextHeight = Math.ceil(event.nativeEvent.layout.height)
    if (nextHeight <= 0) return
    if (Math.abs(nextHeight - lastMeasuredHeightRef.current) < 1) return

    const isInitialMeasurement = lastMeasuredHeightRef.current === 0
    lastMeasuredHeightRef.current = nextHeight

    if (isInitialMeasurement) {
      measuredHeight.set(nextHeight)
      setHasMeasured(true)
    } else {
      measuredHeight.set(
        withTiming(nextHeight, {
          duration: 240,
          easing: OPEN_EASING,
        }),
      )
    }
  }

  const accordionWrapperStyle = useAnimatedStyle(() => {
    const hasHeight = measuredHeight.value > 0
    return {
      height: hasHeight ? measuredHeight.value * openProgress.value : undefined,
      marginBottom: interpolate(openProgress.value, [0, 1], [0, 14]),
      opacity: interpolate(openProgress.value, [0, 0.2, 1], [0, 0.25, 1]),
    }
  })

  const innerCardMotionStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(openProgress.value, [0, 1], [-14, 0]) },
      { scale: interpolate(openProgress.value, [0, 1], [0.97, 1]) },
    ],
  }))

  const selectedTopicObjects = useMemo(() => {
    const selectedSet = new Set(selectedTopics)
    return availableTopics.filter((topic) =>
      selectedSet.has(String(topic._id || topic.id || '')),
    )
  }, [availableTopics, selectedTopics])

  const quickSuggestTopics = useMemo(() => availableTopics.slice(0, 4), [availableTopics])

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
        pointerEvents={visible ? 'auto' : 'none'}
        style={[{ overflow: 'hidden' }, accordionWrapperStyle]}
      >
        <View
          onLayout={handleContentLayout}
          style={
            hasMeasured
              ? { position: 'absolute', top: 0, left: 0, right: 0 }
              : undefined
          }
        >
          <Animated.View
            style={[
              {
                backgroundColor: colors.surface,
                borderRadius: 24,
                padding: 14,
                borderWidth: 1,
                borderColor: colors.border,
                gap: 13,
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.2 : 0.04,
                shadowRadius: 12,
                elevation: 2,
              },
              innerCardMotionStyle,
            ]}
          >
            <View>
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-1.5">
                  <View className="w-5 h-5 rounded-md bg-primarySoft items-center justify-center">
                    <Target size={11} color={colors.primary} />
                  </View>
                  <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                    {isVietnamese ? 'Mục tiêu điểm (Band)' : 'Target Band'}
                  </Text>
                </View>

                {hasActiveFilter ? (
                  <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(140)}>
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
                  </Animated.View>
                ) : null}
              </View>

              <View className="flex-row flex-wrap gap-1.5">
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
              </View>
            </View>

            <View style={{ paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
              <View className="flex-row items-center gap-1.5 mb-2">
                <View className="w-5 h-5 rounded-md bg-infoSoft items-center justify-center">
                  <BookOpen size={11} color="#0284C7" />
                </View>
                <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                  {isVietnamese ? 'Dạng bài thi (Exam Part)' : 'Exam Part'}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-1.5">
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
              </View>
            </View>

            {availableTopics.length > 0 ? (
              <View style={{ paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.borderLight }}>
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-1.5">
                    <View className="w-5 h-5 rounded-md bg-warningSoft items-center justify-center">
                      <Tag size={11} color="#D97706" />
                    </View>
                    <Text className="text-[10.5px] font-black uppercase tracking-wider text-textTertiary">
                      {isVietnamese ? 'Chủ đề từ vựng' : 'Vocabulary Topics'}
                    </Text>
                  </View>
                  {selectedTopics.length > 0 ? (
                    <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
                      <TouchableOpacity onPress={onClearTopics} activeOpacity={0.75}>
                        <Text className="text-[10.5px] font-extrabold text-primary">
                          {isVietnamese ? 'Bỏ chọn hết' : 'Clear all'}
                        </Text>
                      </TouchableOpacity>
                    </Animated.View>
                  ) : (
                    <Text className="text-[10.5px] font-semibold text-textTertiary">
                      {availableTopics.length} {isVietnamese ? 'chủ đề' : 'topics'}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  onPress={() => setTopicModalVisible(true)}
                  activeOpacity={0.8}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: selectedTopics.length > 0 ? colors.primary : colors.border,
                    borderRadius: 14,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                  }}
                >
                  <View className="flex-row items-center gap-2 flex-1 mr-2">
                    <Search size={14} color={selectedTopics.length > 0 ? colors.primary : colors.textTertiary} />
                    <Text
                      className={`text-xs font-bold ${
                        selectedTopics.length > 0 ? 'text-primary' : 'text-textSecondary'
                      }`}
                      numberOfLines={1}
                    >
                      {selectedTopics.length > 0
                        ? isVietnamese
                          ? `Đã chọn ${selectedTopics.length} chủ đề • Bấm để thêm/sửa`
                          : `${selectedTopics.length} topics selected • Tap to edit`
                        : isVietnamese
                          ? `Chọn nhiều chủ đề (${availableTopics.length} chủ đề)...`
                          : `Select multiple topics (${availableTopics.length})...`}
                    </Text>
                  </View>
                  <View className="w-6 h-6 rounded-lg bg-surface items-center justify-center border border-border/80">
                    <ChevronRight size={13} color={colors.textSecondary} />
                  </View>
                </TouchableOpacity>

                {selectedTopicObjects.length > 0 ? (
                  <Animated.View
                    layout={CHIP_LAYOUT_TRANSITION}
                    className="flex-row flex-wrap gap-1.5 mt-2.5"
                  >
                    {selectedTopicObjects.map((topic) => {
                      const id = String(topic._id || topic.id || '')
                      const label =
                        (isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi) ||
                        ''
                      return (
                        <AnimatedSelectedTag
                          key={`selected-${id}`}
                          label={label}
                          onRemove={() => onToggleTopic(id)}
                        />
                      )
                    })}
                  </Animated.View>
                ) : (
                  <Animated.View
                    layout={CHIP_LAYOUT_TRANSITION}
                    className="flex-row flex-wrap gap-1.5 mt-2.5"
                  >
                    {quickSuggestTopics.map((topic) => {
                      const id = String(topic._id || topic.id || '')
                      const label =
                        (isVietnamese ? topic.name_vi || topic.name_en : topic.name_en || topic.name_vi) ||
                        ''
                      return (
                        <AnimatedFilterChip
                          key={`quick-${id}`}
                          label={label}
                          active={false}
                          activeBackgroundColor={colors.primary}
                          onPress={() => onToggleTopic(id)}
                        />
                      )
                    })}
                  </Animated.View>
                )}
              </View>
            ) : null}
          </Animated.View>
        </View>
      </Animated.View>

      <Modal
        visible={topicModalVisible}
        animationType="fade"
        transparent statusBarTranslucent
        onRequestClose={() => setTopicModalVisible(false)}
      >
        <View className="flex-1 bg-black/50 justify-end">
          <Pressable
            className="flex-1"
            onPress={() => {
              setTopicModalVisible(false)
              setTopicSearch('')
            }}
          />
          <Animated.View
            entering={SlideInDown.duration(300).easing(OPEN_EASING)}
            className="bg-surface rounded-t-3xl max-h-[82%] pt-4 pb-8 px-4"
          >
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
                onPress={() => {
                  setTopicModalVisible(false)
                  setTopicSearch('')
                }}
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
                <AnimatedTopicModalRow
                  label={isVietnamese ? 'Tất cả chủ đề' : 'All Topics'}
                  active={selectedTopics.length === 0}
                  onPress={onClearTopics}
                />
              }
              renderItem={({ item }) => {
                const id = String(item._id || item.id || '')
                const active = selectedTopics.includes(id)
                const label = isVietnamese
                  ? item.name_vi || item.name_en
                  : item.name_en || item.name_vi
                const subLabel = isVietnamese ? item.name_en : item.name_vi
                return (
                  <AnimatedTopicModalRow
                    label={label || ''}
                    subLabel={subLabel}
                    active={active}
                    onPress={() => onToggleTopic(id)}
                  />
                )
              }}
            />

            <View className="flex-row gap-2.5 pt-3 border-t border-border/70">
              {selectedTopics.length > 0 ? (
                <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)}>
                  <TouchableOpacity
                    onPress={onClearTopics}
                    activeOpacity={0.82}
                    className="px-4 py-3 rounded-2xl bg-surfaceSubtle border border-border"
                  >
                    <Text className="text-xs font-extrabold text-textSecondary">
                      {isVietnamese ? 'Bỏ chọn' : 'Clear'}
                    </Text>
                  </TouchableOpacity>
                </Animated.View>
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
          </Animated.View>
        </View>
      </Modal>
    </>
  )
}
