// Bộ lọc chủ điểm ngữ pháp dùng chung cho 5 kỹ năng luyện tập trên Mobile (đồng bộ giao diện AppBottomSheet và tìm kiếm không dấu).
import { useMemo, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { BookMarked, Check, ChevronRight, Search, X } from 'lucide-react-native'
import { api } from '@/services/api.client'
import { useTheme } from '@/contexts/theme.context'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'
import { normalizePracticeText } from '@/features/practice/components/context.filter'

export interface PracticeGrammarItem {
  _id: string
  code?: string
  name_en?: string
  name_vi?: string
  cefr_level?: string
  status?: string
}

export function usePracticeGrammarQuery() {
  return useQuery<PracticeGrammarItem[]>({
    queryKey: ['practice-grammar-knowledge-list'],
    queryFn: async () => {
      const res = await api.get<PracticeGrammarItem[]>('/practice/grammar/topics')
      return Array.isArray(res) ? res : []
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function matchesPracticeGrammar(
  item: {
    grammar_knowledge_id?: string | null
    target_grammar_knowledge_ids?: string[] | null
  },
  selectedGrammarId: string,
): boolean {
  const selectedIds = selectedGrammarId
    ? selectedGrammarId
        .split(',')
        .map((id) => id.trim())
        .filter((id) => Boolean(id) && id.toUpperCase() !== 'ALL')
    : []
  if (selectedIds.length === 0) return true

  const itemIds = new Set<string>()
  if (item.grammar_knowledge_id) {
    itemIds.add(String(item.grammar_knowledge_id).trim())
  }
  if (Array.isArray(item.target_grammar_knowledge_ids)) {
    for (const id of item.target_grammar_knowledge_ids) {
      if (id) itemIds.add(String(id).trim())
    }
  }
  return selectedIds.some((id) => itemIds.has(id))
}

export interface GrammarFilterProps {
  value: string
  onChange: (id: string) => void
}

export function GrammarFilter({ value, onChange }: GrammarFilterProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const query = usePracticeGrammarQuery()

  const { rows, activeLabel } = useMemo(() => {
    const list = query.data || []
    const byId = new Map(list.map((row) => [String(row._id), row]))

    const displayName = (row: PracticeGrammarItem) =>
      (isVi ? row.name_vi || row.name_en : row.name_en || row.name_vi) ||
      (isVi ? 'Chủ điểm ngữ pháp' : 'Grammar point')

    const cefrRank: Record<string, number> = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6 }
    const filteredRows = list
      .filter((row) => !row.status || row.status === 'ACTIVE')
      .map((row) => ({
        id: String(row._id),
        label: displayName(row),
        cefr: row.cefr_level || '',
        searchText: normalizePracticeText(
          `${row.name_vi || ''} ${row.name_en || ''} ${row.code || ''} ${row.cefr_level || ''}`,
        ),
      }))
      .filter((row) => !search.trim() || row.searchText.includes(normalizePracticeText(search)))
      .sort((a, b) => {
        const rankDiff = (cefrRank[a.cefr.toUpperCase()] ?? 99) - (cefrRank[b.cefr.toUpperCase()] ?? 99)
        if (rankDiff !== 0) return rankDiff
        return a.label.localeCompare(b.label, isVi ? 'vi' : 'en')
      })

    const selectedRow = value ? byId.get(value) : undefined
    const selected = selectedRow
      ? `${displayName(selectedRow)}${selectedRow.cefr_level ? ` (${selectedRow.cefr_level})` : ''}`
      : isVi
        ? 'Tất cả chủ điểm ngữ pháp'
        : 'All grammar points'

    return { rows: filteredRows, activeLabel: selected }
  }, [query.data, search, value, isVi])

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
            <BookMarked size={13} color={value ? '#FFFFFF' : colors.primary} />
          </View>
          <View className="flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-textTertiary">
              {isVi ? 'Chủ điểm ngữ pháp' : 'Grammar point'}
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

      <AppBottomSheet
        visible={open}
        onClose={() => {
          setOpen(false)
          setSearch('')
        }}
        title={isVi ? 'Chọn chủ điểm ngữ pháp' : 'Select grammar point'}
        subtitle={isVi ? `${rows.length} chủ điểm khả dụng` : `${rows.length} grammar points available`}
        maxHeightRatio={0.82}
      >
        <View className="flex-row items-center bg-surfaceSubtle rounded-2xl px-3.5 h-11 border border-border mb-3">
          <Search size={15} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={
              isVi ? 'Tìm chủ điểm ngữ pháp (hỗ trợ không dấu)...' : 'Search grammar points...'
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
              {isVi ? 'Tất cả chủ điểm ngữ pháp' : 'All grammar points'}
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
              {isVi ? 'Không tìm thấy chủ điểm ngữ pháp phù hợp.' : 'No matching grammar points found.'}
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
                    {row.cefr ? (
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
                          {row.cefr}
                        </Text>
                      </View>
                    ) : null}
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
