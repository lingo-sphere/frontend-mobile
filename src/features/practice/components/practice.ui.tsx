import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { ArrowLeft } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  PRACTICE_DIFFICULTIES,
  practiceDifficultyLabel,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'

export function Action({
  label,
  onPress,
  disabled,
  busy,
  secondary = false,
}: {
  label: string
  onPress: () => void
  disabled?: boolean
  busy?: boolean
  secondary?: boolean
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      className={`min-h-11 rounded-xl border px-4 py-3 items-center justify-center ${secondary ? 'bg-surface border-border' : 'bg-primary border-primary'} ${disabled || busy ? 'opacity-50' : ''}`}
    >
      {busy ? (
        <ActivityIndicator color={secondary ? theme.colors.primary : '#fff'} />
      ) : (
        <Text
          className={`font-semibold text-sm ${secondary ? 'text-textPrimary' : 'text-white'}`}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  )
}
export function Notice({
  error,
  onRetry,
}: {
  error: string
  onRetry?: () => void
}) {
  return (
    <View className="rounded-xl border border-error/30 bg-surface p-3 gap-2">
      <Text accessibilityRole="alert" className="text-sm text-error">
        {error}
      </Text>
      {!!onRetry && <Action label="Thử lại" secondary onPress={onRetry} />}
    </View>
  )
}
export function Panel({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-2xl border border-border bg-surface p-4 gap-3">
      {children}
    </View>
  )
}
export function Loading() {
  return (
    <View className="p-6 flex-row gap-2 items-center">
      <ActivityIndicator color={theme.colors.primary} />
      <Text className="text-textSecondary">Đang tải…</Text>
    </View>
  )
}
export function Tabs({
  value,
  items,
  onChange,
}: {
  value: string
  items: { key: string; label: string }[]
  onChange: (key: string) => void
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8 }}
    >
      {items.map((item) => (
        <TouchableOpacity
          accessibilityRole="tab"
          accessibilityState={{ selected: value === item.key }}
          accessibilityLabel={item.label}
          key={item.key}
          onPress={() => onChange(item.key)}
          className={`min-h-11 px-4 py-3 rounded-xl border ${value === item.key ? 'bg-primary border-primary' : 'bg-surface border-border'}`}
        >
          <Text
            className={`text-sm font-semibold ${value === item.key ? 'text-white' : 'text-textSecondary'}`}
          >
            {item.label}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  )
}
export function PracticeScreen({
  title,
  description,
  children,
  onBack,
}: {
  title: string
  description?: string
  children: ReactNode
  onBack?: () => void
}) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-4 py-2 border-b border-border bg-surface flex-row items-center">
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Quay lại" onPress={onBack || (() => router.back())} className="min-h-11 flex-row items-center gap-2 pr-4">
          <ArrowLeft size={19} color={theme.colors.textPrimary} />
          <Text className="text-sm font-semibold text-textPrimary">Quay lại</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
        <View className="gap-1.5 pb-1">
          <Text
            accessibilityRole="header"
          className="text-xl font-bold text-textPrimary"
          >
            {title}
          </Text>
          {!!description && (
            <Text className="text-sm leading-5 text-textSecondary">{description}</Text>
          )}
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  )
}
export function SearchField({
  value,
  onChange,
  placeholder = 'Tìm kiếm bài tập…',
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <TextInput
      accessibilityLabel={placeholder}
      value={value}
      onChangeText={onChange}
      placeholder={placeholder}
      placeholderTextColor={theme.colors.textTertiary}
      className="min-h-11 rounded-xl border border-border bg-surface px-3 text-sm text-textPrimary"
    />
  )
}
export function DifficultyFilter({
  value,
  onChange,
  counts,
}: {
  value: PracticeDifficulty | 'all'
  onChange: (value: PracticeDifficulty | 'all') => void
  counts?: Record<PracticeDifficulty, number>
}) {
  return (
    <View className="gap-2">
      <Text className="text-xs text-textSecondary">Độ khó</Text>
      <Tabs
        value={value}
        onChange={(key) => onChange(key as PracticeDifficulty | 'all')}
        items={[
          { key: 'all', label: 'Tất cả' },
          ...PRACTICE_DIFFICULTIES.map((key) => ({
            key,
            label:
              practiceDifficultyLabel(key, true) +
              (counts ? ` (${counts[key]})` : ''),
          })),
        ]}
      />
    </View>
  )
}
export function Pages({
  page,
  totalPages,
  total,
  size,
  onChange,
}: {
  page: number
  totalPages: number
  total?: number
  size?: number
  onChange: (page: number) => void
}) {
  return (
    <View className="gap-2">
      <Text className="text-sm text-textSecondary">
        Trang {page} / {Math.max(1, totalPages)}
        {total !== undefined && ` · ${total} kết quả`}
        {total !== undefined && !!total && size
          ? ` · Hiển thị ${(page - 1) * size + 1}–${Math.min(page * size, total)}`
          : ''}
      </Text>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Action
            label="Trang trước"
            secondary
            disabled={page <= 1}
            onPress={() => onChange(page - 1)}
          />
        </View>
        <View className="flex-1">
          <Action
            label="Trang sau"
            secondary
            disabled={page >= totalPages}
            onPress={() => onChange(page + 1)}
          />
        </View>
      </View>
    </View>
  )
}
export const failureText = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'Không kết nối được máy chủ. Hãy thử lại.'
