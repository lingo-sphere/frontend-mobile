// Điều kiện mở bài kiểm tra theo chương và bài cuối khóa, cùng quy tắc với Web (`course.sidebar.content.tsx`).
export interface CourseChapterLockState {
  is_locked: boolean
  locked_module_id?: string
  locked_chapter_order?: number
  retest_module_id?: string
  retest_chapter_order?: number
  violation_count?: number
  locked_at?: string
  reason?: string
}

export interface ModuleProgressLike {
  module_id?: unknown
  order_index?: unknown
  challenge_score?: number | null
  post_mini_score?: number | null
  challenge_taken?: boolean
  is_passed_by_challenge?: boolean
  is_locked_by_reminder?: boolean
  status?: string
  next_chapter_unlocked_at?: string | Date
  attempts?: Array<{
    attempt_id?: string
    test_type?: string
    score?: number
    correct_count?: number
    total_questions?: number
    is_passed?: boolean
    submitted_at?: string
  }>
}

export interface ChapterLike {
  _id?: string
  id?: string
  order_index?: number
  challenge_passing_score?: number
  post_mini_passing_score?: number
  challengeTest?: { passingScore?: number; questionsCount?: number }
  challenge_questions?: unknown[]
  lessons?: Array<{ _id?: string; id?: string }>
}

const idOf = (chapter: ChapterLike) => String(chapter._id ?? chapter.id ?? '')

export function findModuleProgress(
  chapter: ChapterLike,
  index: number,
  progress: ModuleProgressLike[],
): ModuleProgressLike | undefined {
  const order = Number(chapter.order_index ?? index + 1)
  return progress.find(
    (row) =>
      String(row.module_id) === idOf(chapter) ||
      Number(row.order_index) === order ||
      Number(row.order_index) === index + 1,
  )
}

export function isChapterPassed(
  chapter: ChapterLike,
  index: number,
  progress: ModuleProgressLike[],
  completedLessonIds: ReadonlySet<string> = new Set(),
): boolean {
  const row = findModuleProgress(chapter, index, progress)
  const passingScore = chapter.challengeTest?.passingScore || chapter.challenge_passing_score || 80
  const score = Number(row?.challenge_score ?? row?.post_mini_score ?? 0)
  const questionCount = Number(
    chapter.challengeTest?.questionsCount || chapter.challenge_questions?.length || 0,
  )
  const lessons = chapter.lessons || []
  const allLessonsDone =
    lessons.length > 0 &&
    lessons.every((lesson) => completedLessonIds.has(String(lesson._id ?? lesson.id ?? '')))
  return Boolean(
    row?.is_passed_by_challenge ||
      row?.status === 'COMPLETED' ||
      row?.status === 'SKIPPED_BY_CHALLENGE' ||
      (row?.challenge_taken && score >= passingScore) ||
      (questionCount === 0 && allLessonsDone),
  )
}

export function isChapterLockedByReminder(
  chapter: ChapterLike | undefined,
  index: number,
  progress: ModuleProgressLike[] | null | undefined,
  lockState?: CourseChapterLockState | null,
): boolean {
  if (!chapter) return false
  const row = progress ? findModuleProgress(chapter, index, progress) : undefined
  if (row?.is_locked_by_reminder) return true
  if (!lockState?.is_locked) return false
  const chapterId = idOf(chapter)
  const order = Number(chapter.order_index ?? index + 1)
  return Boolean(
    (lockState.locked_module_id && String(lockState.locked_module_id) === chapterId) ||
      (typeof lockState.locked_chapter_order === 'number' && lockState.locked_chapter_order === order),
  )
}

