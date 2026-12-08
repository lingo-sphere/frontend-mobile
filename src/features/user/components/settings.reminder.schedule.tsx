// Chỉnh giờ, ngày và múi giờ của lịch nhắc học do backend quản lý.
import { useState } from 'react'
import { View, Text, TextInput } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  REMINDER_DAY_OPTIONS,
  type SettingsUiState,
} from '@/features/user/lib/user.settings'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { useTheme } from '@/contexts/theme.context'

const ENGLISH_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
const TIME_24H = /^([01]\d|2[0-3]):[0-5]\d$/

export function SettingsReminderSchedule({
  data,
  disabled,
  update,
}: {
  data: SettingsUiState
  disabled: boolean
  update: (patch: Partial<SettingsUiState>) => void
}) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const [time, setTime] = useState(data.reminderTime)
  const [invalid, setInvalid] = useState(false)
  const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const labels = i18n.language.startsWith('en')
    ? ENGLISH_DAYS
    : REMINDER_DAY_OPTIONS

  const commitIfValid = (value: string) => {
    if (TIME_24H.test(value)) {
      setInvalid(false)
      if (value !== data.reminderTime) update({ reminderTime: value })
      return true
    }
    return false
  }

  return (
    <View className="bg-background rounded-2xl p-3 gap-3">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-xs font-bold text-textSecondary flex-1">
          {t('systemSettings.reminderTime')}
        </Text>
        <TextInput
          value={time}
          editable={!disabled}
          maxLength={5}
          keyboardType="numbers-and-punctuation"
          accessibilityLabel={t('systemSettings.reminderTime')}
          onChangeText={(text) => {
            setTime(text)
            if (text.length === 5) {
              if (!commitIfValid(text)) setInvalid(true)
            } else {
              setInvalid(false)
            }
          }}
          onEndEditing={() => {
            if (!commitIfValid(time)) {
              setInvalid(true)
            }
          }}
          style={{
            color: colors.textPrimary,
            borderColor: invalid ? colors.error : colors.border,
          }}
          className="bg-surface border rounded-xl px-4 py-2 font-bold text-center min-w-24"
        />
      </View>
      {invalid ? (
        <Text className="text-xs text-error">
          {t('systemSettings.invalidTime')}
        </Text>
      ) : null}
      <View className="flex-row gap-1.5">
        {REMINDER_DAY_OPTIONS.map((day, index) => {
          const selected =
            data.reminderDays.includes(day) ||
            data.reminderDays.some((value) =>
              ['ALL', 'daily', 'everyday'].includes(value),
            )
          return (
            <AnimatedPressable
              key={day}
              disabled={disabled}
              accessibilityLabel={labels[index]}
              accessibilityState={{ selected }}
              onPress={() => {
                const days = data.reminderDays.some((value) =>
                  ['ALL', 'daily', 'everyday'].includes(value),
                )
                  ? [...REMINDER_DAY_OPTIONS]
                  : data.reminderDays
                if (selected && days.length === 1) return
                const nextDays = selected
                  ? days.filter((value) => value !== day)
                  : REMINDER_DAY_OPTIONS.filter(
                      (option) => option === day || days.includes(option),
                    )
                update({ reminderDays: nextDays })
              }}
              className={`flex-1 min-h-10 rounded-xl items-center justify-center ${
                selected ? 'bg-primary' : 'bg-surface border border-border'
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  selected ? 'text-primaryForeground' : 'text-textSecondary'
                }`}
              >
                {labels[index]}
              </Text>
            </AnimatedPressable>
          )
        })}
      </View>
      <Text className="text-[11px] text-textTertiary leading-5">
        {t('systemSettings.timezone', { zone: data.reminderTimezone })}
      </Text>
      {deviceZone && deviceZone !== data.reminderTimezone ? (
        <AnimatedPressable
          disabled={disabled}
          onPress={() => update({ reminderTimezone: deviceZone })}
          className="self-start rounded-full bg-primarySoft px-3.5 py-2"
        >
          <Text className="text-xs font-bold text-primary">
            {t('systemSettings.useDeviceTimezone', { zone: deviceZone })}
          </Text>
        </AnimatedPressable>
      ) : null}
      <Text className="text-[11px] text-textTertiary leading-5">
        {t('systemSettings.serverSchedule')}
      </Text>
    </View>
  )
}
