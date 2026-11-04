// Component Modal hiển thị phân tích chi tiết mức độ làm chủ âm vị (Phoneme Mastery)
import { View, Text, TouchableOpacity, ScrollView, Modal } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  X,
  Volume2,
  Target,
  AlertTriangle,
  Ear,
  Eye,
  Mic,
  MessageSquare,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { PhonemeSkillItem } from '@/features/practice/services/pronunciation.service'
import type { BackendIpaSymbol } from '@/features/vocabulary/services/vocabulary.service'

interface PhonemeDetailModalProps {
  visible: boolean
  onClose: () => void
  symbolItem: BackendIpaSymbol | null
  skillData?: PhonemeSkillItem | null
  onPlaySound?: () => void
  onStartTargetedPractice: (phoneme: string) => void
}

export function PhonemeDetailModal({
  visible,
  onClose,
  symbolItem,
  skillData,
  onPlaySound,
  onStartTargetedPractice,
}: PhonemeDetailModalProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  if (!symbolItem) return null

  const symbol = symbolItem.symbol
  const masteryScore = skillData?.mastery_score || 0
  const status = skillData?.status || 'NOT_STARTED'
  const perception = skillData?.perception_score || 0
  const recognition = skillData?.recognition_score || 0
  const production = skillData?.production_score || 0
  const speaking = skillData?.speaking_score || 0
  const topSub = skillData?.top_substitution
  const recentEvents = skillData?.recent_events || []

  const getStatusBadge = () => {
    switch (status) {
      case 'MASTERED':
        return (
          <View className="rounded-lg bg-emerald-500/15 px-2.5 py-1 border border-emerald-500/30">
            <Text className="text-xs font-bold text-emerald-600">
              {isVietnamese ? 'Mastered (Thành thạo)' : 'Mastered'}
            </Text>
          </View>
        )
      case 'STRONG':
        return (
          <View className="rounded-lg bg-blue-500/15 px-2.5 py-1 border border-blue-500/30">
            <Text className="text-xs font-bold text-blue-600">
              {isVietnamese ? 'Strong (Vững vàng)' : 'Strong'}
            </Text>
          </View>
        )
      case 'DEVELOPING':
        return (
          <View className="rounded-lg bg-amber-500/15 px-2.5 py-1 border border-amber-500/30">
            <Text className="text-xs font-bold text-amber-600">
              {isVietnamese ? 'Developing (Đang luyện)' : 'Developing'}
            </Text>
          </View>
        )
      case 'WEAK':
        return (
          <View className="rounded-lg bg-orange-500/15 px-2.5 py-1 border border-orange-500/30">
            <Text className="text-xs font-bold text-orange-600">
              {isVietnamese ? 'Weak (Cần củng cố)' : 'Weak'}
            </Text>
          </View>
        )
      case 'CRITICAL':
        return (
          <View className="rounded-lg bg-rose-500/15 px-2.5 py-1 border border-rose-500/30">
            <Text className="text-xs font-bold text-rose-600">
              {isVietnamese ? 'Critical (Dễ nhầm lẫn)' : 'Critical'}
            </Text>
          </View>
        )
      case 'NOT_STARTED':
      default:
        return (
          <View className="rounded-lg bg-surfaceSubtle px-2.5 py-1 border border-border/70">
            <Text className="text-xs font-bold text-textTertiary">
              {isVietnamese ? 'Chưa luyện' : 'Not started'}
            </Text>
          </View>
        )
    }
  }

  const getAccuracyColor = (score: number) => {
    if (score >= 80) return theme.colors.success
    if (score >= 60) return theme.colors.primary
    if (score >= 40) return theme.colors.warning
    return theme.colors.error
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-black/60 justify-end">
        <TouchableOpacity
          className="flex-1"
          activeOpacity={1}
          onPress={onClose}
        />
        <View className="bg-surface rounded-t-3xl max-h-[85%] border-t border-border/80 shadow-2xl p-5 pb-8">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-3 border-b border-border/60">
            <View className="flex-row items-center gap-3">
              <Text className="font-mono text-3xl font-black text-primary">
                /{symbol}/
              </Text>
              {getStatusBadge()}
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
              activeOpacity={0.7}
            >
              <X size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} className="mt-3">
            {/* Box tổng quan Mastery */}
            <View className="bg-surfaceSubtle rounded-2xl p-4 border border-border/70 mb-4 flex-row items-center justify-between">
              <View>
                <Text className="text-xs font-medium text-textTertiary">
                  {isVietnamese ? 'Mức độ làm chủ (Mastery)' : 'Phoneme Mastery'}
                </Text>
                <Text
                  className="text-3xl font-black mt-0.5"
                  style={{ color: getAccuracyColor(masteryScore) }}
                >
                  {masteryScore}%
                </Text>
                <Text className="text-[11px] text-textSecondary mt-0.5">
                  {isVietnamese ? 'Từ ví dụ:' : 'Example:'} <Text className="font-bold text-textPrimary">{symbolItem.example_word}</Text> <Text className="font-mono text-textTertiary">{symbolItem.example_word_ipa}</Text>
                </Text>
              </View>

              {onPlaySound && (
                <TouchableOpacity
                  onPress={onPlaySound}
                  className="w-12 h-12 rounded-2xl bg-primary items-center justify-center shadow-sm"
                  activeOpacity={0.8}
                >
                  <Volume2 size={22} color="#ffffff" />
                </TouchableOpacity>
              )}
            </View>

            {/* Cảnh báo lỗi nhầm lẫn */}
            {topSub && (
              <View className="bg-errorSoft/70 border border-error/30 rounded-2xl p-3 mb-4 flex-row items-center gap-2">
                <AlertTriangle size={16} color={theme.colors.error} />
                <View className="flex-1">
                  <Text className="text-xs font-bold text-error">
                    {isVietnamese ? 'Lỗi thay thế âm thường gặp' : 'Top Substitution Error'}
                  </Text>
                  <Text className="text-[11px] text-textSecondary mt-0.5">
                    {isVietnamese
                      ? `Bạn hay nói nhầm sang âm /${topSub}/ khi làm bài Speaking hoặc Luyện âm.`
                      : `Frequently substituted with /${topSub}/ in exercises.`}
                  </Text>
                </View>
              </View>
            )}

            {/* Phân tích 4 kỹ năng thành phần */}
            <View className="bg-surfaceSubtle rounded-2xl p-4 border border-border/70 mb-4">
              <View className="flex-row items-center gap-2 mb-3">
                <Target size={15} color={theme.colors.primary} />
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wide">
                  {isVietnamese ? 'Đánh giá 4 kỹ năng ngữ âm' : '4-Dimension Phoneme Skills'}
                </Text>
              </View>

              <View className="gap-3">
                {/* 1. Nhận biết thính giác (Perception) */}
                <View>
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="flex-row items-center gap-1.5">
                      <Ear size={13} color="#059669" />
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVietnamese ? 'Nhận biết thính giác (Perception)' : 'Auditory Perception'}
                      </Text>
                    </View>
                    <Text className="text-xs font-black text-textPrimary">{perception}%</Text>
                  </View>
                  <View className="h-1.5 bg-background rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${perception}%` }}
                    />
                  </View>
                </View>

                {/* 2. Nhận diện ký hiệu (Recognition) */}
                <View>
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="flex-row items-center gap-1.5">
                      <Eye size={13} color="#0284c7" />
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVietnamese ? 'Nhận diện ký hiệu (Recognition)' : 'Symbol Recognition'}
                      </Text>
                    </View>
                    <Text className="text-xs font-black text-textPrimary">{recognition}%</Text>
                  </View>
                  <View className="h-1.5 bg-background rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full bg-sky-500"
                      style={{ width: `${recognition}%` }}
                    />
                  </View>
                </View>

                {/* 3. Phát âm riêng lẻ (Production) */}
                <View>
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="flex-row items-center gap-1.5">
                      <Mic size={13} color="#ea580c" />
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVietnamese ? 'Phát âm đơn từ (Production)' : 'Single Word Production'}
                      </Text>
                    </View>
                    <Text className="text-xs font-black text-textPrimary">{production}%</Text>
                  </View>
                  <View className="h-1.5 bg-background rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full bg-orange-500"
                      style={{ width: `${production}%` }}
                    />
                  </View>
                </View>

                {/* 4. Phát âm câu nói (Speaking) */}
                <View>
                  <View className="flex-row items-center justify-between mb-1">
                    <View className="flex-row items-center gap-1.5">
                      <MessageSquare size={13} color="#9333ea" />
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVietnamese ? 'Phát âm trong câu (Speaking)' : 'Connected Speaking'}
                      </Text>
                    </View>
                    <Text className="text-xs font-black text-textPrimary">{speaking}%</Text>
                  </View>
                  <View className="h-1.5 bg-background rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full bg-purple-500"
                      style={{ width: `${speaking}%` }}
                    />
                  </View>
                </View>
              </View>
            </View>

            {/* Lịch sử hoạt động gần đây */}
            {recentEvents.length > 0 && (
              <View className="bg-surfaceSubtle rounded-2xl p-4 border border-border/70 mb-4">
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wide mb-2.5">
                  {isVietnamese ? 'Lịch sử tương tác gần nhất' : 'Recent Interactions'}
                </Text>
                <View className="gap-2">
                  {recentEvents.slice(0, 4).map((evt, idx) => (
                    <View
                      key={idx}
                      className="flex-row items-center justify-between py-1.5 border-b border-border/40 last:border-0"
                    >
                      <View className="flex-row items-center gap-2">
                        <View
                          className={`w-2 h-2 rounded-full ${
                            evt.result === 'CORRECT' ? 'bg-success' : 'bg-error'
                          }`}
                        />
                        <Text className="text-xs text-textSecondary">
                          {evt.source === 'SPEAKING' ? 'Bài Speaking AI' : 'Luyện tập IPA'}
                          {evt.context_word ? ` ("${evt.context_word}")` : ''}
                        </Text>
                      </View>
                      <Text
                        className={`text-xs font-bold ${
                          evt.delta >= 0 ? 'text-success' : 'text-error'
                        }`}
                      >
                        {evt.delta >= 0 ? `+${evt.delta}` : evt.delta}%
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Action Button */}
            <TouchableOpacity
              onPress={() => {
                onClose()
                onStartTargetedPractice(symbol)
              }}
              className="w-full bg-primary py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm mb-2"
              activeOpacity={0.85}
            >
              <Target size={16} color="#ffffff" />
              <Text className="text-white text-sm font-black">
                {isVietnamese ? `Luyện tập chuyên sâu âm /${symbol}/` : `Practice /${symbol}/ Sound`}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

