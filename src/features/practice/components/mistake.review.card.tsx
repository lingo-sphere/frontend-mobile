// Display a saved mistake with answer comparison and review actions.
import { Text, TouchableOpacity, View } from 'react-native'
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import {
  MistakeStatus,
  type UserMistakeItem,
} from '@/features/practice/types/mistake'
import { ListeningMistakeReview } from '@/features/practice/components/listening.mistake.review'
import { CourseReviewMedia } from '@/features/practice/components/mistake.review.media'

interface Props {
  item: UserMistakeItem
  busy: boolean
  deleting: boolean
  onDelete: (id: string) => void
  onAnswer: (item: UserMistakeItem, option: string) => void
  onReview: (isCorrect: boolean, answer?: string) => Promise<void>
  onPractice: (item: UserMistakeItem) => void
}

export function MistakeReviewCard({
  item,
  busy,
  deleting,
  onDelete,
  onAnswer,
  onReview,
  onPractice,
}: Props) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const mastered = item.status === MistakeStatus.MASTERED
  const accent = mastered ? colors.success : colors.primary
  const listening = Boolean(item.question_data?.listening_review)
  const snapshot = item.classification_snapshot
  const canPractice = Boolean(
    snapshot?.context_id ||
      (snapshot?.domain?.toUpperCase() === 'GRAMMAR' &&
        snapshot.grammar_knowledge_id),
  )
  const due = new Date(item.next_due_at)
  const dueLabel = Number.isNaN(due.getTime())
    ? '—'
    : due.toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN')
  const answers = [
    {
      label: 'practice.youSelected',
      value: item.user_answer,
      icon: XCircle,
      color: colors.error,
      background: colors.errorSoft,
    },
    {
      label: 'practice.correctIs',
      value: item.correct_answer,
      icon: CheckCircle2,
      color: colors.success,
      background: colors.successSoft,
    },
  ]

  return (
    <View className="bg-surface rounded-3xl border border-border mb-4 overflow-hidden">
      <View style={{ height: 3, backgroundColor: accent }} />
      <View className="p-4 gap-4">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 min-w-0 flex-row items-center gap-2">
            <View
              style={{
                backgroundColor: colors.primarySoft,
                width: 32,
                height: 32,
                borderRadius: 10,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <BookOpen size={16} color={colors.primary} />
            </View>
            <Text className="flex-1 text-xs font-bold text-primary leading-5">
              {item.topic_name_vi || item.topic_tags?.[0] || 'TOEIC'}
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('practiceSub.deleteMistakeTitle')}
            disabled={deleting}
            onPress={() => onDelete(item._id)}
            activeOpacity={0.7}
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: colors.surfaceSubtle,
              opacity: deleting ? 0.5 : 1,
            }}
          >
            <Trash2 size={17} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
        <Text className="text-base font-bold text-textPrimary leading-6">
          {item.question_text}
        </Text>
        <CourseReviewMedia
          imageUrl={item.question_data?.course_review?.image_url}
          audioUrl={item.question_data?.course_review?.audio_url}
        />
        {!listening && (
          <View className="gap-2">
            {answers.map(({ label, value, icon: Icon, color, background }) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  gap: 10,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: background,
                }}
              >
                <View style={{ paddingTop: 2 }}>
                  <Icon size={17} color={color} />
                </View>
                <View className="flex-1 min-w-0 gap-1">
                  <Text style={{ color, fontSize: 10, fontWeight: '700' }}>
                    {t(label)}
                  </Text>
                  <Text className="text-sm font-semibold text-textPrimary leading-5">
                    {value}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
        {listening && (
          <ListeningMistakeReview item={item} busy={busy} onReview={onReview} />
        )}
        {item.explanation ? (
          <View className="bg-primarySoft rounded-2xl p-3 gap-2">
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={14} color={colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {t('mistakeVaultUI.explanation')}
              </Text>
            </View>
            <Text className="text-xs text-textSecondary leading-5">
              {item.explanation}
            </Text>
          </View>
        ) : null}
        {!listening && item.options.length > 0 && (
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <RotateCcw size={14} color={colors.primary} />
              <Text className="text-xs font-bold text-textSecondary">
                {t('practice.quickReview')}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {item.options.map((option, index) => (
                <TouchableOpacity
                  key={`${index}-${option}`}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => onAnswer(item, option)}
                  activeOpacity={0.75}
                  className="flex-row items-center gap-2 flex-1 min-w-[45%] bg-surfaceSubtle border border-border rounded-2xl p-3"
                  style={{ minHeight: 50, opacity: busy ? 0.5 : 1 }}
                >
                  <View className="w-6 h-6 rounded-lg bg-surface items-center justify-center">
                    <Text className="text-[10px] font-extrabold text-primary">
                      {String.fromCharCode(65 + index)}
                    </Text>
                  </View>
                  <Text className="flex-1 text-xs font-semibold text-textPrimary leading-5">
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
        <View className="border-t border-border pt-3 gap-3">
          <View className="gap-2">
            <View className="flex-row items-center gap-2">
              <CalendarClock size={14} color={colors.textTertiary} />
              <Text className="flex-1 text-[11px] text-textSecondary leading-4">
                {t('mistakeVaultUI.nextReview', { date: dueLabel })}
              </Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Flame size={14} color={colors.warning} />
              <Text className="flex-1 text-[11px] text-textSecondary leading-4">
                {t('mistakeVaultUI.streak', {
                  count: item.consecutive_correct,
                })}
              </Text>
            </View>
          </View>
          {canPractice && (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => onPractice(item)}
              activeOpacity={0.8}
              className="flex-row items-center justify-center gap-2 bg-primarySoft rounded-xl px-3 py-3"
            >
              <Text className="text-xs font-bold text-primary">
                {t('mistakeVaultUI.practice')}
              </Text>
              <ArrowUpRight size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  )
}
