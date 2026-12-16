import { Text, TouchableOpacity, View } from 'react-native'
import { router } from 'expo-router'
import { Crown, Sparkles, AlertTriangle } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { usePracticeDailyLimit, type PracticeSkill } from '../hooks/use.practice.daily.limit'

export function PracticeDailyLimitNotice({ skill }: { skill: PracticeSkill }) {
  const counter = usePracticeDailyLimit(skill)
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.startsWith('vi')
  if (!counter) return null

  if (counter.is_unlimited) {
    return (
      <View
        accessibilityRole="text"
        className="mx-1 my-2 flex-row items-center gap-2 rounded-xl border border-warning/30 bg-warningSoft/50 px-3 py-2"
      >
        <Crown size={14} color={colors.warning} />
        <Text className="flex-1 text-xs font-semibold text-textPrimary">
          {vi ? 'Gói VIP: Không giới hạn lượt luyện tập hôm nay.' : 'VIP Plan: Unlimited practice today.'}
        </Text>
      </View>
    )
  }

  const remaining = Math.max(0, counter.remaining ?? 0)
  const limit = counter.limit ?? 5
  const exhausted = remaining === 0
  const low = remaining === 1

  const containerClass = exhausted
    ? 'border-error/35 bg-error/10'
    : low
      ? 'border-warning/35 bg-warningSoft/60'
      : 'border-border bg-surfaceSubtle'

  const badgeClass = exhausted
    ? 'border-error/30 bg-error/15'
    : low
      ? 'border-warning/30 bg-warningSoft'
      : 'border-primary/20 bg-primarySoft'

  const badgeTextClass = exhausted
    ? 'text-error'
    : low
      ? 'text-warning'
      : 'text-primary'

  const iconColor = exhausted ? colors.error : low ? colors.warning : colors.primary

  return (
    <View
      accessibilityRole="text"
      className={`mx-1 my-2 rounded-xl border px-3 py-2.5 gap-1.5 ${containerClass}`}
    >
      <View className="flex-row items-center justify-between gap-2">
        <View className={`flex-row items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${badgeClass}`}>
          {exhausted ? (
            <AlertTriangle size={12} color={iconColor} />
          ) : (
            <Sparkles size={12} color={iconColor} />
          )}
          <Text className={`text-xs font-bold ${badgeTextClass}`} style={{ fontVariant: ['tabular-nums'] }}>
            {exhausted
              ? vi
                ? `Hết lượt hôm nay (0/${limit})`
                : `Out of attempts (0/${limit})`
              : vi
                ? `Còn ${remaining}/${limit} lượt hôm nay`
                : `${remaining}/${limit} left today`}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/upgrade')}
          activeOpacity={0.78}
          className={`flex-row items-center gap-1 rounded-lg px-2 py-1 ${
            exhausted ? 'bg-warning' : 'bg-warningSoft border border-warning/30'
          }`}
        >
          <Crown size={12} color={exhausted ? '#FFFFFF' : colors.warning} />
          <Text className={`text-[11px] font-bold ${exhausted ? 'text-white' : 'text-warning'}`}>
            {vi ? 'Nâng cấp VIP' : 'Upgrade VIP'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text className="text-[11px] text-textSecondary">
        {skill === 'READING'
          ? vi
            ? 'Tính chung mọi dạng bài & giải thích lỗi AI · Làm mới lúc 0h giờ Việt Nam.'
            : 'Includes all exercise types & AI error explanations · Resets at midnight (Vietnam time).'
          : vi
            ? 'Tính chung mọi dạng bài · Làm mới lúc 0h giờ Việt Nam.'
            : 'Shared across exercise types · Resets at midnight (Vietnam time).'}
      </Text>
    </View>
  )
}
