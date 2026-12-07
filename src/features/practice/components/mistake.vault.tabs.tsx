// Switch between the three mistake notebook sections.
import { Text, TouchableOpacity, View } from 'react-native'
import { CheckSquare, Mic, PenTool } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

export type MistakeVaultSection = 'OBJECTIVE' | 'SPEAKING' | 'WRITING'

interface Props {
  active: MistakeVaultSection
  objectiveDue: number
  speakingDue: number
  writingDue?: number
  onChange: (section: MistakeVaultSection) => void
}

export function MistakeVaultTabs({
  active,
  objectiveDue,
  speakingDue,
  writingDue = 0,
  onChange,
}: Props) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const tabs: {
    key: MistakeVaultSection
    label: string
    icon: typeof Mic
    due: number
  }[] = [
    {
      key: 'OBJECTIVE',
      label: 'practice.sectionQuestions',
      icon: CheckSquare,
      due: objectiveDue,
    },
    {
      key: 'SPEAKING',
      label: 'practice.sectionSpeaking',
      icon: Mic,
      due: speakingDue,
    },
    {
      key: 'WRITING',
      label: 'practice.sectionWriting',
      icon: PenTool,
      due: writingDue,
    },
  ]

  return (
    <View className="flex-row gap-2 px-4 pt-2 pb-3 bg-surface border-b border-border">
      {tabs.map(({ key, label, icon: Icon, due }) => {
        const selected = active === key
        return (
          <TouchableOpacity
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(key)}
            activeOpacity={0.8}
            style={{
              flex: 1,
              minWidth: 0,
              borderRadius: 16,
              paddingHorizontal: 6,
              paddingVertical: 12,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.border,
              backgroundColor: selected ? colors.primary : colors.surface,
            }}
          >
            <View className="flex-row items-center justify-center gap-1.5 mb-2">
              <Icon size={18} color={selected ? '#ffffff' : colors.textSecondary} />
              {due > 0 ? (
                <View
                  style={{
                    backgroundColor: selected ? '#ffffff' : colors.primarySoft,
                    borderRadius: 8,
                    paddingHorizontal: 5,
                    paddingVertical: 1,
                  }}
                >
                  <Text style={{ color: colors.primary, fontSize: 10, fontWeight: '800' }}>
                    {due}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={{
                textAlign: 'center',
                color: selected ? '#ffffff' : colors.textSecondary,
                fontSize: 11,
                fontWeight: '800',
              }}
            >
              {t(label)}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}