/** Chương N chỉ mở khi chương N-1 đã đạt và không bị khóa nhắc học (bỏ qua nếu chưa có dữ liệu tiến độ). */
export function isChapterLocked(
  chapters: ChapterLike[],
  index: number,
  progress: ModuleProgressLike[] | null | undefined,
  isEnrolled: boolean,
  completedLessonIds: ReadonlySet<string> = new Set(),
  lockState?: CourseChapterLockState | null,
): boolean {
  if (!isEnrolled) return false
  if (isChapterLockedByReminder(chapters[index], index, progress, lockState)) return true
  if (index <= 0 || !progress) return false
  const current = findModuleProgress(chapters[index], index, progress)
  const previous = findModuleProgress(chapters[index - 1], index - 1, progress)
  if (['IN_PROGRESS', 'COMPLETED', 'SKIPPED_BY_CHALLENGE'].includes(current?.status || '')) return false
  if (previous?.next_chapter_unlocked_at && Number.isFinite(new Date(previous.next_chapter_unlocked_at).getTime())) return false
  return !isChapterPassed(chapters[index - 1], index - 1, progress, completedLessonIds)
}

export function allChaptersPassed(
  chapters: ChapterLike[],
  progress: ModuleProgressLike[] | null | undefined,
  completedLessonIds: ReadonlySet<string> = new Set(),
): boolean {
  if (!progress || chapters.length === 0) return false
  return chapters.every((chapter, index) => isChapterPassed(chapter, index, progress, completedLessonIds))
}

export function isFinalTestUnlocked(input: {
  isEnrolled: boolean
  chapters: ChapterLike[]
  progress: ModuleProgressLike[] | null | undefined
  finalTestScore?: number | null
  finalTestAttempts?: unknown[]
  completedLessonIds?: ReadonlySet<string>
}): boolean {
  if (!input.isEnrolled) return false
  // Chưa tải được tiến độ thì không chặn: backend vẫn kiểm tra ghi danh khi mở phiên.
  if (!input.progress) return true
  const hasCompleted =
    (typeof input.finalTestScore === 'number' && input.finalTestScore > 0) ||
    (Array.isArray(input.finalTestAttempts) && input.finalTestAttempts.length > 0)
  return (
    hasCompleted || allChaptersPassed(input.chapters, input.progress, input.completedLessonIds)
  )
}

export interface ChapterTestStatus {
  taken: boolean
  bestScore: number | null
  attemptCount: number
  passed: boolean
  passingScore: number
}

/** Trạng thái bài kiểm tra chương (đã làm chưa, điểm cao nhất, đạt hay chưa) để hiển thị trên giáo trình. */
export function getChapterTestStatus(
  chapter: ChapterLike,
  index: number,
  progress: ModuleProgressLike[] | null | undefined,
  testType: 'challenge' | 'post-mini',
): ChapterTestStatus {
  const passingScore =
    testType === 'challenge'
      ? chapter.challengeTest?.passingScore || chapter.challenge_passing_score || 80
      : chapter.post_mini_passing_score ?? 60
  const row = progress ? findModuleProgress(chapter, index, progress) : undefined
  const attempts = (row?.attempts || []).filter((a) => a.test_type === testType)
  const attemptScores = attempts
    .map((a) => (typeof a.score === 'number' ? a.score : null))
    .filter((v): v is number => v !== null)
  const storedScore = testType === 'challenge' ? row?.challenge_score : row?.post_mini_score
  const storedTaken =
    testType === 'challenge'
      ? Boolean(row?.challenge_taken)
      : typeof storedScore === 'number' && storedScore > 0
  const taken = attempts.length > 0 || storedTaken
  const scores = [...attemptScores, ...(taken && typeof storedScore === 'number' ? [storedScore] : [])]
  const bestScore = taken && scores.length > 0 ? Math.max(...scores) : null
  const passed =
    attempts.some((a) => a.is_passed === true) ||
    (testType === 'challenge' && Boolean(row?.is_passed_by_challenge)) ||
    (bestScore !== null && bestScore >= passingScore)
  return { taken, bestScore, attemptCount: attempts.length, passed, passingScore }
}
