// Bài Speaking/Writing đã lưu nhưng còn đang chấm nền (giống Web `practice.grading.jobs.tsx`).
import { useEffect, useRef, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { gradingJobsRefreshInterval, type PracticeGradingJob } from '@/features/practice/lib/grading.jobs'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'

export function PracticeGradingJobs({ skill }: { skill: 'SPEAKING' | 'WRITING' }) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const userId = useAuthStore((state) => state.user?.user_id)
  const client = useQueryClient()
  const observed = useRef(new Map<string, string>())
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const query = useQuery<PracticeGradingJob[]>({
    queryKey: ['practice-grading-jobs', userId, skill],
    enabled: Boolean(userId),
    queryFn: () => practiceService.getGradingJobs(skill),
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchInterval: (q) => gradingJobsRefreshInterval(q.state.data),
    refetchIntervalInBackground: false,
  })

  useEffect(() => {
    for (const row of query.data || []) {
      const previous = observed.current.get(row.id)
      if (previous && previous !== 'COMPLETED' && row.status === 'COMPLETED') {
        void client.invalidateQueries({ queryKey: ['practice'] })
        void client.invalidateQueries({ queryKey: ['writing', 'history'] })
        void client.invalidateQueries({ queryKey: ['writing-srs'] })
        void client.invalidateQueries({ queryKey: ['speaking', 'attempts', 'my'] })
        void client.invalidateQueries({ queryKey: ['speaking', 'profile', 'my'] })
        void client.invalidateQueries({ queryKey: ['practice-dashboard'] })
        void client.invalidateQueries({ queryKey: ['practice-calendar'] })
        void client.invalidateQueries({ queryKey: ['practice-analytics'] })
        refreshAfterActivity(client)
      }
      observed.current.set(row.id, row.status)
    }
  }, [query.data, client])

  const rows = (query.data || []).filter((row) => row.status !== 'COMPLETED')
  if (!userId || (!rows.length && !query.error)) return null

  const act = async (id: string, action: 'retry' | 'support') => {
    setBusy(id)
    setError('')
    try {
      await practiceService.gradingJobAction(skill, id, action)
      await query.refetch()
    } catch (cause) {
      setError(
        cause instanceof Error && cause.message
          ? cause.message
          : vi
            ? 'Chưa thể xử lý yêu cầu. Hãy thử lại.'
            : 'Could not process the request. Please retry.',
      )
    } finally {
      setBusy('')
    }
  }

  const pending = rows.filter((row) => row.status !== 'FAILED').length
  const failed = rows.length - pending
  const summary = [
    pending ? (vi ? `Đang chấm ${pending} bài` : `${pending} grading`) : '',
    failed ? (vi ? `${failed} bài chưa chấm được` : `${failed} could not be graded`) : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const visible = expanded ? rows : rows.slice(0, 2)

  const label = (row: PracticeGradingJob) =>
    row.support_status === 'CLAIMED'
      ? vi ? 'Giáo viên đang hỗ trợ' : 'A teacher is helping'
      : row.support_status === 'REQUESTED'
        ? vi ? 'Đã gửi giáo viên hỗ trợ' : 'Sent to a teacher'
        : row.status === 'FAILED'
          ? vi ? 'Chưa chấm được' : 'Could not grade'
          : row.next_retry_at
            ? vi ? 'Đang chờ thử chấm lại' : 'Waiting to retry'
            : vi ? 'AI đang chấm...' : 'AI is grading...'

  return (
    <View
      accessibilityLabel={vi ? 'Bài nộp đang xử lý' : 'Submissions in progress'}
      style={{ gap: 8, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>
          {summary || (vi ? 'Bài nộp đang xử lý' : 'Submissions in progress')}
        </Text>
        {rows.length > 2 ? (
          <TouchableOpacity accessibilityRole="button" onPress={() => setExpanded((v) => !v)}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
              {expanded ? (vi ? 'Thu gọn' : 'Collapse') : vi ? `Xem tất cả (${rows.length})` : `Show all (${rows.length})`}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
        {vi ? 'Bài đã lưu, bạn có thể luyện bài khác trong lúc chờ.' : 'Your work is saved; you can keep practicing while you wait.'}
      </Text>
      {error || query.error ? (
        <Text accessibilityRole="alert" style={{ fontSize: 12, color: colors.error }}>
          {error || (vi ? 'Chưa tải được trạng thái bài nộp.' : 'Could not load submission status.')}
        </Text>
      ) : null}
      {visible.map((row) => {
        const failedRow = row.status === 'FAILED'
        const supportActive = ['REQUESTED', 'CLAIMED'].includes(row.support_status || '')
        return (
          <View key={row.id} style={{ gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border }}>
            <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
              {row.title}
            </Text>
            <Text style={{ fontSize: 11, color: failedRow && !supportActive ? colors.warning : colors.textSecondary }}>
              {label(row)}
              {row.submitted_at
                ? ` · ${new Date(row.submitted_at).toLocaleTimeString(vi ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </Text>
            {row.next_retry_at ? (
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                {vi
                  ? 'Dịch vụ chấm tạm thời bận. Hệ thống sẽ thử lại; bạn không cần nộp lại.'
                  : 'The grading service is busy. It will retry automatically; no need to resubmit.'}
              </Text>
            ) : failedRow && row.error ? (
              <Text style={{ fontSize: 11, color: colors.textSecondary }}>{row.error}</Text>
            ) : null}
            {row.pending_turns && row.pending_turns.length > 0 ? (
              <Text style={{ fontSize: 11, color: colors.warning }}>
                {vi
                  ? `Đã kiểm tra ${row.completed_turns?.length || 0} lượt; cần xử lý lượt ${row.pending_turns.join(', ')}. Chưa có điểm tổng chính thức.`
                  : `Checked ${row.completed_turns?.length || 0} turns; pending turn(s) ${row.pending_turns.join(', ')}. Final score is not ready yet.`}
              </Text>
            ) : null}
            {failedRow && !supportActive ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['retry', 'support'] as const).map((action) => (
                  <TouchableOpacity
                    key={action}
                    accessibilityRole="button"
                    disabled={Boolean(busy)}
                    onPress={() => void act(row.id, action)}
                    style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, opacity: busy ? 0.5 : 1 }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                      {action === 'retry' ? (vi ? 'Thử chấm lại' : 'Retry grading') : vi ? 'Nhờ giáo viên' : 'Ask a teacher'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}
          </View>
        )
      })}
      {!expanded && rows.length > 2 ? (
        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
          {vi ? `Còn ${rows.length - 2} bài nữa trong hàng đợi.` : `${rows.length - 2} more in the queue.`}
        </Text>
      ) : null}
    </View>
  )
}
