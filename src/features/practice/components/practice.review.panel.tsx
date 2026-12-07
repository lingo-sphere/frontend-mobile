// Bảng yêu cầu và xem kết quả phúc khảo điểm của giáo viên đồng bộ Web (hỗ trợ REQUESTED, CLAIMED, RESOLVED & bảng điểm chi tiết)
import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronUp } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type { usePracticeReview } from '../hooks/use.practice.review'

function formatReviewedAt(iso: string | undefined, vi: boolean): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(vi ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function PracticeReviewPanel({
  state,
}: {
  state: ReturnType<typeof usePracticeReview>
}) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const vi = i18n.language.startsWith('vi')

  if (!state.enabled) return null

  const data = state.query.data
  const review = data?.review
  const isWaiting = review?.status === 'REQUESTED' || review?.status === 'CLAIMED'
  const isResolved = review?.status === 'RESOLVED'
  const hasVisibleContent =
    state.query.isPending ||
    state.query.isError ||
    isWaiting ||
    isResolved ||
    Boolean(data?.can_request)

  if (!hasVisibleContent) return null

  const criteriaScores = review?.teacher_grading?.criteria_scores
  const criteriaEntries = criteriaScores
    ? Object.entries(criteriaScores).filter(([, val]) => typeof val === 'number')
    : []
  const rubricCriteria = Array.isArray(
    (review?.teacher_grading?.rubric_snapshot as { criteria?: unknown[] } | null | undefined)
      ?.criteria,
  )
    ? ((
        review?.teacher_grading?.rubric_snapshot as {
          criteria: Array<{ key?: string; label?: string; label_vi?: string; max_score?: number }>
        }
      ).criteria ?? [])
    : []
  const reviewedAtLabel = formatReviewedAt(review?.reviewed_at, vi)
  const submitDisabled = state.request.isPending || !reason.trim()

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderColor: isDark ? colors.border : 'rgba(43, 53, 206, 0.2)',
        borderWidth: 1,
        borderRadius: 18,
        borderCurve: 'continuous',
        padding: 16,
        marginVertical: 10,
        gap: 10,
      }}
    >
      {state.query.isPending ? (
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {vi ? 'Đang tải trạng thái phúc khảo…' : 'Loading review status…'}
        </Text>
      ) : null}

      {state.query.isError ? (
        <TouchableOpacity onPress={() => void state.query.refetch()} activeOpacity={0.75}>
          <Text style={{ color: colors.error, fontSize: 13, fontWeight: '600' }}>
            {vi
              ? 'Chưa tải được phúc khảo. Nhấn để thử lại.'
              : 'Unable to load review. Tap to retry.'}
          </Text>
        </TouchableOpacity>
      ) : null}

      {isWaiting ? (
        <>
          <Text style={{ fontWeight: '800', fontSize: 14, color: colors.primary }}>
            {review?.status === 'CLAIMED'
              ? vi
                ? 'Giáo viên đang kiểm tra bài'
                : 'Teacher is reviewing your submission'
              : vi
                ? 'Đã yêu cầu phúc khảo — Chờ giáo viên'
                : 'Review requested — Awaiting teacher'}
          </Text>
          {Boolean(review?.reason) ? (
            <Text style={{ color: colors.textPrimary, fontSize: 13, lineHeight: 19 }}>
              {review?.reason}
            </Text>
          ) : null}
          <Text style={{ color: colors.textSecondary, fontSize: 12.5, lineHeight: 18 }}>
            {vi
              ? 'Bài được ưu tiên kiểm tra. Điểm hiện tại được giữ trong khi chờ.'
              : 'Your submission is prioritized. Your current score remains while waiting.'}
          </Text>
        </>
      ) : null}

      {isResolved ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ fontWeight: '800', fontSize: 14, color: colors.primary, flex: 1 }}>
              {vi ? 'Giáo viên đã kiểm tra bài' : 'Teacher review completed'}
            </Text>
            {reviewedAtLabel ? (
              <Text style={{ fontSize: 11, color: colors.textTertiary, fontVariant: ['tabular-nums'] }}>
                {reviewedAtLabel}
              </Text>
            ) : null}
          </View>

          <View
            style={{
              flexDirection: 'row',
              gap: 10,
              padding: 10,
              borderRadius: 12,
              backgroundColor: colors.surfaceSubtle,
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, color: colors.textTertiary, fontWeight: '600' }}>
                {vi ? 'Điểm AI ban đầu' : 'Original AI score'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary, marginTop: 2, fontVariant: ['tabular-nums'] }}>
                {data?.grading_standard === 'TOEIC'
                  ? `${data.original_ai_raw_score ?? '—'}/${data.max_score}`
                  : `${data?.ai_score ?? '—'}/100`}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, color: colors.textTertiary, fontWeight: '600' }}>
                {vi ? 'Điểm sau phúc khảo' : 'Updated score'}
              </Text>
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.primary, marginTop: 2, fontVariant: ['tabular-nums'] }}>
                {data?.grading_standard === 'TOEIC'
                  ? `${data.raw_score ?? '—'}/${data.max_score}`
                  : `${data?.overall_score ?? '—'}/100`}
              </Text>
            </View>
          </View>

          {Boolean(review?.reviewer_name) ? (
            <Text style={{ color: colors.textSecondary, fontSize: 12.5, fontWeight: '600' }}>
              {vi ? 'Giáo viên' : 'Reviewer'}: {review?.reviewer_name}
            </Text>
          ) : null}

          {Boolean(review?.feedback) ? (
            <Text style={{ color: colors.textPrimary, fontSize: 13.5, lineHeight: 20 }}>
              {review?.feedback}
            </Text>
          ) : null}

          {criteriaEntries.length > 0 ? (
            <View
              style={{
                borderTopWidth: 1,
                borderTopColor: colors.borderLight,
                paddingTop: 10,
                gap: 8,
              }}
            >
              <TouchableOpacity
                onPress={() => setSheetOpen((prev) => !prev)}
                activeOpacity={0.75}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
              >
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.primary }}>
                  {vi ? 'Xem bảng điểm chi tiết giáo viên' : 'View teacher grading sheet'}
                </Text>
                {sheetOpen ? (
                  <ChevronUp size={16} color={colors.primary} />
                ) : (
                  <ChevronDown size={16} color={colors.primary} />
                )}
              </TouchableOpacity>
              {sheetOpen ? (
                <View style={{ gap: 6 }}>
                  {criteriaEntries.map(([key, score]) => {
                    const matched = rubricCriteria.find((c) => c.key === key)
                    const label =
                      (vi ? matched?.label_vi || matched?.label : matched?.label || matched?.label_vi) ||
                      key.replace(/_/g, ' ')
                    const max = matched?.max_score ?? 100
                    return (
                      <View
                        key={key}
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingVertical: 4,
                        }}
                      >
                        <Text style={{ fontSize: 12.5, color: colors.textSecondary, flex: 1 }}>
                          {label}
                        </Text>
                        <Text
                          style={{
                            fontSize: 12.5,
                            fontWeight: '800',
                            color: colors.textPrimary,
                            fontVariant: ['tabular-nums'],
                          }}
                        >
                          {score}/{max}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              ) : null}
            </View>
          ) : null}
        </>
      ) : null}

      {data?.can_request && !open ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          activeOpacity={0.85}
          style={{
            borderRadius: 12,
            borderCurve: 'continuous',
            backgroundColor: colors.primary,
            paddingHorizontal: 16,
            paddingVertical: 12,
          }}
        >
          <Text style={{ textAlign: 'center', fontWeight: '700', fontSize: 13.5, color: '#ffffff' }}>
            {vi ? 'Yêu cầu phúc khảo điểm' : 'Request a score review'}
          </Text>
        </TouchableOpacity>
      ) : null}

      {data?.can_request && open ? (
        <>
          <Text style={{ color: colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
            {vi
              ? 'Bạn muốn giáo viên kiểm tra lại điều gì?'
              : 'What would you like the teacher to review?'}
          </Text>
          <TextInput
            accessibilityLabel={vi ? 'Lý do phúc khảo' : 'Review reason'}
            multiline
            maxLength={2000}
            value={reason}
            onChangeText={setReason}
            placeholder={
              vi
                ? 'Nêu tiêu chí hoặc nhận xét chưa phù hợp…'
                : 'Describe your concern…'
            }
            placeholderTextColor={colors.textTertiary}
            style={{
              minHeight: 96,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surfaceSubtle,
              padding: 12,
              color: colors.textPrimary,
              textAlignVertical: 'top',
              fontSize: 13.5,
            }}
          />
          {state.request.isError ? (
            <Text style={{ color: colors.error, fontSize: 12.5 }}>
              {state.request.error.message}
            </Text>
          ) : null}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={submitDisabled}
            activeOpacity={0.85}
            onPress={() =>
              state.request.mutate(reason, { onSuccess: () => setOpen(false) })
            }
            style={{
              borderRadius: 12,
              borderCurve: 'continuous',
              backgroundColor: colors.primary,
              paddingVertical: 12,
              opacity: submitDisabled ? 0.5 : 1,
            }}
          >
            <Text style={{ textAlign: 'center', fontWeight: '700', fontSize: 13.5, color: '#ffffff' }}>
              {state.request.isPending
                ? vi
                  ? 'Đang gửi…'
                  : 'Submitting…'
                : vi
                  ? 'Gửi yêu cầu phúc khảo'
                  : 'Submit review request'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={state.request.isPending}
            onPress={() => setOpen(false)}
            style={{ paddingVertical: 6 }}
          >
            <Text style={{ textAlign: 'center', color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
              {vi ? 'Hủy' : 'Cancel'}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  )
}
