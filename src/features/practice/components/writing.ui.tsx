import type { ReactNode } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTheme } from '@/contexts/theme.context'
import { tUi, useUiLanguage } from '@/i18n/ui.text'
export function WritingAction({
  label,
  onPress,
  disabled = false,
  busy = false,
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
      className={`min-h-11 px-4 py-3 rounded-xl items-center justify-center border ${
        secondary ? 'bg-surface border-border' : 'bg-primary border-primary'
      } ${disabled || busy ? 'opacity-50' : ''}`}
    >
      {busy ? (
        <ActivityIndicator
          size="small"
          color={secondary ? colors.textPrimary : '#fff'}
        />
      ) : (
        <Text
          className={`text-sm font-bold ${
            secondary ? 'text-textPrimary' : 'text-white'
          }`}
        >
          {label}
        </Text>
      )}
    </TouchableOpacity>
  )
}
export function WritingSection({ children }: { children: ReactNode }) {
  return (
    <View className="rounded-2xl border border-border bg-surface p-4 gap-3">
      {children}
    </View>
  )
}
export function WritingError({
  message,
  onRetry,
  retryLabel = tUi('Thử lại'),
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  useUiLanguage()
  return (
    <View className="rounded-xl border border-error/30 bg-surface p-3 gap-2">
      <Text accessibilityRole="alert" className="text-sm text-error">
        {message}
      </Text>
      {!!onRetry && (
        <WritingAction label={retryLabel} secondary onPress={onRetry} />
      )}
    </View>
  )
}
