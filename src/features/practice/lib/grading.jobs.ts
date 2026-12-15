// Trạng thái công việc chấm nền của Speaking/Writing (cùng hợp đồng với Web `grading-jobs-polling`).
export interface PracticeGradingJob {
  id: string
  title: string
  status: 'PENDING' | 'PROCESSING' | 'FAILED' | 'COMPLETED' | string
  result_id?: string
  submitted_at?: string
  support_status?: 'NONE' | 'REQUESTED' | 'CLAIMED' | string
  next_retry_at?: string | null
  error?: string
  pending_turns?: number[]
  completed_turns?: number[]
}

type JobStatus = Pick<PracticeGradingJob, 'status' | 'support_status'>

/** Chỉ poll khi còn bài đang chấm hoặc đang chờ giáo viên; dừng khi tất cả đã xong/lỗi. */
export function gradingJobsRefreshInterval(rows: readonly JobStatus[] | undefined): 5000 | false {
  if (!rows) return 5000
  return rows.some(
    (row) =>
      ['PENDING', 'PROCESSING'].includes(row.status) ||
      ['REQUESTED', 'CLAIMED'].includes(row.support_status || ''),
  )
    ? 5000
    : false
}
