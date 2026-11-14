import { useState } from 'react'
import { Modal, ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import { Action, Loading, Notice, SearchField } from './PracticeUi'

interface Context {
  _id: string
  name_en: string
  name_vi?: string
  parent_id?: string
  domains?: string[]
  status?: string
}
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
export function ContextFilter({
  domain,
  value,
  onChange,
}: {
  domain: 'READING' | 'LISTENING'
  value: string
  onChange: (id: string) => void
}) {
  const [open, setOpen] = useState(false),
    [search, setSearch] = useState('')
  const query = useQuery({
    queryKey: ['practice-contexts', domain],
    queryFn: () =>
      api.get<Context[]>('/practice/contexts', { status: 'ACTIVE' }),
    staleTime: 300000,
  })
  const byId = new Map((query.data || []).map((row) => [row._id, row]))
  function name(row: Context) {
    const parts: string[] = [],
      seen = new Set<string>()
    let current: Context | undefined = row
    while (current && !seen.has(current._id)) {
      seen.add(current._id)
      parts.unshift(current.name_vi || current.name_en)
      current = current.parent_id ? byId.get(current.parent_id) : undefined
    }
    return parts.join(' › ')
  }
  const rows = (query.data || [])
    .filter(
      (row) =>
        (!row.status || row.status === 'ACTIVE') &&
        (!row.domains?.length || row.domains.includes(domain)),
    )
    .map((row) => ({ id: row._id, label: name(row) }))
    .filter(
      (row) => !search || normalize(row.label).includes(normalize(search)),
    )
    .sort((a, b) => a.label.localeCompare(b.label, 'vi'))
  const label =
    value && byId.get(value) ? name(byId.get(value)!) : 'Tất cả chủ đề'
  function select(id: string) {
    onChange(id)
    setOpen(false)
    setSearch('')
  }
  return (
    <View className="gap-2">
      <Action
        secondary
        label={`Chủ đề: ${label}`}
        onPress={() => setOpen(true)}
      />
      {!!value && (
        <Text className="text-xs text-textSecondary">
          Bao gồm các chủ đề con.
        </Text>
      )}
      {!!query.error && (
        <Notice
          error="Không tải được bộ lọc chủ đề."
          onRetry={() => void query.refetch()}
        />
      )}
      <Modal
        visible={open}
        onRequestClose={() => setOpen(false)}
        animationType="slide"
      >
        <SafeAreaView accessibilityViewIsModal className="flex-1 bg-background">
          <View className="p-4 gap-3 border-b border-border">
            <Text
              accessibilityRole="header"
              className="text-xl font-bold text-textPrimary"
            >
              Chọn chủ đề
            </Text>
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Tìm chủ đề…"
            />
            <Action
              secondary
              label="Đóng bộ lọc"
              onPress={() => setOpen(false)}
            />
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, gap: 8 }}
          >
            <Action
              secondary={!!value}
              label="Tất cả chủ đề"
              onPress={() => select('')}
            />
            {query.isPending ? (
              <Loading />
            ) : (
              rows.map((row) => (
                <Action
                  secondary={value !== row.id}
                  key={row.id}
                  label={row.label}
                  onPress={() => select(row.id)}
                />
              ))
            )}
            {!query.isPending && !rows.length && (
              <Text className="text-textSecondary">
                Không có chủ đề phù hợp.
              </Text>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  )
}
