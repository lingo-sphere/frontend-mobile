import { api } from '@/services/api.client'
import type { GrammarSession } from '@/features/practice/types/grammar.practice'

export type RemediationKind = 'SPEAKING' | 'WRITING'

export interface SpeakingGrammarIssue {
  issue_id: string
  turn_number: number
  original: string
  corrected: string
  category: string
  explanation: string
  mapping_status: 'MATCHED' | 'UNMAPPED' | 'UNVERIFIED'
  target: {
    rule_code: string
    topic_code: string
    theory_slug: string | null
    practice_scope: 'TOPIC'
  } | null
  topic: {
    _id: string
    code: string
    name_en: string
    name_vi?: string
    cefr_level: string
    total_questions: number
    is_unlocked: boolean
  } | null
  theory_available: boolean
  availability:
    | 'READY'
    | 'LOCKED'
    | 'CONTENT_UNAVAILABLE'
    | 'THEORY_UNAVAILABLE'
    | 'INSUFFICIENT_QUESTIONS'
    | 'UNMAPPED'
    | 'UNVERIFIED'
}

export interface SpeakingGrammarRemediation {
  attempt_id: string
  exercise_id: string
  exercise_title: string
  recorded_at: string
  mapping_version: string
  vocabulary_targets?: Array<{ index: number; word: string; original: string; corrected: string }>
  issues: SpeakingGrammarIssue[]
}

const base = (kind: RemediationKind) =>
  kind === 'WRITING' ? 'writing/submissions' : 'speaking/attempts'

/** Nối lỗi ngữ pháp của bài Speaking/Writing với chủ điểm Grammar để học lý thuyết và luyện tập. */
export const speakingGrammarService = {
  source(attemptId: string, kind: RemediationKind = 'SPEAKING') {
    return api.get<SpeakingGrammarRemediation>(
      `/practice/${base(kind)}/${encodeURIComponent(attemptId)}/grammar-remediation`,
    )
  },
  start(attemptId: string, issueId: string, sessionKey: string, kind: RemediationKind = 'SPEAKING') {
    return api.post<GrammarSession>(
      `/practice/${base(kind)}/${encodeURIComponent(attemptId)}/grammar-remediation/${encodeURIComponent(issueId)}/sessions`,
      { session_key: sessionKey },
    )
  },
}
