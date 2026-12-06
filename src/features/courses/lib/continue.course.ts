// Chọn khóa học "tiếp tục học" ở Home: dùng tiến độ thật của server thay vì khóa ghi danh gần nhất với 0%.
export interface EnrollmentLike {
  course_id?: string
  progress_percent?: number | null
  course?: { _id?: string; title?: string; description?: string } | null
}

export interface CourseProgressLike {
  course_id: string
  progress_percentage?: number | null
  last_accessed_at?: string | null
}

export interface ContinueCourse {
  id: string
  title?: string
  description?: string
  progress: number
}

const clamp = (value: number) => Math.min(100, Math.max(0, Math.round(value)))

export function pickContinueCourse(
  enrollments: EnrollmentLike[],
  progressRows: CourseProgressLike[] = [],
): ContinueCourse | null {
  const progressById = new Map(progressRows.map((row) => [String(row.course_id), row]))
  const candidates = enrollments
    .map((enrollment) => {
      const id = String(enrollment.course_id || enrollment.course?._id || '')
      const row = progressById.get(id)
      const percent = Number(row?.progress_percentage ?? enrollment.progress_percent ?? 0)
      return {
        id,
        title: enrollment.course?.title,
        description: enrollment.course?.description,
        progress: clamp(Number.isFinite(percent) ? percent : 0),
        accessed: row?.last_accessed_at ? Date.parse(row.last_accessed_at) : 0,
      }
    })
    .filter((candidate) => candidate.id)
  if (!candidates.length) return null
  // Ưu tiên khóa đang học dở (chưa 100%), mới truy cập gần nhất; nếu đã xong hết thì lấy khóa truy cập gần nhất.
  const ongoing = candidates.filter((candidate) => candidate.progress < 100)
  const pool = ongoing.length ? ongoing : candidates
  const best = [...pool].sort((a, b) => (b.accessed || 0) - (a.accessed || 0))[0]
  return { id: best.id, title: best.title, description: best.description, progress: best.progress }
}
