export const PRACTICE_FOREGROUND_GRADING_MS = 60_000
export const SPEAKING_FOREGROUND_GRADING_MS = 240_000

type GradeResponse = Record<string, unknown>
const isPending = (value: GradeResponse) =>
  ['PENDING', 'PROCESSING'].includes(String(value.status))

/** Wait only for the saved submission's result. Timeout never resubmits or cancels grading. */
export async function waitForPracticeGrade(
  saved: GradeResponse,
  poll: () => Promise<GradeResponse>,
  timeoutMs = PRACTICE_FOREGROUND_GRADING_MS,
  options: { intervalMs?: number; onProgress?: (value: GradeResponse) => void } = {},
): Promise<GradeResponse> {
  if (!isPending(saved)) return saved
  let stopped = false
  let latest = saved
  let attempts = 0
  let deadlineTimer: ReturnType<typeof setTimeout> | undefined
  let delayTimer: ReturnType<typeof setTimeout> | undefined
  let releaseDelay: (() => void) | undefined
  const deadline = new Promise<GradeResponse>((resolve) => {
    deadlineTimer = setTimeout(() => {
      stopped = true
      resolve(latest)
    }, timeoutMs)
  })
  const observe = async () => {
    while (!stopped) {
      try {
        const value = await poll()
        if (stopped) break
        options.onProgress?.(value)
        const result = (value.attempt || value) as GradeResponse
        if (
          value.status === 'FAILED' ||
          (result._id && Number.isFinite(result.overall_score))
        )
          return value
        if (isPending(value)) latest = { ...value, request_id: saved.request_id }
      } catch {
        // Input is already persisted. Transient polling failures do not unlock or resubmit it.
      }
      if (stopped) break
      attempts += 1
      const intervalMs = options.intervalMs ?? (attempts <= 8 ? 800 : 1500)
      await new Promise<void>((resolve) => {
        releaseDelay = resolve
        delayTimer = setTimeout(resolve, intervalMs)
      })
    }
    return latest
  }
  try {
    return await Promise.race([observe(), deadline])
  } finally {
    stopped = true
    if (deadlineTimer) clearTimeout(deadlineTimer)
    if (delayTimer) clearTimeout(delayTimer)
    releaseDelay?.()
  }
}
