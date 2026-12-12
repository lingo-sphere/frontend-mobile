import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import { readingText as rt } from '@/features/practice/lib/reading.text'
import { AppState } from 'react-native'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import { practiceKeys } from '@/features/practice/keys/practice.keys'
import { readingPracticeService } from '@/features/practice/services/reading.practice.service'
import { readSkillDraft, writeSkillDraft } from '@/features/practice/lib/skill.draft'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type {
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingSession,
  SubmitReadingAttemptPayload,
} from '@/features/practice/types/reading.practice'

interface Draft {
  answers: Record<string, string>
  revision: number
  pending?: SubmitReadingAttemptPayload
  submitted_elapsed_seconds?: number
  submitted_remaining_seconds?: number
}
const message = (error: unknown) =>
  error instanceof Error ? error.message : rt('Không kết nối được máy chủ')

export function useReadingSession(
  passage: ReadingPassage,
  session?: ReadingSession,
  initialResult?: ReadingAttemptResultEnhanced,
) {
  const userId = useAuthStore((state) => state.user?.user_id || state.user?.id)
  const queryClient = useQueryClient()
  const initial = initialResult || session?.result || null
  const [attemptResult, setAttemptResult] = useState(initial)
  const [isSubmitted, setIsSubmitted] = useState(Boolean(initial))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showResultModal, setShowResultModal] = useState(Boolean(initial))
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>(
    initial?.answers
      ? Object.fromEntries(
          initial.answers.map((a) => [a.question_id, a.user_answer]),
        )
      : session?.answers || {},
  )
  const [ready, setReady] = useState(!session || Boolean(initial))
  const [error, setError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [pending, setPending] = useState(false)
  const [deadline] = useState(
    () =>
      Date.now() +
      (session?.deadline_at
        ? Date.parse(session.deadline_at) - Date.parse(session.server_now)
        : Infinity),
  )
  const [remaining, setRemaining] = useState(() =>
    session?.deadline_at && !initial
      ? Math.max(
          0,
          Math.ceil(
            (Date.parse(session.deadline_at) - Date.parse(session.server_now)) /
              1000,
          ),
        )
      : 0,
  )
  const [startedAt] = useState(() => Date.now() - (session ? Math.max(0, Date.parse(session.server_now) - Date.parse(session.started_at)) : 0))
  const [elapsedSeconds, setElapsedSeconds] = useState(() => initial?.time_spent_seconds ?? Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
  const answersRef = useRef(session?.answers || {})
  const revisionRef = useRef(session?.revision || 0)
  const pendingRef = useRef<SubmitReadingAttemptPayload | undefined>(undefined)
  const frozenRef = useRef(Boolean(initial))
  const submittedClockRef = useRef<{ elapsed: number; remaining: number } | undefined>(undefined)
  const submittingRef = useRef(false)
  const dirtyRef = useRef(false)
  const completedRef = useRef(Boolean(initial))
  const localFailed = useRef(false)
  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const localQueueRef = useRef<Promise<unknown>>(Promise.resolve())
  const debounceRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  )
  const key = `reading:${userId}:${session?.session_id}`

  const persist = useCallback(() => {
    if (completedRef.current) return Promise.resolve()
    const value: Draft = {
      answers: answersRef.current,
      revision: revisionRef.current,
      pending: pendingRef.current,
      submitted_elapsed_seconds: submittedClockRef.current?.elapsed,
      submitted_remaining_seconds: submittedClockRef.current?.remaining,
    }
    localQueueRef.current = localQueueRef.current
      .catch(() => {})
      .then(async () => {
        await writeSkillDraft(key, value)
        localFailed.current = false
      })
      .catch(() => {
        localFailed.current = true
        setSaveError(
          rt('Chưa lưu được trên thiết bị. Hãy giữ trang mở đến khi đồng bộ xong.'),
        )
      })
    return localQueueRef.current
  }, [key])
  const save = useCallback(() => {
    queueRef.current = queueRef.current
      .catch(() => {})
      .then(async () => {
        if (
          !session ||
          !dirtyRef.current ||
          frozenRef.current ||
          Date.now() >= deadline
        )
          return
        const answers = answersRef.current
        const result = await readingPracticeService.saveDraft(
          session.session_id,
          { expected_revision: revisionRef.current, answers },
        )
        revisionRef.current = result.revision
        if (answers === answersRef.current) dirtyRef.current = false
        setSaveError('')
        await persist()
      })
      .catch((error) => {
        setSaveError(
          rt('Chưa đồng bộ bản nháp: {{reason}}. Đáp án vẫn được giữ trên thiết bị.', { reason: message(error) }),
        )
      })
    return queueRef.current.then(() => !dirtyRef.current && !localFailed.current)
  }, [session, deadline, persist])

  useEffect(() => {
    if (!session || initial) return
    let active = true
    readSkillDraft<Draft>(key)
      .then((local) => {
        if (!active) return
        if (local && local.revision >= session.revision) {
          answersRef.current = local.answers
          revisionRef.current = local.revision
          pendingRef.current = local.pending
          frozenRef.current = Boolean(local.pending)
          setUserAnswers(local.answers)
          setPending(Boolean(local.pending))
          dirtyRef.current = !local.pending
          if (local.pending) {
            const elapsed = local.submitted_elapsed_seconds ?? 0
            const remaining = local.submitted_remaining_seconds ?? 0
            submittedClockRef.current = { elapsed, remaining }
            setElapsedSeconds(elapsed); setRemaining(remaining)
          }
          if (local.pending)
            setError(
              rt('Bản nộp trước chưa nhận được kết quả. Hãy thử gửi lại cùng lượt.'),
            )
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) {
          setReady(true)
          if (dirtyRef.current) void save()
        }
      })
    return () => {
      active = false
    }
  }, [key, session, initial, save])

  useEffect(() => {
    if (!session || !ready || isSubmitted || isSubmitting || pending || frozenRef.current) return
    const timer = setInterval(
      () => {
        if (frozenRef.current) return
        setRemaining(Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0)
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAt) / 1000)))
      },
      1000,
    )
    return () => clearInterval(timer)
  }, [session, deadline, startedAt, ready, isSubmitted, isSubmitting, pending])
  useEffect(() => {
    const listener = AppState.addEventListener('change', (status) => {
      if (status !== 'active') {
        void persist()
        void save()
      }
    })
    return () => {
      listener.remove()
      if (debounceRef.current) clearTimeout(debounceRef.current)
      void persist()
    }
  }, [persist, save])

  const select = useCallback(
    (id: string, answer: string) => {
      if (!session || frozenRef.current || Date.now() >= deadline || !ready)
        return
      answersRef.current = { ...answersRef.current, [id]: answer }
      dirtyRef.current = true
      setUserAnswers(answersRef.current)
      void persist()
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        void save()
      }, 250)
    },
    [session, deadline, ready, save, persist],
  )

  const submit = useCallback(async () => {
    if (!session || !ready || submittingRef.current || isSubmitted) return
    submittedClockRef.current ??= {
      elapsed: Math.max(0, Math.floor((Date.now() - startedAt) / 1000)),
      remaining: Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000)) : 0,
    }
    setElapsedSeconds(submittedClockRef.current.elapsed); setRemaining(submittedClockRef.current.remaining)
    submittingRef.current = true
    frozenRef.current = true
    setIsSubmitting(true)
    setError('')
    if (debounceRef.current) clearTimeout(debounceRef.current)
    try {
      await queueRef.current
      pendingRef.current ??= {
        passage_id: passage._id,
        session_id: session.session_id,
        expected_revision: revisionRef.current,
        answers: (passage.questions || []).map((q) => ({
          question_id: q._id || q.id || '',
          user_answer: answersRef.current[q._id || q.id || ''] || '',
          time_spent_seconds: 0,
        })),
      }
      await persist()
      const result = await readingPracticeService.submitAttempt(
        pendingRef.current,
      )
      completedRef.current = true
      setAttemptResult(result)
      for (const queryKey of [
        progressKeys.all,
        ['user', 'gamification'],
        ['user', 'daily-activities'],
        ['user', 'daily-goals'],
        ['user', 'achievements'],
        practiceKeys.mistakes(),
        ['reading-history'],
        ['reading-active'],
      ]) {
        void queryClient.invalidateQueries({ queryKey })
      }
      refreshAfterActivity(queryClient)
      setIsSubmitted(true)
      setShowResultModal(true)
      setPending(false)
      dirtyRef.current = false
      pendingRef.current = undefined
      if (result.answers) {
        answersRef.current = Object.fromEntries(
          result.answers.map((a) => [a.question_id, a.user_answer]),
        )
        setUserAnswers(answersRef.current)
      }
      await localQueueRef.current
      await writeSkillDraft(key, undefined).catch(() => {})
    } catch (error) {
      setPending(true)
      setError(
        rt('Chưa nhận được kết quả: {{reason}}. Thử nộp lại sẽ không tạo thêm lượt.', { reason: message(error) }),
      )
      void persist()
    } finally {
      submittingRef.current = false
      setIsSubmitting(false)
    }
  }, [session, ready, isSubmitted, passage, persist, key, startedAt, deadline, queryClient])
  useEffect(() => {
    if (session?.deadline_at && ready && remaining === 0 && !pending && !isSubmitted)
      void submit()
  }, [session, ready, remaining, pending, isSubmitted, submit])

  const loadSaved = async () => {
    if (!session || completedRef.current) return
    if (debounceRef.current) clearTimeout(debounceRef.current)
    const fresh = await readingPracticeService.getSession(session.session_id)
    answersRef.current = fresh.answers || {}
    revisionRef.current = fresh.revision || 0
    pendingRef.current = undefined
    frozenRef.current = false
    dirtyRef.current = false
    setUserAnswers(answersRef.current)
    setPending(false)
    setError('')
    setSaveError('')
    await writeSkillDraft(key, {
      answers: answersRef.current,
      revision: revisionRef.current,
      pending: undefined,
    }).catch(() => {})
  }
  const exit = async () => {
    await persist()
    await save()
    if (!completedRef.current && localFailed.current)
      throw new Error(rt('Chưa lưu được bản nộp trên thiết bị.'))
    if (dirtyRef.current && !frozenRef.current && Date.now() < deadline)
      throw new Error(rt('Chưa đồng bộ được tiến độ. Hãy thử lại trước khi thoát.'))
  }
  return {
    exit,
    remaining,
    elapsedTime:
      attemptResult?.time_spent_seconds ??
      elapsedSeconds,
    userAnswers,
    select,
    submit,
    save,
    loadSaved,
    persist,
    ready,
    pending,
    error,
    saveError,
    isSubmitted,
    isSubmitting,
    attemptResult,
    showResultModal,
    setShowResultModal,
  }
}
