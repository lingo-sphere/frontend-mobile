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
  containerClassName = 'mb-4',
  isError = false,
  ...inputProps
}: AuthInputProps) {
  const [isFocused, setIsFocused] = useState(false)

  const activeColor = isError
    ? theme.colors.error
    : isFocused
      ? theme.colors.primary
      : theme.colors.textDisabled

  return (
    <View className={containerClassName}>
      <View className="flex-row items-center justify-between mb-1.5 px-0.5">
        <Text className="text-xs font-bold text-textPrimary tracking-tight">{label}</Text>
        {labelRight}
      </View>

      <View
        className="flex-row items-center rounded-2xl px-3.5 border transition-all"
        style={[
          styles.container,
          {
            borderColor: isError
              ? theme.colors.error
              : isFocused
                ? theme.colors.primary
                : theme.colors.border,
            backgroundColor: isError
              ? theme.colors.errorSoft
              : isFocused
                ? theme.colors.surface
                : theme.colors.background,
            shadowColor: isFocused ? theme.colors.primary : 'transparent',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: isFocused ? 0.08 : 0,
            shadowRadius: 6,
            elevation: isFocused ? 2 : 0,
          },
        ]}
      >
        <View style={styles.iconContainer}>
          {renderIcon(activeColor)}
        </View>

        <TextInput
          {...inputProps}
          className="flex-1 text-sm text-textPrimary font-semibold h-full"
          placeholderTextColor={theme.colors.textDisabled}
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
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rightElementContainer: {
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
