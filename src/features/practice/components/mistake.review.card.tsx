// Display a saved mistake with answer comparison and review actions.
import { useEffect, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import {
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Flame,
  Lock,
  RotateCcw,
  Sparkles,
  Target,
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
import {
  MistakeFeedbackPanel,
  MistakeFreeAnswer,
  type MistakeReviewFeedback,
} from '@/features/practice/components/mistake.review.input'
import { resolveMistakeQuestionType } from '@/features/practice/lib/mistake.review'

interface Props {
  item: UserMistakeItem
  lockedGrammarInfo?: { cefrLevel?: string; topicName?: string } | null
  busy: boolean
  deleting: boolean
  onDelete: (id: string) => void
  onAnswer: (item: UserMistakeItem, option: string) => void
  feedback?: MistakeReviewFeedback
  onReview: (isCorrect: boolean, answer?: string) => Promise<void>
  onPractice: (item: UserMistakeItem) => void
  onDrillTopic?: (topic: string) => void
  hideAnswerToggle?: boolean
}

export function MistakeReviewCard({
  item,
  lockedGrammarInfo,
  busy,
  deleting,
  onDelete,
  onAnswer,
  feedback,
  onReview,
  onPractice,
  onDrillTopic,
  hideAnswerToggle = false,
}: Props) {
  const { t, i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    setShowDetails(false)
  }, [item._id])

  const mastered = item.status === MistakeStatus.MASTERED
  const accent = mastered ? colors.success : colors.primary
  const listening = Boolean(item.question_data?.listening_review)
  const questionType = resolveMistakeQuestionType(item)
  const hasFeedback = Boolean(feedback && !feedback.error)
  const isRevealed = hasFeedback || showDetails
  const snapshot = item.classification_snapshot
  const canPractice = Boolean(
    snapshot?.context_id ||
      snapshot?.grammar_knowledge_id ||
      (snapshot?.domain?.toUpperCase() === 'GRAMMAR' &&
        Boolean(item.topic_name_vi || item.topic_tags?.[0])),
  )
  const fallbackTopicTag = (item.topic_tags?.[0] || item.topic_name_vi || '').trim()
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
          {item.status === 'MASTERED' && (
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
          )}
        </View>
        <Text className="text-base font-bold text-textPrimary leading-6">
          {item.question_text}
        </Text>
        <CourseReviewMedia
          imageUrl={item.question_data?.course_review?.image_url}
          audioUrl={item.question_data?.course_review?.audio_url}
        />
        {listening ? (
          <ListeningMistakeReview item={item} busy={busy} onReview={onReview} />
        ) : null}
        {!listening && feedback ? <MistakeFeedbackPanel item={item} feedback={feedback} /> : null}
        {!listening && !hasFeedback && questionType !== 'MULTIPLE_CHOICE' ? (
          <MistakeFreeAnswer item={item} busy={busy} onAnswer={onAnswer} />
        ) : null}
        {!listening && !hasFeedback && questionType === 'MULTIPLE_CHOICE' && item.options.length > 0 ? (
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <RotateCcw size={14} color={colors.primary} />
              <Text className="text-xs font-bold text-textSecondary">
                {t('practice.quickReview')}
              </Text>
            </View>
            <View className="gap-2">
              {item.options.map((option, index) => (
                <TouchableOpacity
                  key={`${index}-${option}`}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => onAnswer(item, option)}
                  activeOpacity={0.75}
                  className="flex-row items-center gap-3 w-full bg-surfaceSubtle border border-border rounded-2xl px-3.5 py-3"
                  style={{ minHeight: 48, opacity: busy ? 0.5 : 1 }}
                >
                  <View className="w-7 h-7 rounded-xl bg-surface border border-border/80 items-center justify-center">
                    <Text className="text-xs font-extrabold text-primary">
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
        ) : null}
        {!hideAnswerToggle && !hasFeedback && (!listening || Boolean(item.explanation)) ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setShowDetails((prev) => !prev)}
            activeOpacity={0.75}
            className="flex-row items-center justify-between bg-surfaceSubtle border border-border rounded-xl px-3 py-2.5"
          >
            <View className="flex-row items-center gap-2">
              {showDetails ? (
                <EyeOff size={14} color={colors.textSecondary} />
              ) : (
                <Eye size={14} color={colors.primary} />
              )}
              <Text className="text-xs font-bold text-textSecondary">
                {showDetails
                  ? vi
                    ? 'Ẩn đáp án & giải thích'
                    : 'Hide answer & explanation'
                  : vi
                    ? 'Xem đáp án & giải thích'
                    : 'Show answer & explanation'}
              </Text>
            </View>
            {showDetails ? (
              <ChevronUp size={15} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={15} color={colors.textSecondary} />
            )}
          </TouchableOpacity>
        ) : null}
        {!listening && isRevealed ? (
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
        ) : null}
        {isRevealed && Boolean(item.explanation) ? (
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
          {lockedGrammarInfo ? (
            <View className="flex-row items-start gap-2 rounded-xl border border-warning/35 bg-warningSoft px-3 py-2.5">
              <Lock size={14} color={colors.warning} style={{ marginTop: 1 }} />
              <Text className="flex-1 text-[11px] font-semibold text-warning leading-4">
                {lockedGrammarInfo.cefrLevel
                  ? vi
                    ? `Ngữ pháp ${lockedGrammarInfo.cefrLevel} chưa mở khóa — Cần học để mở khóa luyện tập.`
                    : `Grammar level ${lockedGrammarInfo.cefrLevel} is locked — Study to unlock practice.`
                  : vi
                    ? 'Chủ điểm ngữ pháp chưa mở khóa — Cần học để mở khóa luyện tập.'
                    : 'This grammar topic is locked — Study to unlock practice.'}
              </Text>
            </View>
          ) : null}
          {canPractice ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => onPractice(item)}
              activeOpacity={0.8}
              className={`flex-row items-center justify-center gap-2 rounded-xl px-3 py-3 ${
                lockedGrammarInfo
                  ? 'bg-warningSoft border border-warning/35'
                  : 'bg-primarySoft'
              }`}
            >
              {lockedGrammarInfo ? (
                <Lock size={14} color={colors.warning} />
              ) : null}
              <Text
                className={`text-xs font-bold ${
                  lockedGrammarInfo ? 'text-warning' : 'text-primary'
                }`}
              >
                {t('mistakeVaultUI.practice')}
              </Text>
              {!lockedGrammarInfo ? (
                <ArrowUpRight size={16} color={colors.primary} />
              ) : null}
            </TouchableOpacity>
          ) : onDrillTopic && Boolean(fallbackTopicTag) ? (
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => onDrillTopic(fallbackTopicTag)}
              activeOpacity={0.8}
              className="flex-row items-center justify-center gap-2 bg-primarySoft rounded-xl px-3 py-3"
            >
              <Target size={15} color={colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {vi ? 'Luyện 10 câu' : 'Drill 10 questions'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  )
}
