// Bộ lọc chủ đề ngữ cảnh dùng chung cho cả 5 kỹ năng luyện tập trên Mobile (hiển thị phẳng đồng đều, sắp xếp popular_7d, badge số bài, tìm kiếm không dấu).
import { useMemo, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, Search, Tag, X } from 'lucide-react-native'
import { api } from '@/services/api.client'
import { useTheme } from '@/contexts/theme.context'
import { tUi } from '@/i18n/ui.text'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

export type PracticeContextDomain =
  | 'READING'
  | 'LISTENING'
  | 'SPEAKING'
  | 'WRITING'
  | 'GRAMMAR'

export interface ContextItem {
  _id: string
  code?: string
  name_en: string
  name_vi?: string
  parent_id?: string
  domains?: string[]
  status?: string
  total_exercises?: number
  usage_count?: number
  recent_learners_7d?: number
}

export function normalizePracticeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
}

export function usePracticeContextsQuery(
  domain: PracticeContextDomain,
  readingType?: string,
) {
  return useQuery<ContextItem[]>({
    queryKey: ['practice-contexts', 'popular_7d', domain, readingType || 'ALL'],
    queryFn: async () => {
      const params: Record<string, string> = {
        status: 'ACTIVE',
        sort: 'popular_7d',
        domain,
      }
      if (domain === 'READING' && readingType) {
        params.reading_type = readingType
      }
      const res = await api.get<ContextItem[]>('/practice/contexts', params)
      return Array.isArray(res) ? res : []
    },
    staleTime: 120000,
  })
}

export function matchesPracticeContext(
  item: {
    context_id?: string | null
    topic_id?: string | null
    context_path?: string[] | null
    topic_name?: string | null
  },
  selectedContextId: string,
  allContexts: ContextItem[],
): boolean {
  if (!selectedContextId) return true
  const selected = allContexts.find(
    (c) => c._id === selectedContextId || c.code === selectedContextId,
  )

  const acceptedIds = new Set<string>([selectedContextId])
  const acceptedNames = new Set<string>()
  if (selected) {
    acceptedIds.add(selected._id)
    if (selected.code) acceptedIds.add(selected.code)
    if (selected.name_vi) acceptedNames.add(normalizePracticeText(selected.name_vi))
    if (selected.name_en) acceptedNames.add(normalizePracticeText(selected.name_en))

    let changed = true
    while (changed) {
      changed = false
      for (const ctx of allContexts) {
        if (ctx.parent_id && acceptedIds.has(ctx.parent_id) && !acceptedIds.has(ctx._id)) {
          acceptedIds.add(ctx._id)
          if (ctx.code) acceptedIds.add(ctx.code)
          if (ctx.name_vi) acceptedNames.add(normalizePracticeText(ctx.name_vi))
          if (ctx.name_en) acceptedNames.add(normalizePracticeText(ctx.name_en))
          changed = true
        }
      }
    }
  }

  if (item.context_id && acceptedIds.has(item.context_id)) return true
  if (item.topic_id && acceptedIds.has(item.topic_id)) return true
  if (Array.isArray(item.context_path) && item.context_path.some((p) => acceptedIds.has(p))) {
    return true
  }
  if (item.topic_name && acceptedNames.size > 0) {
    const normTopic = normalizePracticeText(item.topic_name)
    for (const name of acceptedNames) {
      if (name && (normTopic.includes(name) || name.includes(normTopic))) return true
    }
  }
  return false
}

export interface ContextFilterProps {
  domain: PracticeContextDomain
  readingType?: string
  value: string
  onChange: (id: string) => void
}

