// Thẻ hiển thị từng đề thi đánh giá năng lực TOEIC (2 kỹ năng / 4 kỹ năng) trên ứng dụng di động
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Headphones,
  BookOpen,
  Mic,
  PenTool,
  Clock,
  FileText,
  Users,
  ArrowRight,
  Layers,
  CheckCircle2,
  Lock,
} from 'lucide-react-native'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'
import { useTheme } from '@/contexts/theme.context'

export interface PlacementExamCardProps {
  exam: BackendToeicExam
  ready: boolean
  questionCount: number
  onPress: (exam: BackendToeicExam) => void
}

function isFourSkillsExam(exam: BackendToeicExam): boolean {
  return (
    exam.placement_type === '4SKILLS' ||
    exam.skills_enabled === 'ALL' ||
    exam.skills_enabled === '4SKILLS' ||
    exam.skills_enabled === 'LRSW'
  )
}

export function PlacementExamCard({
  exam,
  ready,
  questionCount,
  onPress,
}: PlacementExamCardProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const isFourSkills = isFourSkillsExam(exam)
  const isBeingEdited = Boolean(exam.is_being_edited)
  const canStart = ready && !isBeingEdited

  const accentColor = isFourSkills ? colors.ai : colors.primary
  const accentSoftBg = isFourSkills ? colors.aiSoft : colors.primarySoft
  const accentBorder = isFourSkills
    ? isDark
      ? 'rgba(168, 85, 247, 0.35)'
      : '#DDD6FE'
    : isDark
      ? 'rgba(99, 102, 241, 0.35)'
      : '#C7D2FE'
  const ctaBg = isFourSkills ? (isDark ? '#6D28D9' : '#4338CA') : colors.primary

  const skills = isFourSkills
    ? [
        { key: 'listening', label: 'Listening', icon: Headphones },
        { key: 'reading', label: 'Reading', icon: BookOpen },
        { key: 'speaking', label: 'Speaking', icon: Mic },
        { key: 'writing', label: 'Writing', icon: PenTool },
      ]
    : [
        { key: 'listening', label: 'Listening', icon: Headphones },
        { key: 'reading', label: 'Reading', icon: BookOpen },
      ]

  return (
    <TouchableOpacity
      onPress={() => onPress(exam)}
      activeOpacity={0.9}
      className="bg-surface rounded-3xl border border-border/80 mb-4 overflow-hidden shadow-sm"
    >
      <View style={{ height: 5, backgroundColor: accentColor }} />

      <View className="p-5">
        <View className="flex-row items-center justify-between mb-3.5">
          <View className="flex-row items-center gap-2.5 flex-1 mr-2">
            <View
              className="w-11 h-11 rounded-2xl items-center justify-center border"
              style={{ backgroundColor: accentSoftBg, borderColor: accentBorder }}
            >
              {isFourSkills ? (
                <Layers size={20} color={accentColor} />
              ) : (
                <Headphones size={20} color={accentColor} />
              )}
            </View>

            <View className="flex-row items-center flex-wrap gap-1.5 flex-1">
              <View
                className="px-2.5 py-1 rounded-lg border"
                style={{ backgroundColor: accentSoftBg, borderColor: accentBorder }}
              >
                <Text
                  className="text-[10px] font-black tracking-wider"
                  style={{ color: accentColor }}
                >
                  {isFourSkills ? t('toeic.badgeFourSkills') : t('toeic.badgeTwoSkills')}
                </Text>
              </View>

              {isFourSkills ? (
                <View className="px-2 py-1 rounded-lg bg-warningSoft border border-warning/30">
                  <Text className="text-[10px] font-black text-warning tracking-wide">
                    {t('toeic.badgeComprehensive')}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View
            className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
              isBeingEdited
                ? 'bg-warningSoft border-warning/35'
                : ready
                  ? 'bg-successSoft border-success/30'
                  : 'bg-surfaceSubtle border-border'
            }`}
          >
            {isBeingEdited ? (
              <Lock size={11} color={colors.warning} />
            ) : ready ? (
              <CheckCircle2 size={11} color={colors.success} />
            ) : null}
            <Text
              className={`text-[10px] font-bold ${
                isBeingEdited
                  ? 'text-warning'
                  : ready
                    ? 'text-success'
                    : 'text-textTertiary'
              }`}
            >
              {isBeingEdited
                ? t('toeic.beingEditedBadge')
                : ready
                  ? t('toeic.readyStatus')
                  : t('toeic.updating')}
            </Text>
          </View>
        </View>

        <Text className="text-[17px] font-black text-textPrimary leading-6 tracking-tight mb-1.5">
          {exam.title}
        </Text>

        {exam.description ? (
          <Text className="text-xs text-textSecondary leading-5 mb-4" numberOfLines={3}>
            {exam.description}
          </Text>
        ) : null}

        <View className="flex-row flex-wrap gap-2 mb-4">
          {skills.map((skill) => {
            const Icon = skill.icon
            return (
              <View
                key={skill.key}
                className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surfaceSubtle border border-border/70"
              >
                <Icon size={12} color={accentColor} />
                <Text className="text-[11px] font-bold text-textPrimary">{skill.label}</Text>
              </View>
            )
          })}
        </View>

        <View className="flex-row items-center justify-between bg-surfaceSubtle rounded-2xl px-3 py-3 border border-border/60 mb-4 gap-2">
          <View className="flex-row items-center gap-1.5 shrink-0">
            <FileText size={14} color={accentColor} />
            <Text className="text-xs font-extrabold text-textPrimary" numberOfLines={1}>
              {questionCount} {t('toeic.questionsFullUnit')}
            </Text>
          </View>

          <View className="w-[1px] h-4 bg-border" />

          <View className="flex-row items-center gap-1.5 shrink-0">
            <Clock size={14} color={accentColor} />
            <Text className="text-xs font-extrabold text-textPrimary" numberOfLines={1}>
              {exam.duration_minutes} {t('toeic.minutesUnit')}
            </Text>
          </View>

          <View className="w-[1px] h-4 bg-border" />

          <View className="flex-row items-center gap-1.5 flex-1 justify-end">
            <Users size={14} color={colors.streak} />
            <Text
              className="text-xs font-extrabold text-textPrimary"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {exam.total_participants.toLocaleString()} {t('toeic.participantsUnit')}
            </Text>
          </View>
        </View>

        {exam.total_attempts > exam.total_participants ? (
          <View className="flex-row items-center justify-end -mt-2 mb-3 px-1">
            <Text className="text-[11px] font-semibold text-textSecondary">
              {exam.total_attempts.toLocaleString()} {t('toeic.attemptsUnit')}
            </Text>
          </View>
        ) : null}

        {isBeingEdited ? (
          <View className="w-full py-3 px-3.5 rounded-2xl bg-warningSoft border border-warning/35 flex-row items-center gap-2">
            <Lock size={15} color={colors.warning} />
            <Text className="flex-1 text-xs font-bold text-warning leading-4">
              {t('toeic.beingEditedNotice')}
            </Text>
          </View>
        ) : (
          <View
            className="w-full py-3.5 rounded-2xl flex-row items-center justify-center gap-2 shadow-xs"
            style={{
              backgroundColor: canStart ? ctaBg : colors.surfaceSubtle,
              borderWidth: canStart ? 0 : 1,
              borderColor: colors.border,
            }}
          >
            <Text
              className="text-sm font-black tracking-wide"
              style={{ color: canStart ? '#ffffff' : colors.textTertiary }}
            >
              {canStart ? t('toeic.startExamCta') : t('toeic.notAvailable')}
            </Text>
            {canStart ? <ArrowRight size={16} color="#ffffff" /> : null}
          </View>
        )}
      </View>
    </TouchableOpacity>
  )
}
