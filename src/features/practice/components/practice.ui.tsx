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
import i18n from 'i18next'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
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
  const { colors } = useTheme()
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
        <ActivityIndicator color={secondary ? colors.primary : '#fff'} />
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
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <View className="rounded-xl border border-error/30 bg-surface p-3 gap-2">
      <Text accessibilityRole="alert" className="text-sm text-error">
        {error}
      </Text>
      {!!onRetry && <Action label={isVi ? 'Thử lại' : 'Retry'} secondary onPress={onRetry} />}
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
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <View className="p-6 flex-row gap-2 items-center">
      <ActivityIndicator color={colors.primary} />
      <Text className="text-textSecondary">{isVi ? 'Đang tải…' : 'Loading…'}</Text>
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
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-4 py-2 border-b border-border bg-surface flex-row items-center">
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={isVi ? 'Quay lại' : 'Back'} onPress={onBack || (() => router.back())} className="min-h-11 flex-row items-center gap-2 pr-4">
          <ArrowLeft size={19} color={colors.textPrimary} />
          <Text className="text-sm font-semibold text-textPrimary">{isVi ? 'Quay lại' : 'Back'}</Text>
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
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const resolvedPlaceholder = placeholder ?? (isVi ? 'Tìm kiếm bài tập…' : 'Search exercises…')
  return (
    <TextInput
      accessibilityLabel={resolvedPlaceholder}
      value={value}
      onChangeText={onChange}
      placeholder={resolvedPlaceholder}
      placeholderTextColor={colors.textTertiary}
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
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <View className="gap-2">
      <Text className="text-xs text-textSecondary">{isVi ? 'Độ khó' : 'Difficulty'}</Text>
      <Tabs
        value={value}
        onChange={(key) => onChange(key as PracticeDifficulty | 'all')}
        items={[
          { key: 'all', label: isVi ? 'Tất cả' : 'All' },
          ...PRACTICE_DIFFICULTIES.map((key) => ({
            key,
            label:
              practiceDifficultyLabel(key, isVi) +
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
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return (
    <View className="gap-2">
      <Text className="text-sm text-textSecondary">
        {isVi ? 'Trang' : 'Page'} {page} / {Math.max(1, totalPages)}
        {total !== undefined && ` · ${total} ${isVi ? 'kết quả' : 'results'}`}
        {total !== undefined && !!total && size
          ? ` · ${isVi ? 'Hiển thị' : 'Showing'} ${(page - 1) * size + 1}–${Math.min(page * size, total)}`
          : ''}
      </Text>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Action
            label={isVi ? 'Trang trước' : 'Previous'}
            secondary
            disabled={page <= 1}
            onPress={() => onChange(page - 1)}
          />
        </View>
        <View className="flex-1">
          <Action
            label={isVi ? 'Trang sau' : 'Next'}
            secondary
            disabled={page >= totalPages}
            onPress={() => onChange(page + 1)}
          />
        </View>
      </View>
    </View>
  )
}
export const failureText = (error: unknown) => {
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  return error instanceof Error
    ? error.message
    : isVi
      ? 'Không kết nối được máy chủ. Hãy thử lại.'
      : 'Could not connect to server. Please try again.'
}