export function ContextFilter({
  domain,
  readingType,
  value,
  onChange,
}: ContextFilterProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const query = usePracticeContextsQuery(domain, readingType)

  const { rows, activeLabel } = useMemo(() => {
    const list = query.data || []
    const byId = new Map(list.map((row) => [row._id, row]))

    const flatName = (row: ContextItem) =>
      (isVi ? row.name_vi || row.name_en : row.name_en || row.name_vi) || tUi('Ngữ cảnh học tập')

    const filteredRows = list
      .filter(
        (row) =>
          (!row.status || row.status === 'ACTIVE') &&
          (!row.domains?.length || row.domains.includes(domain)),
      )
      .map((row) => ({
        id: row._id,
        label: flatName(row),
        recentLearners: Number(row.recent_learners_7d ?? 0),
        exerciseCount: Number(row.total_exercises ?? 0),
        usageCount: Number(row.usage_count ?? 0),
        searchText: normalizePracticeText(
          `${row.name_vi || ''} ${row.name_en || ''} ${row.code || ''}`,
        ),
      }))
      .filter((row) => !search.trim() || row.searchText.includes(normalizePracticeText(search)))
      .sort((a, b) => {
        if (b.recentLearners !== a.recentLearners) return b.recentLearners - a.recentLearners
        if (b.exerciseCount !== a.exerciseCount) return b.exerciseCount - a.exerciseCount
        if (b.usageCount !== a.usageCount) return b.usageCount - a.usageCount
        return a.label.localeCompare(b.label, isVi ? 'vi' : 'en')
      })

    const selected =
      value && byId.get(value)
        ? flatName(byId.get(value)!)
        : isVi
          ? 'Tất cả ngữ cảnh'
          : 'All contexts'
    return { rows: filteredRows, activeLabel: selected }
  }, [query.data, domain, search, value, isVi])

  const handleSelect = (id: string) => {
    onChange(id)
    setOpen(false)
    setSearch('')
  }

  return (
    <View className="gap-1.5">
      <AnimatedPressable
        scaleTo={MOTION_SCALE.pressCard}
        onPress={() => setOpen(true)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: value ? colors.primarySoft : colors.surfaceSubtle,
          borderWidth: 1,
          borderColor: value ? colors.primary : colors.border,
          borderRadius: 15,
          paddingHorizontal: 12,
          paddingVertical: 10.5,
        }}
      >
        <View className="flex-row items-center gap-2.5 flex-1 mr-2">
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 9,
              backgroundColor: value ? colors.primary : colors.surface,
              borderWidth: value ? 0 : 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Tag size={13} color={value ? '#FFFFFF' : colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-textTertiary">
              {isVi ? 'Ngữ cảnh' : 'Context'}
            </Text>
            <Text
              className={`text-xs font-extrabold mt-0.5 ${value ? 'text-primary' : 'text-textPrimary'}`}
              numberOfLines={1}
            >
              {activeLabel}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1.5">
          {value ? (
            <TouchableOpacity
              onPress={(event) => {
                event.stopPropagation()
                onChange('')
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="w-6 h-6 rounded-full bg-surface items-center justify-center border border-primary/25"
            >
              <X size={12} color={colors.primary} />
            </TouchableOpacity>
          ) : null}
          <View className="w-6 h-6 rounded-lg bg-surface items-center justify-center border border-border/80">
            <ChevronRight size={13} color={colors.textSecondary} />
          </View>
        </View>
      </AnimatedPressable>

      {query.error ? (
        <View className="flex-row items-center justify-between px-3 py-2 rounded-xl bg-errorSoft border border-error/25">
          <Text className="text-xs font-semibold text-error">
            {isVi ? 'Không tải được bộ lọc ngữ cảnh.' : 'Could not load context filter.'}
          </Text>
          <TouchableOpacity onPress={() => void query.refetch()}>
            <Text className="text-xs font-extrabold text-error underline">
              {isVi ? 'Thử lại' : 'Retry'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <AppBottomSheet
        visible={open}
        onClose={() => {
          setOpen(false)
          setSearch('')
        }}
        title={isVi ? 'Chọn ngữ cảnh luyện tập' : 'Select practice context'}
        subtitle={isVi ? `${rows.length} ngữ cảnh khả dụng` : `${rows.length} contexts available`}
        maxHeightRatio={0.82}
      >
        <View className="flex-row items-center bg-surfaceSubtle rounded-2xl px-3.5 h-11 border border-border mb-3">
          <Search size={15} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={
              isVi ? 'Tìm ngữ cảnh (hỗ trợ không dấu)...' : 'Search contexts...'
            }
            placeholderTextColor={colors.textDisabled}
            className="flex-1 text-xs font-semibold text-textPrimary ml-2"
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <X size={15} color={colors.textTertiary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View className="gap-1.5 pb-4">
          <AnimatedPressable
            scaleTo={0.985}
            onPress={() => handleSelect('')}
            className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl border ${
              !value ? 'bg-primarySoft border-primary/40' : 'bg-surface border-border/70'
            }`}
          >
            <Text
              className={`text-xs font-extrabold ${!value ? 'text-primary' : 'text-textPrimary'}`}
            >
              {isVi ? 'Tất cả ngữ cảnh' : 'All contexts'}
            </Text>
            <View
              className={`w-5 h-5 rounded-md items-center justify-center border ${
                !value ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
              }`}
            >
              {!value ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
            </View>
          </AnimatedPressable>

          {query.isPending ? (
            <View className="py-8 items-center">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : rows.length === 0 ? (
            <Text className="text-xs text-textTertiary text-center py-6">
              {isVi ? 'Không tìm thấy ngữ cảnh phù hợp.' : 'No matching contexts found.'}
            </Text>
          ) : (
            rows.map((row) => {
              const selected = value === row.id
              return (
                <AnimatedPressable
                  key={row.id}
                  scaleTo={0.985}
                  onPress={() => handleSelect(row.id)}
                  className={`flex-row items-center justify-between px-3.5 py-3 rounded-2xl border ${
                    selected ? 'bg-primarySoft border-primary/40' : 'bg-surface border-border/70'
                  }`}
                >
                  <Text
                    className={`flex-1 mr-2 text-xs font-bold ${
                      selected ? 'text-primary' : 'text-textPrimary'
                    }`}
                    numberOfLines={1}
                  >
                    {row.label}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <View
                      className={`px-2 py-0.5 rounded-full ${
                        selected ? 'bg-primary' : 'bg-surfaceSubtle border border-border'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-bold ${
                          selected ? 'text-white' : 'text-textSecondary'
                        }`}
                      >
                        {row.exerciseCount}
                      </Text>
                    </View>
                    <View
                      className={`w-5 h-5 rounded-md items-center justify-center border ${
                        selected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                      }`}
                    >
                      {selected ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
                    </View>
                  </View>
                </AnimatedPressable>
              )
            })
          )}
        </View>
      </AppBottomSheet>
    </View>
  )
}
