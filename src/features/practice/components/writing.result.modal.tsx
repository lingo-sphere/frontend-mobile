// Writing results, review requests and practice actions.
import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  Award,
  Sparkles,
  CheckCircle2,
  BookOpen,
  ChevronRight,
  ChevronDown,
  TrendingUp,
  Info,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { useWritingComparisonQuery } from '@/features/practice/hooks/use.writing.query'
import type {
  WritingSubmission,
  WritingExercise,
} from '@/features/practice/types/writing.practice'
import { WritingAction } from '@/features/practice/components/writing.ui'
import { WritingComparisonCard } from '@/features/practice/components/writing.comparison.card'

import { WritingResultFrame } from '@/features/practice/components/writing.result.frame'
import {
  WritingResultSummary,
  getWritingScoreInfo,
} from '@/features/practice/components/writing.result.summary'
import {
  WritingResultTabs,
  type WritingResultTab,
} from '@/features/practice/components/writing.result.tabs'

const criteriaConfig = [
  {
    key: 'task_achievement',
    field: 'task_achievement_score',
    vi: 'Đáp ứng yêu cầu',
    en: 'Task Achievement',
  },
  {
    key: 'grammatical_accuracy',
    field: 'grammatical_accuracy_score',
    vi: 'Độ chính xác ngữ pháp',
    en: 'Grammar Accuracy',
  },
  {
    key: 'lexical_resource',
    field: 'lexical_resource_score',
    vi: 'Vốn từ vựng',
    en: 'Lexical Resource',
  },
  {
    key: 'coherence',
    field: 'coherence_score',
    vi: 'Mạch lạc & Liên kết',
    en: 'Coherence & Cohesion',
  },
  {
    key: 'naturalness',
    field: 'naturalness_score',
    vi: 'Diễn đạt tự nhiên',
    en: 'Naturalness',
  },
  {
    key: 'register',
    field: 'register_score',
    vi: 'Văn phong phù hợp',
    en: 'Register & Tone',
  },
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
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const tr = (a: string, b: string) => (vi ? a : b)

  const [activeTab, setActiveTab] = useState<WritingResultTab>('corrections')
  const [selectedErrorCategory, setSelectedErrorCategory] =
    useState<string>('ALL')
  const [showWeightExplanation, setShowWeightExplanation] = useState(false)

  const comparison = useWritingComparisonQuery(
    submission?.id,
    visible && !!submission?.parent_submission_id,
  )

  const reviewState = usePracticeReview(
    'WRITING',
    submission?.id,
    visible && Number.isFinite(submission?.overall_score),
  )

  if (!submission) return null

  const evaluation = submission.ai_evaluation
  const toeic = submission.grading_standard === 'TOEIC'
  const taskAssessment =
    reviewState.query.data?.review?.teacher_grading?.task_assessment ||
    evaluation?.task_assessment
  const taskPolicy =
    reviewState.query.data?.review?.teacher_grading?.score_policy ||
    evaluation?.score_policy
  const errors = evaluation?.errors || []

  const rubricWeights = Object.entries(
    evaluation?.rubric_snapshot?.weights || {},
  ).filter(([, weight]) => typeof weight === 'number' && weight > 0)
  const weightSum = rubricWeights.reduce(
    (total, [, weight]) => total + weight,
    0,
  )
  const categories = [
    { id: 'ALL', labelVi: 'Tất cả', labelEn: 'All', count: errors.length },
    {
      id: 'GRAMMAR',
      labelVi: 'Ngữ pháp',
      labelEn: 'Grammar',
      count: errors.filter((e) =>
        (e.type || '').toUpperCase().includes('GRAMMAR'),
      ).length,
    },
    {
      id: 'VOCABULARY',
      labelVi: 'Từ vựng',
      labelEn: 'Vocabulary',
      count: errors.filter((e) =>
        (e.type || '').toUpperCase().includes('VOCAB'),
      ).length,
    },
    {
      id: 'PUNCTUATION',
      labelVi: 'Dấu câu',
      labelEn: 'Punctuation',
      count: errors.filter((e) =>
        (e.type || '').toUpperCase().includes('PUNCTUATION'),
      ).length,
    },
    {
      id: 'STYLE',
      labelVi: 'Văn phong',
      labelEn: 'Style',
      count: errors.filter((e) =>
        (e.type || '').toUpperCase().includes('STYLE'),
      ).length,
    },
  ].filter((c) => c.id === 'ALL' || c.count > 0)

  const filteredErrors = errors.filter((err) => {
    if (selectedErrorCategory === 'ALL') return true
    return (err.type || '').toUpperCase().includes(selectedErrorCategory)
  })
  return (
    <WritingResultFrame
      visible={visible}
      title={vi ? exercise?.title_vi || exercise?.title : exercise?.title}
      onClose={onClose}
    >
      <PracticeReviewPanel state={reviewState} />
      {taskAssessment && (
        <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
          <Text className="text-sm font-bold text-textPrimary">
            {tr('Mức đáp ứng đề', 'Task fulfillment')}:{' '}
            {
              {
                ON_TASK: tr('Đáp ứng đầy đủ', 'Task fulfilled'),
                PARTIAL: tr('Đáp ứng một phần', 'Partially fulfilled'),
                OFF_TOPIC: tr('Hoàn toàn lệch đề', 'Off-topic'),
                UNGRADABLE: tr(
                  'Không có nội dung có thể chấm',
                  'No assessable response',
                ),
                UNCERTAIN: tr('Cần kiểm tra', 'Needs review'),
              }[taskAssessment.outcome]
            }
          </Text>
          <Text className="text-sm leading-5 text-textSecondary">
            {taskAssessment.reason}
          </Text>
          {taskPolicy && (
            <Text className="text-sm text-textSecondary">
              {tr('Điểm trước điều kiện', 'Score before task gate')}:{' '}
              {taskPolicy.pre_policy_score} · {tr('Điểm cuối', 'Final score')}:{' '}
              {taskPolicy.final_score}
            </Text>
          )}
          {taskPolicy?.applied_cap === 0 && (
            <Text className="text-sm leading-5 text-textSecondary">
              {tr(
                'Bài không thực hiện nhiệm vụ nhận 0 điểm bài làm. Điểm ngôn ngữ vẫn được giữ để hướng dẫn học.',
                'An unfulfilled task receives an assignment score of 0. Language diagnostics are retained for learning.',
              )}
            </Text>
          )}
        </View>
      )}

      <WritingResultSummary
        submission={submission}
        exercise={exercise}
        review={reviewState.query.data}
      />
      <WritingResultTabs
        activeTab={activeTab}
        errorCount={errors.length}
        onChange={setActiveTab}
      />
      {activeTab === 'corrections' && (
        <View className="gap-3">
          {categories.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="py-0.5"
            >
              <View className="flex-row gap-1.5">
                {categories.map((cat) => {
                  const isSelected = selectedErrorCategory === cat.id
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedErrorCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full border ${
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-textSecondary'
                        }`}
                      >
                        {vi ? cat.labelVi : cat.labelEn} ({cat.count})
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </ScrollView>
          )}
          {filteredErrors.length > 0 ? (
            filteredErrors.map((error, idx) => (
              <View
                key={idx}
                className="rounded-2xl border border-border bg-surface p-4 gap-2.5 shadow-xs"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5">
                    <View className="h-2 w-2 rounded-full bg-rose-500" />
                    <Text className="text-xs font-extrabold text-rose-600 uppercase tracking-wide">
                      {error.type === 'STYLE'
                        ? tr('Gợi ý phong cách', 'Style suggestion')
                        : error.type || tr('Ngữ pháp', 'Grammar')}
                    </Text>
                  </View>
                  <Text className="text-[11px] font-bold text-textTertiary">
                    #{idx + 1}
                  </Text>
                </View>
                <View className="rounded-xl border border-border/80 bg-surfaceSubtle p-3 gap-2">
                  <View className="flex-row items-start gap-2">
                    <View className="px-1.5 py-0.5 rounded bg-rose-500/10">
                      <Text className="text-[10px] font-bold text-rose-600">
                        {tr('Gốc', 'Original')}
                      </Text>
                    </View>
                    <Text
                      selectable
                      className="flex-1 text-xs text-rose-700 line-through"
                    >
                      {error.original}
                    </Text>
                  </View>

                  <View className="flex-row items-start gap-2 pt-1 border-t border-border/50">
                    <View className="px-1.5 py-0.5 rounded bg-emerald-500/15">
                      <Text className="text-[10px] font-bold text-emerald-700">
                        {tr('Sửa', 'Fix')}
                      </Text>
                    </View>
                    <Text
                      selectable
                      className="flex-1 text-xs font-bold text-emerald-700"
                    >
                      {error.correction}
                    </Text>
                  </View>
                </View>
                {error.explanation && (
                  <Text
                    selectable
                    className="text-xs leading-5 text-textSecondary"
                  >
                    {error.explanation}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 items-center justify-center gap-2">
              <CheckCircle2 size={36} color={theme.colors.success} />
              <Text className="text-sm font-bold text-emerald-800">
                {tr(
                  'Không tìm thấy lỗi trong nhóm này!',
                  'No errors found in this category!',
                )}
              </Text>
              <Text className="text-xs text-textSecondary text-center">
                {tr(
                  'Bài viết thể hiện sự chuẩn xác tốt về từ vựng và cấu trúc ngữ pháp.',
                  'Good accuracy in vocabulary and sentence structures.',
                )}
              </Text>
            </View>
          )}
          {['writing-v2', 'writing-v3', 'writing-v4'].includes(
            submission.grading_version || '',
          ) && (
            <View className="rounded-2xl border border-primary/20 bg-primary/5 p-4 gap-2">
              <View className="flex-row items-center gap-1.5">
                <BookOpen size={14} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-primary">
                  {tr('Theo dõi ôn tập Writing (SRS)', 'Writing SRS Tracking')}
                </Text>
              </View>
              <Text className="text-xs leading-5 text-textSecondary">
                {submission.writing_srs_version !== 1
                  ? tr(
                      'Điểm đã lưu. Bằng chứng và lịch ôn đang chờ đồng bộ; mở sổ tay để xem.',
                      'Grade saved. Review evidence pending sync; open notebook to view.',
                    )
                  : submission.writing_srs_summary?.some(
                      (row) => row.outcome === 'ERROR',
                    )
                  ? tr(
                      'Đã tự động lưu các điểm ngữ pháp cần chú ý vào sổ tay cá nhân.',
                      'Mistake targets were automatically logged into your notebook.',
                    )
                  : tr(
                      'Đã ghi nhận bài làm ổn định. Tiếp tục duy trì phong độ!',
                      'Stable usage recorded. Keep up the good work!',
                    )}
              </Text>
              {onReviewMistakes && (
                <TouchableOpacity
                  onPress={onReviewMistakes}
                  className="mt-1 flex-row items-center gap-1 self-start px-3 py-1.5 rounded-lg bg-primary"
                >
                  <Text className="text-xs font-bold text-white">
                    {tr('Mở sổ tay Writing', 'Open Writing notebook')}
                  </Text>
                  <ChevronRight size={13} color="#ffffff" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      )}
      {activeTab === 'comparison' && (
        <View className="gap-3">
          <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-primary" />
                <Text className="text-xs font-bold text-textPrimary">
                  {tr('Bài viết của bạn', 'Your Writing')}
                </Text>
              </View>
              <Text className="text-[11px] font-bold text-textSecondary">
                {submission.word_count} {tr('từ', 'words')}
              </Text>
            </View>
            <View className="rounded-xl border border-border/60 bg-surfaceSubtle p-3.5">
              <Text selectable className="text-xs leading-5 text-textPrimary">
                {submission.content}
              </Text>
            </View>
          </View>
          {evaluation?.suggested_version && (
            <View className="rounded-2xl border border-emerald-500/30 bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <View className="min-w-0 shrink flex-row items-center gap-1.5">
                  <Sparkles size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">
                    {tr(
                      'Bản nâng cấp tham khảo từ AI',
                      'AI Suggested Revision',
                    )}
                  </Text>
                </View>
                <View className="px-2 py-0.5 rounded-full bg-emerald-500/10">
                  <Text className="text-[10px] font-bold text-emerald-700">
                    {tr('Văn phong tự nhiên', 'Native Flow')}
                  </Text>
                </View>
              </View>
              <View className="rounded-xl border border-emerald-200/80 bg-emerald-50/20 p-3.5">
                <Text selectable className="text-xs leading-5 text-textPrimary">
                  {evaluation.suggested_version}
                </Text>
              </View>
            </View>
          )}
          {comparison.data?.has_comparison && (
            <WritingComparisonCard comparison={comparison.data} />
          )}
        </View>
      )}
      {activeTab === 'criteria' && (
        <View className="gap-3">
          <View className="rounded-2xl border border-border bg-surface p-4 gap-3">
            <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
              {tr('Chi tiết 6 tiêu chuẩn chấm điểm', '6 Assessment Criteria')}
            </Text>

            <View className="gap-3 pt-1">
              {criteriaConfig.map((item) => {
                const score = submission[item.field]
                const detail = evaluation?.criteria_feedback?.[item.key]
                const validNum = typeof score === 'number' ? score : 0
                const itemScoreInfo = getWritingScoreInfo(validNum, tr)

                return (
                  <View
                    key={item.key}
                    className="gap-1.5 pb-2.5 border-b border-border/50"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="flex-1 min-w-0 text-xs font-bold text-textPrimary">
                        {vi ? item.vi : item.en}
                      </Text>
                      <Text
                        className={`text-xs font-extrabold ${itemScoreInfo.color}`}
                      >
                        {typeof score === 'number' ? `${score}/100` : '—'}
                      </Text>
                    </View>
                    <View className="h-1.5 rounded-full bg-surfaceSubtle overflow-hidden">
                      <View
                        className={`h-full rounded-full ${itemScoreInfo.barColor}`}
                        style={{
                          width: `${Math.min(100, Math.max(0, validNum))}%`,
                        }}
                      />
                    </View>
                    {detail?.comment && (
                      <Text
                        selectable
                        className="text-[11px] leading-4 text-textSecondary mt-0.5"
                      >
                        {detail.comment}
                      </Text>
                    )}
                    {detail?.evidence && detail.evidence.length > 0 && (
                      <View className="gap-0.5 mt-0.5">
                        {detail.evidence.map((quote, qIdx) => (
                          <Text
                            selectable
                            key={qIdx}
                            className="text-[11px] italic text-textPrimary"
                          >
                            “{quote}”
                          </Text>
                        ))}
                      </View>
                    )}
                  </View>
                )
              })}
            </View>
          </View>
          {[
            {
              label: tr('Điểm mạnh', 'Strengths'),
              icon: <CheckCircle2 size={13} color={theme.colors.success} />,
              bg: 'bg-emerald-500/5',
              border: 'border-emerald-500/20',
              items: evaluation?.strengths || [],
            },
            {
              label: tr('Cần cải thiện', 'Areas to improve'),
              icon: <AlertTriangle size={13} color={theme.colors.warning} />,
              bg: 'bg-amber-500/5',
              border: 'border-amber-500/20',
              items: evaluation?.weaknesses || [],
            },
            {
              label: tr('Việc nên làm tiếp', 'Next steps'),
              icon: <TrendingUp size={13} color={theme.colors.primary} />,
              bg: 'bg-primary/5',
              border: 'border-primary/20',
              items: evaluation?.improvement_tips || [],
            },
          ].map((box, bIdx) => (
            <View
              key={bIdx}
              className={`rounded-2xl border ${box.border} ${box.bg} p-4 gap-2`}
            >
              <View className="flex-row items-center gap-1.5">
                {box.icon}
                <Text className="text-xs font-bold text-textPrimary">
                  {box.label}
                </Text>
              </View>

              {box.items.length > 0 ? (
                box.items.map((text, i) => (
                  <Text
                    selectable
                    key={i}
                    className="text-xs leading-5 text-textSecondary"
                  >
                    • {text}
                  </Text>
                ))
              ) : (
                <Text className="text-xs text-textTertiary italic">
                  {tr('Không có nhận xét bổ sung.', 'No additional notes.')}
                </Text>
              )}
            </View>
          ))}
          {toeic && !!evaluation?.rubric_snapshot?.bands.length && (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
              <Text className="text-xs font-bold text-textPrimary">
                {tr('Thang điểm Rubric TOEIC', 'TOEIC Rubric Bands')}
              </Text>
              {evaluation.rubric_snapshot.bands.map((band, idx) => (
                <Text
                  selectable
                  key={idx}
                  className={`text-xs leading-4 ${
                    idx === submission.raw_score
                      ? 'font-bold text-primary'
                      : 'text-textSecondary'
                  }`}
                >
                  • {band}
                </Text>
              ))}
            </View>
          )}
          {!toeic && weightSum > 0 && (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2.5">
              <TouchableOpacity
                onPress={() => setShowWeightExplanation((prev) => !prev)}
                className="flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                  <Info size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {tr(
                      'Cách tính điểm tổng bài viết',
                      'How overall score is calculated',
                    )}
                  </Text>
                </View>
                <ChevronDown
                  size={14}
                  color={theme.colors.textSecondary}
                  style={{
                    transform: [
                      { rotate: showWeightExplanation ? '180deg' : '0deg' },
                    ],
                  }}
                />
              </TouchableOpacity>

              {showWeightExplanation && (
                <View className="pt-2 border-t border-border/60 gap-2">
                  <Text className="text-xs text-textSecondary leading-5">
                    {tr(
                      'Điểm được tính theo trọng số. Với phiên bản có điều kiện đáp ứng đề, bài hoàn toàn lệch đề hoặc không thể chấm nhận điểm cuối 0. Tiêu chí không có trọng số chỉ dùng để giải thích.',
                      'The overall score is a weighted average, rounded once at the end. Criteria without a weight provide diagnostic feedback but do not contribute to the overall score.',
                    )}
                  </Text>
                  <View className="gap-1.5 pt-1">
                    {rubricWeights.map(([key, weight]) => {
                      const cfg = criteriaConfig.find((c) => c.key === key)
                      const label = vi ? cfg?.vi || key : cfg?.en || key
                      const pct = Number(
                        ((weight / weightSum) * 100).toFixed(1),
                      )
                      return (
                        <View
                          key={key}
                          className="flex-row justify-between items-center py-1 border-b border-border/30"
                        >
                          <Text className="flex-1 min-w-0 pr-2 text-xs text-textSecondary">
                            {label}
                          </Text>
                          <Text className="text-xs font-bold text-primary">
                            {pct}%
                          </Text>
                        </View>
                      )
                    })}
                  </View>
                  {evaluation?.rubric_snapshot?.version === 'writing-v2' && (
                    <Text className="text-[11px] text-textTertiary leading-4 mt-1">
                      {tr(
                        'Đây là trọng số đã lưu cùng lần chấm trước. Điểm lịch sử được giữ nguyên khi hệ thống cập nhật rubric.',
                        'These weights were saved with the earlier assessment. Historical scores are preserved when rubrics are updated.',
                      )}
                    </Text>
                  )}
                </View>
              )}
            </View>
          )}
          {evaluation?.feedback_metadata_status === 'SANITIZED' && (
            <View className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={13} color={theme.colors.warning} />
                <Text className="text-xs font-bold text-amber-800">
                  {tr(
                    'Chuẩn hóa trích dẫn đối chiếu',
                    'Quotation Verification',
                  )}
                </Text>
              </View>
              <Text className="text-xs text-amber-900/80 leading-5">
                {tr(
                  'Một số trích dẫn đã được chuẩn hóa hoặc lọc sau khi đối chiếu với bài gốc. Các trích dẫn hiển thị được đối chiếu với bài viết; việc lọc trích dẫn không tự thay đổi điểm.',
                  'Some quotations were normalized or filtered after checking the original writing. Displayed quotations are checked against your writing; filtering does not automatically change the score.',
                )}
              </Text>
            </View>
          )}
          {toeic && (
            <View className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 gap-1.5">
              <View className="flex-row items-center gap-1.5">
                <Award size={13} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-primary">
                  {tr('Quy chuẩn điểm nhiệm vụ TOEIC', 'TOEIC Rubric Standard')}
                </Text>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {tr(
                  'Điểm nhiệm vụ mô phỏng theo rubric TOEIC (0–3 hoặc 0–5). Không phải điểm TOEIC Writing toàn bài 0–200. Các chỉ số theo 6 tiêu chí là phản hồi chẩn đoán độc lập, không lấy trung bình để tính điểm nhiệm vụ.',
                  'This is a simulated task rubric score (0–3 or 0–5), not a full-test TOEIC score out of 200. The 6 diagnostic criteria are application analytics and not averaged into the task score.',
                )}
              </Text>
            </View>
          )}
          {!submission.grading_version && (
            <View className="rounded-xl border border-border bg-surfaceSubtle p-3">
              <Text className="text-xs text-textSecondary">
                {tr(
                  'Kết quả từ bộ chấm cũ; chưa có phản hồi rubric mới.',
                  'Legacy assessment; new rubric feedback is unavailable.',
                )}
              </Text>
            </View>
          )}
        </View>
      )}
      <View className="pt-2 gap-2">
        <WritingAction
          label={tr('Luyện tập bài khác', 'Practice another exercise')}
          onPress={onTryAgain}
        />
        {onReviewMistakes && (
          <WritingAction
            secondary
            label={tr('Xem sổ tay Writing', 'Open Writing notebook')}
            onPress={onReviewMistakes}
          />
        )}
      </View>
    </WritingResultFrame>
  )
}
