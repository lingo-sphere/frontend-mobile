import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from './PracticeReviewPanel'
import { View, Text, Modal, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { writingScoreLabel } from '../lib/writing-mobile'
import { useWritingComparisonQuery } from '../hooks/use.writing.query'
import type {
  WritingSubmission,
  WritingExercise,
} from '../types/writing-practice'
import { WritingAction, WritingSection } from './WritingUi'
import { WritingComparisonCard } from './writing-comparison-card'
const criteria = [
  [
    'task_achievement',
    'task_achievement_score',
    'Đáp ứng yêu cầu',
    'Task achievement',
  ],
  ['grammatical_accuracy', 'grammatical_accuracy_score', 'Ngữ pháp', 'Grammar'],
  ['lexical_resource', 'lexical_resource_score', 'Từ vựng', 'Vocabulary'],
  ['coherence', 'coherence_score', 'Mạch lạc và liên kết', 'Coherence'],
  ['naturalness', 'naturalness_score', 'Diễn đạt tự nhiên', 'Naturalness'],
  ['register', 'register_score', 'Văn phong phù hợp', 'Register'],
] as const
interface Props {
  visible: boolean
  submission: WritingSubmission | null
  exercise: WritingExercise | null
  onClose: () => void
  onTryAgain: () => void
  onReviewMistakes?: () => void
}
export function WritingResultModal({
  visible,
  submission,
  exercise,
  onClose,
  onTryAgain,
  onReviewMistakes,
}: Props) {
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi'),
    tr = (a: string, b: string) => (vi ? a : b)
  const comparison = useWritingComparisonQuery(
    submission?.id,
    visible && !!submission?.parent_submission_id,
  )
  const reviewState = usePracticeReview('WRITING', submission?.id, visible && Number.isFinite(submission?.overall_score))
  if (!submission) return null
  const evaluation = submission.ai_evaluation,
    toeic = submission.grading_standard === 'TOEIC'
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        className="flex-1 bg-surfaceSubtle"
        edges={['top', 'bottom']}
      >
        <View className="p-4 bg-surface border-b border-border">
          <WritingAction
            secondary
            label={tr('Đóng kết quả', 'Close result')}
            onPress={onClose}
          />
        </View>
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 28 }}
        >
          <PracticeReviewPanel state={reviewState} />
          <WritingSection>
            <Text
              accessibilityRole="header"
              className="text-xl font-bold text-textPrimary"
            >
              {tr('Kết quả Writing', 'Writing result')}
            </Text>
            <Text className="text-sm text-textSecondary">
              {vi ? exercise?.title_vi || exercise?.title : exercise?.title}
            </Text>
            <Text
              accessibilityLabel={tr('Điểm bài viết', 'Writing score')}
              className="text-4xl font-bold text-orange-600"
            >
              {reviewState.query.data ? (reviewState.query.data.grading_standard === 'TOEIC' ? `${reviewState.query.data.raw_score}/${reviewState.query.data.max_score}` : `${reviewState.query.data.overall_score}/100`) : writingScoreLabel(submission)}
            </Text>
            <Text className="text-sm text-textPrimary">
              {toeic
                ? tr(
                    'Điểm nhiệm vụ mô phỏng theo rubric TOEIC',
                    'Simulated TOEIC task rubric score',
                  )
                : tr(
                    'Điểm luyện giao tiếp thực tế',
                    'Practical communication score',
                  )}
            </Text>
            {toeic && (
              <Text className="text-xs text-textSecondary">
                {tr(
                  'Không phải điểm TOEIC Writing toàn bài thi 0–200.',
                  'This is not a full-test TOEIC Writing score out of 200.',
                )}
              </Text>
            )}
            {!submission.grading_version && (
              <Text className="text-xs text-textSecondary">
                {tr(
                  'Kết quả từ bộ chấm cũ; chưa có phản hồi rubric mới.',
                  'Legacy assessment; new rubric feedback is unavailable.',
                )}
              </Text>
            )}
            <Text selectable className="text-sm text-textPrimary">
              {evaluation?.score_reason ||
                evaluation?.overall_feedback ||
                tr('Chưa có nhận xét.', 'Feedback unavailable.')}
            </Text>
            <Text className="text-xs text-textSecondary">
              {submission.word_count} {tr('từ', 'words')} ·{' '}
              {Math.round((submission.writing_time_seconds || 0) / 60)}{' '}
              {tr('phút', 'minutes')}
            </Text>
          </WritingSection>
          {submission.grading_version === 'writing-v2' && (
            <WritingSection>
              <Text className="font-bold text-textPrimary">
                {tr('Theo dõi ôn Writing', 'Writing review tracking')}
              </Text>
              <Text className="text-sm text-textSecondary">
                {submission.writing_srs_version !== 1
                  ? tr(
                      'Điểm đã lưu. Bằng chứng và lịch ôn đang chờ đồng bộ; mở sổ tay để thử lại.',
                      'Your grade is saved. Review evidence is awaiting sync; open your notebook to retry.',
                    )
                  : submission.writing_srs_summary?.some((row) => row.credited)
                  ? tr(
                      'Đã ghi nhận vận dụng độc lập đủ điều kiện trong bài khác.',
                      'Eligible independent application was recorded in a different task.',
                    )
                  : submission.writing_srs_summary?.some(
                      (row) => row.outcome === 'ERROR',
                    )
                  ? tr(
                      'Đã ghi nhận mục tiêu cần theo dõi từ lỗi trong bài.',
                      'Targets to monitor were recorded from this response.',
                    )
                  : tr(
                      'Chưa có thêm bằng chứng đủ điều kiện để tăng mức ổn định. Không suy thành thạo từ điểm tổng.',
                      'No additional eligible evidence of stable use. Mastery is not inferred from your total score.',
                    )}
              </Text>
              {onReviewMistakes && (
                <WritingAction
                  label={tr('Mở sổ tay Writing', 'Open Writing notebook')}
                  onPress={onReviewMistakes}
                />
              )}
            </WritingSection>
          )}
          <Text
            accessibilityRole="header"
            className="text-lg font-bold text-textPrimary"
          >
            {tr('Nhận xét theo 6 tiêu chí', 'Feedback on six criteria')}
          </Text>
          {toeic && (
            <Text className="text-xs text-textSecondary">
              {tr(
                'Đây là chỉ số phản hồi của ứng dụng, không phải điểm thành phần TOEIC; không lấy trung bình để tính điểm nhiệm vụ.',
                'These are application diagnostics, not official TOEIC subscores. They are not averaged into the task score.',
              )}
            </Text>
          )}
          {criteria.map(([key, field, label, en]) => {
            const score = submission[field],
              detail = evaluation?.criteria_feedback?.[key]
            return (
              <WritingSection key={key}>
                <View className="flex-row justify-between gap-2">
                  <Text className="flex-1 font-semibold text-textPrimary">
                    {vi ? label : en}
                  </Text>
                  <Text className="text-sm text-textSecondary">
                    {typeof score === 'number'
                      ? `${score}/100`
                      : score === null
                      ? tr('Không áp dụng', 'Not applicable')
                      : tr('Chưa có dữ liệu', 'Unavailable')}
                  </Text>
                </View>
                {detail?.comment && (
                  <Text selectable className="text-sm text-textSecondary">
                    {detail.comment}
                  </Text>
                )}
                {detail?.evidence.map((quote, index) => (
                  <Text
                    selectable
                    key={index}
                    className="text-sm italic text-textPrimary"
                  >
                    “{quote}”
                  </Text>
                ))}
              </WritingSection>
            )
          })}
          {toeic && !!evaluation?.rubric_snapshot?.bands.length && (
            <WritingSection>
              <Text className="font-bold text-textPrimary">
                {tr('Rubric nhiệm vụ TOEIC', 'TOEIC task rubric')}
              </Text>
              {evaluation.rubric_snapshot.bands.map((band, index) => (
                <Text
                  selectable
                  key={index}
                  className={`text-sm ${
                    index === submission.raw_score
                      ? 'font-bold text-orange-700'
                      : 'text-textSecondary'
                  }`}
                >
                  {band}
                </Text>
              ))}
            </WritingSection>
          )}
          {[
            [tr('Điểm mạnh', 'Strengths'), evaluation?.strengths || []],
            [
              tr('Cần cải thiện', 'Areas to improve'),
              evaluation?.weaknesses || [],
            ],
            [
              tr('Việc nên làm tiếp', 'Next steps'),
              evaluation?.improvement_tips || [],
            ],
          ].map(([label, items]) => (
            <WritingSection key={String(label)}>
              <Text className="font-bold text-textPrimary">{label}</Text>
              {(items as string[]).length ? (
                (items as string[]).map((text, index) => (
                  <Text
                    selectable
                    key={index}
                    className="text-sm text-textSecondary"
                  >
                    • {text}
                  </Text>
                ))
              ) : (
                <Text className="text-sm text-textSecondary">
                  {tr('Không có nhận xét bổ sung.', 'No additional comments.')}
                </Text>
              )}
            </WritingSection>
          ))}
          {!!evaluation?.errors.length && (
            <WritingSection>
              <Text className="font-bold text-textPrimary">
                {tr(
                  'Sửa lỗi và gợi ý diễn đạt',
                  'Corrections and expression suggestions',
                )}
              </Text>
              {evaluation.errors.map((error, index) => (
                <View key={index} className="gap-1 py-2 border-b border-border">
                  <Text className="text-xs font-bold text-textSecondary">
                    {error.type === 'STYLE'
                      ? tr('Gợi ý tùy chọn', 'Optional style suggestion')
                      : error.type}
                  </Text>
                  <Text selectable className="text-sm text-textPrimary">
                    {error.original} → {error.correction}
                  </Text>
                  <Text selectable className="text-sm text-textSecondary">
                    {error.explanation}
                  </Text>
                </View>
              ))}
            </WritingSection>
          )}
          <WritingSection>
            <Text className="font-bold text-textPrimary">
              {tr('Bài viết của bạn', 'Your writing')}
            </Text>
            <Text selectable className="text-base text-textPrimary">
              {submission.content}
            </Text>
          </WritingSection>
          {evaluation?.suggested_version && (
            <WritingSection>
              <Text className="font-bold text-textPrimary">
                {tr('Bản chỉnh sửa tham khảo', 'Suggested revision')}
              </Text>
              <Text selectable className="text-base text-textPrimary">
                {evaluation.suggested_version}
              </Text>
            </WritingSection>
          )}
          {comparison.data?.has_comparison && (
            <WritingComparisonCard comparison={comparison.data} />
          )}
          <WritingAction
            secondary
            label={tr('Luyện lại', 'Practice again')}
            onPress={onTryAgain}
          />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  )
}
