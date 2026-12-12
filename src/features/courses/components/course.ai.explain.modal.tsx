// Modal Gia sư AI giải thích câu sai: thẻ lời khuyên tổng, so sánh đáp án và phân tích từng câu
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Bot,
  Lightbulb,
  XCircle,
  CheckCircle2,
  AlertTriangle,
  BookMarked,
  Headphones,
  BookOpen,
  Zap,
} from 'lucide-react-native'
import { AppModal } from '@/components/ui/modal/app.modal'
import { useTheme } from '@/contexts/theme.context'
import { parseExamQuestionText } from '@/features/courses/lib/exam.question.text'

export interface AiMistakeExplanation {
  question_number: number
  question_text: string
  user_selected: string
  correct_answer: string
  why_wrong: string
  why_correct: string
  recommended_topic: string
  study_focus?: string
  trap_identified?: string
  from_cache?: boolean
}

export interface AiMistakeExplanationResult {
  summary?: string
  overall_advice?: string
  explanations: AiMistakeExplanation[]
  cached_count?: number
}

interface CourseAiExplainModalProps {
  visible: boolean
  onClose: () => void
  data: AiMistakeExplanationResult
}

export function CourseAiExplainModal({ visible, onClose, data }: CourseAiExplainModalProps) {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const items = data.explanations || []

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={t('courseExam.aiTutorModalTitle')}
      subtitle={t('courseExam.aiTutorModalSubtitle')}
      icon={<Bot size={18} color={colors.ai} />}
      maxHeightRatio={0.9}
    >
      <View className="gap-3.5 pb-2">
        {data.overall_advice ? (
          <View className="rounded-2xl p-4 bg-aiSoft border border-ai/25">
            <View className="flex-row items-center gap-2 mb-1.5">
              <View className="w-7 h-7 rounded-xl bg-ai items-center justify-center">
                <Lightbulb size={14} color="#ffffff" strokeWidth={2.5} />
              </View>
              <Text className="text-[13px] font-black text-ai">
                {t('courseExam.adviceHeader').replace(/:\s*$/, '')}
              </Text>
            </View>
            <Text className="text-[12.5px] text-textPrimary leading-5">{data.overall_advice}</Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between px-0.5">
          <Text className="text-[10.5px] font-black text-textTertiary uppercase tracking-[1.2px]">
            {isVi ? `Phân tích ${items.length} câu sai` : `${items.length} mistakes analysed`}
          </Text>
          {data.cached_count ? (
            <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15">
              <Zap size={10} color="#F59E0B" fill="#F59E0B" />
              <Text className="text-[10px] font-extrabold text-amber-600">
                {isVi ? `${data.cached_count} câu có sẵn` : `${data.cached_count} instant`}
              </Text>
            </View>
          ) : null}
        </View>

        {items.map((item, idx) => {
          const { body, skill } = parseExamQuestionText(item.question_text)
          const SkillIcon = skill === 'LISTENING' ? Headphones : BookOpen
          return (
            <View key={`${item.question_number}-${idx}`} className="rounded-2xl border border-border bg-surface overflow-hidden">
              <View className="flex-row items-start gap-3 p-3.5 pb-3">
                <View className="w-8 h-8 rounded-xl bg-errorSoft items-center justify-center">
                  <Text className="text-[13px] font-black text-error">{item.question_number}</Text>
                </View>
                <View className="flex-1">
                  {skill ? (
                    <View className="flex-row items-center gap-1 mb-1">
                      <SkillIcon size={11} color={colors.textTertiary} strokeWidth={2.4} />
                      <Text className="text-[10px] font-extrabold text-textTertiary uppercase tracking-wide">
                        {skill === 'LISTENING' ? 'Listening' : 'Reading'}
                      </Text>
                    </View>
                  ) : null}
                  <Text className="text-[13px] font-bold text-textPrimary leading-5">{body}</Text>
                </View>
              </View>

              <View className="flex-row gap-2 px-3.5 pb-3">
                <AnswerPill tone="wrong" label={t('courseExam.yourChoice').replace(/:\s*$/, '')} value={item.user_selected} />
                <AnswerPill tone="right" label={t('courseExam.correctChoice').replace(/:\s*$/, '')} value={item.correct_answer} />
              </View>

              <View className="gap-2 px-3.5 pb-3.5">
                <InsightBlock
                  icon={<XCircle size={14} color={colors.error} strokeWidth={2.4} />}
                  title={t('courseExam.whyWrong').replace(/:\s*$/, '')}
                  text={item.why_wrong}
                  className="bg-errorSoft/60"
                  titleClassName="text-error"
                />
                <InsightBlock
                  icon={<CheckCircle2 size={14} color={colors.success} strokeWidth={2.4} />}
                  title={t('courseExam.correctExplanation').replace(/:\s*$/, '')}
                  text={item.why_correct}
                  className="bg-successSoft/60"
                  titleClassName="text-success"
                />
                {item.trap_identified ? (
                  <InsightBlock
                    icon={<AlertTriangle size={14} color={colors.warning} strokeWidth={2.4} />}
                    title={isVi ? 'Bẫy cần tránh' : 'Trap to avoid'}
                    text={item.trap_identified}
                    className="bg-warningSoft/60"
                    titleClassName="text-warning"
                  />
                ) : null}
              </View>

              {item.recommended_topic ? (
                <View className="flex-row items-start gap-2 px-3.5 py-2.5 border-t border-border/60 bg-surfaceSubtle/60">
                  <BookMarked size={13} color={colors.primary} strokeWidth={2.4} style={{ marginTop: 1 }} />
                  <View className="flex-1">
                    <Text className="text-[11px] font-extrabold text-primary">{item.recommended_topic}</Text>
                    {item.study_focus ? (
                      <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">{item.study_focus}</Text>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    </AppModal>
  )
}

function AnswerPill({ tone, label, value }: { tone: 'wrong' | 'right'; label: string; value: string }) {
  const wrong = tone === 'wrong'
  return (
    <View
      className={`flex-1 rounded-xl px-3 py-2 border ${
        wrong ? 'bg-errorSoft/50 border-error/25' : 'bg-successSoft/50 border-success/25'
      }`}
    >
      <Text className={`text-[10px] font-extrabold uppercase tracking-wide ${wrong ? 'text-error' : 'text-success'}`}>
        {wrong ? '✗ ' : '✓ '}
        {label}
      </Text>
      <Text className="text-[12px] font-bold text-textPrimary mt-0.5" numberOfLines={3}>
        {value || '—'}
      </Text>
    </View>
  )
}

function InsightBlock({
  icon,
  title,
  text,
  className,
  titleClassName,
}: {
  icon: React.ReactNode
  title: string
  text: string
  className: string
  titleClassName: string
}) {
  if (!text) return null
  return (
    <View className={`rounded-xl p-3 ${className}`}>
      <View className="flex-row items-center gap-1.5 mb-1">
        {icon}
        <Text className={`text-[11.5px] font-black ${titleClassName}`}>{title}</Text>
      </View>
      <Text className="text-[12px] text-textPrimary leading-[18px]">{text}</Text>
    </View>
  )
}
