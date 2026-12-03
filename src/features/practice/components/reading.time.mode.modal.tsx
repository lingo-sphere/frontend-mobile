// Modal chọn chế độ thời gian luyện đọc trên Mobile
import { useState } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
} from 'react-native'
import {
  Zap,
  Target,
  Search,
  Clock,
  ArrowRight,
  X,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { theme } from '@/styles/theme'
import type { TimerPresetMode } from '@/features/practice/types/reading.practice'
import {
  calculateTotalReadingTime,
  formatReadingTime,
} from '@/features/practice/types/reading.practice'

interface ReadingTimeModeModalProps {
  visible: boolean
  questionCount: number
  onSelect: (mode: TimerPresetMode, totalSeconds: number) => void
  onCancel: () => void
}

const PRESET_CONFIG: Record<
  TimerPresetMode,
  {
    icon: typeof Zap
    labelVi: string
    labelEn: string
    timePerQ: string
    descriptionVi: string
    descriptionEn: string
    activeBorder: string
    activeBg: string
    iconBg: string
    iconColor: string
    tagBg: string
    tagText: string
  }
> = {
  QUICK: {
    icon: Zap,
    labelVi: 'Luyện Tốc Độ',
    labelEn: 'Quick Mode',
    timePerQ: '30s / câu',
    descriptionVi: 'Tập trung rèn kỹ năng đọc lướt (Skimming) và quét thông tin (Scanning) cực nhanh.',
    descriptionEn: 'Focus on high-speed skimming and scanning techniques.',
    activeBorder: 'border-amber-500',
    activeBg: 'bg-amber-500/10',
    iconBg: 'bg-amber-500/20',
    iconColor: '#d97706',
    tagBg: 'bg-amber-100',
    tagText: 'text-amber-900',
  },
  STANDARD: {
    icon: Target,
    labelVi: 'Chuẩn Thi TOEIC',
    labelEn: 'Standard Exam',
    timePerQ: '60s / câu',
    descriptionVi: 'Khớp chính xác với áp lực thời gian của bài thi TOEIC Reading thực tế.',
    descriptionEn: 'Matches the realistic pacing pressure of the actual TOEIC Reading exam.',
    activeBorder: 'border-blue-600',
    activeBg: 'bg-blue-600/10',
    iconBg: 'bg-blue-600/20',
    iconColor: '#2563eb',
    tagBg: 'bg-blue-100',
    tagText: 'text-blue-900',
  },
  INTENSIVE: {
    icon: Search,
    labelVi: 'Luyện Chuyên Sâu',
    labelEn: 'Intensive Analysis',
    timePerQ: '120s / câu',
    descriptionVi: 'Đọc kỹ từng đoạn văn, phân tích cấu trúc ngữ pháp và trau dồi từ vựng chuyên ngành.',
    descriptionEn: 'Deeply analyze passages, grammar structures, and academic vocabulary.',
    activeBorder: 'border-emerald-600',
    activeBg: 'bg-emerald-600/10',
    iconBg: 'bg-emerald-600/20',
    iconColor: '#059669',
    tagBg: 'bg-emerald-100',
    tagText: 'text-emerald-900',
  },
}

export function ReadingTimeModeModal({
  visible,
  questionCount,
  onSelect,
  onCancel,
}: ReadingTimeModeModalProps) {
  const { t, i18n } = useTranslation()
  const isEn = i18n.language && i18n.language.startsWith('en')
  const [selectedMode, setSelectedMode] = useState<TimerPresetMode>('STANDARD')

  const totalSeconds = calculateTotalReadingTime(questionCount, selectedMode)

  const handleConfirm = () => {
    onSelect(selectedMode, totalSeconds)
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View className="flex-1 bg-black/60 items-center justify-center p-5">
        <View className="w-full max-w-sm bg-surface rounded-3xl p-5 border border-border shadow-2xl">
          <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-border/70">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center">
                <Clock size={16} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-black text-textPrimary">
                {t('practice.selectTimeMode')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onCancel}
              className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={14} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text className="text-xs text-textSecondary mb-3">
            {t('practice.readingQuestionCountDesc', { count: questionCount })}
          </Text>

          <View className="gap-2.5 mb-4">
            {(['QUICK', 'STANDARD', 'INTENSIVE'] as const).map((mode) => {
              const cfg = PRESET_CONFIG[mode]
              const isSelected = selectedMode === mode
              const ModeIcon = cfg.icon

              return (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setSelectedMode(mode)}
                  activeOpacity={0.8}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    isSelected
                      ? `${cfg.activeBorder} ${cfg.activeBg} shadow-xs`
                      : 'border-border/80 bg-surfaceSubtle'
                  }`}
                >
                  <View className="flex-row items-center justify-between mb-1.5">
                    <View className="flex-row items-center gap-2">
                      <View className={`w-7 h-7 rounded-lg items-center justify-center ${cfg.iconBg}`}>
                        <ModeIcon size={14} color={cfg.iconColor} />
                      </View>
                      <View>
                        <Text className="text-xs font-black text-textPrimary">
                          {isEn ? cfg.labelEn : cfg.labelVi}
                        </Text>
                        <Text className="text-[10px] text-textTertiary font-medium">
                          {isEn ? cfg.labelVi : cfg.labelEn}
                        </Text>
                      </View>
                    </View>

                    <View className={`px-2 py-0.5 rounded-md ${cfg.tagBg}`}>
                      <Text className={`text-[10px] font-black ${cfg.tagText}`}>
                        {cfg.timePerQ}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-[11px] text-textSecondary leading-4">
                    {isEn ? cfg.descriptionEn : cfg.descriptionVi}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </View>

          <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60 mb-4 flex-row items-center justify-between">
            <Text className="text-xs font-bold text-textSecondary">
              {t('practice.totalPracticeTime')}
            </Text>
            <View className="flex-row items-center gap-1">
              <Clock size={14} color={theme.colors.primary} />
              <Text className="text-sm font-black text-primary">
                {formatReadingTime(totalSeconds)}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            onPress={handleConfirm}
            activeOpacity={0.85}
            className="py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
          >
            <Text className="text-xs font-black text-primaryForeground">
              {t('practice.startPractice')}
            </Text>
            <ArrowRight size={15} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  )
}
