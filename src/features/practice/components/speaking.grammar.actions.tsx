// Thao tác ngữ pháp trên lỗi Speaking: xem chủ điểm, đọc lý thuyết và luyện chủ điểm (đồng bộ với Web).
import { useRef, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { randomUUID } from 'expo-crypto'
import { ArrowRight, BookOpen } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  speakingGrammarService,
  type SpeakingGrammarIssue,
} from '@/features/practice/services/speaking.grammar.service'

const normalized = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .match(/[a-z0-9]+(?:'[a-z]+)?/g)
    ?.join(' ') || ''

function unavailableMessage(
  vi: boolean,
  valid: boolean,
  isError: boolean,
  match?: SpeakingGrammarIssue,
): string | null {
  if (!valid)
    return vi
      ? 'Bản đánh giá này chưa có đủ nguồn để nối bài luyện.'
      : 'This assessment has insufficient source evidence to link practice.'
  if (isError)
    return vi ? 'Chưa tải được liên kết bài luyện.' : 'Could not load practice links.'
  if (!match || match.availability === 'UNVERIFIED')
    return vi
      ? 'Chưa đủ minh chứng nhận dạng để tự chọn bài luyện; hãy nghe và nói lại.'
      : 'Speech evidence is insufficient to select practice automatically; replay and record again.'
  switch (match.availability) {
    case 'UNMAPPED':
      return vi
        ? 'Chưa xác định chắc quy tắc cho câu này; hãy xem nhận xét và luyện nói lại.'
        : 'The rule cannot yet be identified reliably; review the feedback and record again.'
    case 'LOCKED':
      return vi
        ? 'Bài luyện ở cấp độ chưa mở khóa. Bạn vẫn có thể đọc lý thuyết.'
        : 'This practice level is locked. You can still read the theory.'
    case 'INSUFFICIENT_QUESTIONS':
      return vi
        ? 'Chủ điểm hiện chưa đủ 10 câu đã xuất bản.'
        : 'This topic currently has fewer than 10 published questions.'
    case 'READY':
      return null
    default:
      return vi ? 'Nội dung hoặc liên kết đang được cập nhật.' : 'The content or its link is being updated.'
  }
}

/** Một truy vấn được dùng chung cho mọi lỗi thuộc cùng một lượt nói. */
export function SpeakingGrammarActions({
  kind = 'SPEAKING',
  attemptId,
  issue,
}: {
  kind?: 'SPEAKING' | 'WRITING'
  attemptId?: string
  issue: { turn_number?: number; category: string; original: string; corrected: string }
}) {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const userId = useAuthStore((s) => s.user?.user_id)
  const client = useQueryClient()
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const guard = useRef(false)
  const key = useRef<{ source: string; value: string } | null>(null)
  const valid = Boolean(attemptId && /^[a-f\d]{24}$/i.test(attemptId))

  const query = useQuery({
    queryKey: [kind === 'WRITING' ? 'writing-grammar' : 'speaking-grammar', userId, attemptId],
    queryFn: () => speakingGrammarService.source(attemptId!, kind),
    enabled: Boolean(userId && valid),
    staleTime: 30_000,
    retry: 1,
  })

  if (!userId) return null

  const match = query.data?.issues.find(
    (item) =>
      item.turn_number === (issue.turn_number ?? 0) &&
      item.category === issue.category &&
      normalized(item.original) === normalized(issue.original) &&
      normalized(item.corrected) === normalized(issue.corrected),
  )
  const message = valid && query.isPending ? null : unavailableMessage(vi, valid, query.isError, match)

  async function start() {
    if (!attemptId || match?.availability !== 'READY' || guard.current) return
    guard.current = true
    setStarting(true)
    setError('')
    const sourceKey = `${kind}:${userId}:${attemptId}:${match.issue_id}`
    if (key.current?.source !== sourceKey) key.current = { source: sourceKey, value: randomUUID() }
    try {
      const session = await speakingGrammarService.start(attemptId, match.issue_id, key.current.value, kind)
      client.setQueryData(['grammar-session', userId, session.session_id], session)
      router.push(`/practice/grammar?session=${encodeURIComponent(session.session_id)}` as Href)
    } catch (e) {
      setError(
        e instanceof Error ? e.message : vi ? 'Chưa mở được bài luyện.' : 'Could not open practice.',
      )
      void query.refetch()
    } finally {
      guard.current = false
      setStarting(false)
    }
  }

  if (valid && query.isPending)
    return (
      <Text className="text-xs text-textSecondary">
        {vi ? 'Đang đối chiếu chủ điểm ngữ pháp…' : 'Matching grammar topics…'}
      </Text>
    )

  const theorySlug = match?.theory_available ? match.target?.theory_slug : null

  return (
    <View className="gap-2 rounded-xl border border-primary/20 bg-primarySoft p-3">
      {match?.topic ? (
        <Text className="text-xs font-bold text-textPrimary">
          {(vi ? match.topic.name_vi || match.topic.name_en : match.topic.name_en)} · {match.topic.cefr_level}
        </Text>
      ) : null}
      {message ? (
        <Text
          className={`text-xs ${
            match?.availability === 'LOCKED' ? 'text-warning font-semibold' : 'text-textSecondary'
          }`}
        >
          {message}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap gap-2">
        {theorySlug ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() =>
              router.push(
                `/practice/grammar-theory?slug=${encodeURIComponent(theorySlug)}${kind === 'WRITING' ? '&writing_submission=' : '&speaking_attempt='}${encodeURIComponent(attemptId || '')}${kind === 'WRITING' ? '&writing_issue=' : '&speaking_issue='}${encodeURIComponent(match?.issue_id || '')}` as Href,
              )
            }
            className="flex-row items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface"
          >
            <BookOpen size={14} color={colors.primary} />
            <Text className="text-xs font-bold text-primary">{vi ? 'Xem lý thuyết' : 'Read theory'}</Text>
          </TouchableOpacity>
        ) : null}
        {match?.topic ? (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={match.availability !== 'READY' || starting}
            onPress={() => void start()}
            className={`flex-row items-center gap-1.5 px-3 py-2 rounded-lg bg-primary ${
              match.availability !== 'READY' || starting ? 'opacity-50' : ''
            }`}
          >
            <Text className="text-xs font-bold text-primaryForeground">
              {starting
                ? vi
                  ? 'Đang mở…'
                  : 'Opening…'
                : vi
                  ? 'Luyện chủ điểm · 10 câu'
                  : 'Practice topic · 10 questions'}
            </Text>
            <ArrowRight size={14} color={colors.primaryForeground} />
          </TouchableOpacity>
        ) : null}
        {query.isError ? (
          <TouchableOpacity
            onPress={() => void query.refetch()}
            className="px-3 py-2 rounded-lg border border-border"
          >
            <Text className="text-xs font-bold text-primary">{vi ? 'Thử lại' : 'Retry'}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? (
        <Text accessibilityRole="alert" className="text-xs text-error">
          {error}
        </Text>
      ) : null}
    </View>
  )
}
