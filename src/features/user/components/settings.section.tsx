// Nhóm cài đặt và hàng công tắc sử dụng màu giao diện và chuyển động dùng chung.
import type { ReactNode } from 'react'
import { View, Text } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedSwitch } from '@/components/ui/motion/animated.switch'

export type SettingsBadgeTone =
  | 'success'
  | 'warning'
  | 'error'
  | 'primary'
  | 'neutral'

const BADGE_CLASS: Record<SettingsBadgeTone, { bg: string; text: string }> = {
  success: { bg: 'bg-successSoft', text: 'text-success' },
  warning: { bg: 'bg-warningSoft', text: 'text-warning' },
  error: { bg: 'bg-errorSoft', text: 'text-error' },
  primary: { bg: 'bg-primarySoft', text: 'text-primary' },
  neutral: { bg: 'bg-surfaceSubtle', text: 'text-textTertiary' },
}

export function SettingsSection({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <View className="gap-3">
      <View className="px-1 gap-1">
        <Text className="text-[15px] font-extrabold text-textPrimary">
          {title}
        </Text>
        {subtitle ? (
          <Text className="text-xs text-textTertiary leading-5">
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="bg-surface rounded-3xl border border-border overflow-hidden">
        {children}
      </View>
    </View>
  )
}

export function SettingsRow({
  icon: Icon,
  title,
  description,
  value,
  disabled,
  isLast = false,
  statusBadge,
  onChange,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  value: boolean
  disabled?: boolean
  isLast?: boolean
  statusBadge?: { label: string; tone: SettingsBadgeTone }
  onChange: (next: boolean) => void
  children?: ReactNode
}) {
  const { colors } = useTheme()
  const badgeStyle = statusBadge ? BADGE_CLASS[statusBadge.tone] : null
  return (
    <View
      className={`px-4 py-4 gap-3 ${isLast ? '' : 'border-b border-borderLight'}`}
    >
      <View className="flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-2xl bg-primarySoft items-center justify-center">
          <Icon size={19} color={colors.primary} />
        </View>
        <View className="flex-1 gap-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-[13px] font-bold text-textPrimary">
              {title}
            </Text>
            {statusBadge && badgeStyle ? (
              <View className={`px-2 py-0.5 rounded-full ${badgeStyle.bg}`}>
                <Text className={`text-[10px] font-bold ${badgeStyle.text}`}>
                  {statusBadge.label}
                </Text>
              </View>
            ) : null}
          </View>
          <Text className="text-xs text-textTertiary leading-5">
            {description}
          </Text>
        </View>
        <AnimatedSwitch
          accessibilityLabel={title}
          value={value}
          disabled={disabled}
          onValueChange={onChange}
        />
      </View>
      {children}
    </View>
  )
}
