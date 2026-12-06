// Bộ lọc chủ đề ngữ cảnh cho luyện nghe và luyện đọc sử dụng Bottom Sheet mượt mà và tương thích Dark Mode
import { useMemo, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Check, ChevronRight, Search, Tag, X } from 'lucide-react-native'
import { api } from '@/services/api.client'
import { useTheme } from '@/contexts/theme.context'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

interface ContextItem {
  _id: string
  name_en: string
  name_vi?: string
  parent_id?: string
  domains?: string[]
  status?: string
}

function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
}

export interface ContextFilterProps {
  domain: 'READING' | 'LISTENING'
  value: string
  onChange: (id: string) => void
}

export function ContextFilter({ domain, value, onChange }: ContextFilterProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')

  const query = useQuery({
    queryKey: ['practice-contexts', domain],
    queryFn: () => api.get<ContextItem[]>('/practice/contexts', { status: 'ACTIVE' }),
    staleTime: 300000,
  })

  const { rows, activeLabel } = useMemo(() => {
    const list = query.data || []
    const byId = new Map(list.map((row) => [row._id, row]))

    const buildPathName = (row: ContextItem) => {
      const parts: string[] = []
      const seen = new Set<string>()
      let current: ContextItem | undefined = row
      while (current && !seen.has(current._id)) {
        seen.add(current._id)
        parts.unshift(isVi ? current.name_vi || current.name_en : current.name_en || current.name_vi || '')
        current = current.parent_id ? byId.get(current.parent_id) : undefined
      }
      return parts.join(' › ')
    }

    const filteredRows = list
      .filter(
        (row) =>
          (!row.status || row.status === 'ACTIVE') &&
          (!row.domains?.length || row.domains.includes(domain)),
      )
      .map((row) => ({ id: row._id, label: buildPathName(row) }))
      .filter((row) => !search.trim() || normalizeText(row.label).includes(normalizeText(search)))
      .sort((a, b) => a.label.localeCompare(b.label, isVi ? 'vi' : 'en'))

    const selected = value && byId.get(value) ? buildPathName(byId.get(value)!) : isVi ? 'Tất cả chủ đề' : 'All topics'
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
              {isVi ? 'Chủ đề ngữ cảnh' : 'Topic context'}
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

      {value ? (
        <Text className="text-[10.5px] font-medium text-textTertiary px-1">
          {isVi ? 'Bao gồm cả các chủ đề con liên quan.' : 'Includes related subtopics.'}
        </Text>
      ) : null}

      {query.error ? (
        <View className="flex-row items-center justify-between px-3 py-2 rounded-xl bg-errorSoft border border-error/25">
          <Text className="text-xs font-semibold text-error">
            {isVi ? 'Không tải được bộ lọc chủ đề.' : 'Could not load topic filter.'}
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
        title={isVi ? 'Chọn chủ đề ngữ cảnh' : 'Select topic'}
        subtitle={isVi ? `${rows.length} chủ đề khả dụng` : `${rows.length} topics available`}
        maxHeightRatio={0.82}
      >
        <View className="flex-row items-center bg-surfaceSubtle rounded-2xl px-3.5 h-11 border border-border mb-3">
          <Search size={15} color={colors.textTertiary} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={isVi ? 'Tìm chủ đề (hỗ trợ không dấu)...' : 'Search topics...'}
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
            <Text className={`text-xs font-extrabold ${!value ? 'text-primary' : 'text-textPrimary'}`}>
              {isVi ? 'Tất cả chủ đề' : 'All topics'}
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
              {isVi ? 'Không tìm thấy chủ đề phù hợp.' : 'No matching topics found.'}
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
                  >
                    {row.label}
                  </Text>
                  <View
                    className={`w-5 h-5 rounded-md items-center justify-center border ${
                      selected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    {selected ? <Check size={12} color="#FFFFFF" strokeWidth={3} /> : null}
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
