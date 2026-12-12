/** A draft's default scores are not evidence that grading has finished. */
export function isSavedExamResultFinal(result: Record<string, unknown>) {
  const attempt = result.attempt && typeof result.attempt === 'object' ? result.attempt as Record<string, unknown> : result
  if (attempt.is_submitting || ['IN_PROGRESS', 'PENDING', 'PROCESSING'].includes(String(attempt.status || ''))) return false
  return ['SUBMITTED', 'EXPIRED', 'COMPLETED'].includes(String(attempt.status || '')) ||
    (!attempt.status && typeof attempt.total_scaled_score === 'number' && Number.isFinite(attempt.total_scaled_score))
}
