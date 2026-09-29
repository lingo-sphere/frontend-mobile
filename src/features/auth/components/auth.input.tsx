// Thành phần ô nhập liệu biểu mẫu xác thực chuẩn thiết kế EdTech với hiệu ứng focus và khoảng cách công thái học
import { useState, ReactNode } from 'react'
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
} from 'react-native'
import { theme } from '@/styles/theme'

interface AuthInputProps extends Omit<TextInputProps, 'style'> {
  label: string
  renderIcon: (color: string) => ReactNode
  rightElement?: ReactNode
  labelRight?: ReactNode
  containerClassName?: string
  isError?: boolean
}

export function AuthInput({
  label,
  renderIcon,
  rightElement,
  labelRight,
  containerClassName = 'mb-3.5',
  isError = false,
  ...inputProps
}: AuthInputProps) {
  const [isFocused, setIsFocused] = useState(false)

  const activeColor = isError
    ? theme.colors.error
    : isFocused
      ? theme.colors.primary
      : theme.colors.textTertiary

  return (
    <View className={containerClassName}>
      <View className="flex-row items-center justify-between mb-1.5">
        <Text className="text-xs font-bold text-textSecondary">{label}</Text>
        {labelRight}
      </View>

      <View
        className="flex-row items-center rounded-2xl px-4 border"
        style={[
          styles.container,
          {
            borderColor: isError
              ? theme.colors.error
              : isFocused
                ? theme.colors.primary
                : '#E2E8F0',
            backgroundColor: isError
              ? '#FEF2F2'
              : isFocused
                ? '#FFFFFF'
                : '#F8FAFC',
          },
        ]}
      >
        <View style={styles.iconContainer}>
          {renderIcon(activeColor)}
        </View>

        <TextInput
          {...inputProps}
          className="flex-1 text-sm text-textPrimary font-medium h-full"
          placeholderTextColor="#94A3B8"
          onFocus={(e) => {
            setIsFocused(true)
            inputProps.onFocus?.(e)
          }}
          onBlur={(e) => {
            setIsFocused(false)
            inputProps.onBlur?.(e)
          }}
        />

        {rightElement ? (
          <View style={styles.rightElementContainer}>
            {rightElement}
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    height: 52,
  },
  iconContainer: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rightElementContainer: {
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
