import { useEffect, useRef, useState } from 'react'
import { readingPracticeService as service } from '../services/reading.practice.service'
import type { AIReadingExplanation, ReadingAttemptResultEnhanced } from '../types/reading.practice'

export function useReadingExplanation(result: ReadingAttemptResultEnhanced | null | undefined, visible: boolean) {
  const [status, setStatus] = useState<'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null>(null)
  const [explanation, setExplanation] = useState<AIReadingExplanation | null>(null)
  const [canRetry, setCanRetry] = useState(false)
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)
  const generation = useRef(0)
  const retrying = useRef(false)
  useEffect(() => {
    const request = ++generation.current
    if (!visible || !result?.wrong_count) { setStatus(null); return }
    setExplanation(null)
    setError('')
    setCanRetry(false)
    setStatus(result.ai_explanation_status || 'PENDING')
    let timer: ReturnType<typeof setTimeout>
    let failures = 0
    const poll = async () => {
      try {
        const next = await service.getAIExplanation(result.attempt_id)
        if (generation.current !== request) return
        failures = 0
        setStatus(next.status)
        setExplanation(next.explanation || null)
        setCanRetry(next.can_retry === true)
        setError('')
        if (next.status === 'PENDING' || next.status === 'PROCESSING') timer = setTimeout(poll, Math.max(1000, (next.retry_after_seconds || 5) * 1000))
      } catch (failure) {
        if (generation.current !== request) return
        if (++failures < 3) timer = setTimeout(poll, 5000)
        else setError(failure instanceof Error ? failure.message : 'Could not load AI feedback')
      }
    }
    void poll()
    return () => { generation.current++; clearTimeout(timer) }
  }, [result?.attempt_id, result?.wrong_count, result?.ai_explanation_status, visible, version])
  const retry = async () => {
    if (!result || retrying.current) return
    retrying.current = true
    const request = generation.current
    try {
      // A network read failure does not justify creating a new AI job.
      if (status === 'FAILED' && canRetry) await service.retryAIExplanation(result.attempt_id)
      if (request === generation.current) setVersion(value => value + 1)
    } catch (failure) {
      if (request === generation.current) setError(failure instanceof Error ? failure.message : 'Could not retry AI feedback')
    } finally { retrying.current = false }
  }
  return { status, explanation, error, retry, canRetry: canRetry || Boolean(error), polling: (status === 'PENDING' || status === 'PROCESSING') && !error }
}
