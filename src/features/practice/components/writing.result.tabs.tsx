// Thanh tab kết quả Writing cho phép nhãn xuống dòng trên màn hình nhỏ.
import { Text, TouchableOpacity, View } from 'react-native'
import { AlertTriangle, Award, FileText } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'

export type WritingResultTab = 'corrections' | 'comparison' | 'criteria'

interface Props {
  activeTab: WritingResultTab
  errorCount: number
  onChange: (tab: WritingResultTab) => void
}

export function WritingResultTabs({ activeTab, errorCount, onChange }: Props) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const tabs = [
    {
      id: 'corrections',
      label: `${vi ? 'Sửa lỗi' : 'Corrections'} (${errorCount})`,
      icon: AlertTriangle,
    },
    { id: 'comparison', label: vi ? 'So sánh' : 'Revisions', icon: FileText },
    { id: 'criteria', label: vi ? '6 tiêu chí' : '6 criteria', icon: Award },
  ] as const

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row gap-1 rounded-2xl border border-border bg-surface p-1"
    >
      {tabs.map(({ id, label, icon: Icon }) => {
        const selected = activeTab === id
        return (
          <TouchableOpacity
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
            onPress={() => onChange(id)}
            className={`flex-1 min-w-0 min-h-12 items-center justify-center gap-1 rounded-xl px-1 py-2 ${
              selected ? 'bg-primary' : 'bg-transparent'
            }`}
          >
            <Icon
              size={15}
              color={selected ? '#ffffff' : colors.textSecondary}
            />
            <Text
              className={`text-center text-xs font-bold ${
                selected ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {label}
            </Text>
          </TouchableOpacity>
        )
      })}
    </View>
  )
}
