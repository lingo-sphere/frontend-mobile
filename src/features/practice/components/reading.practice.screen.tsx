import { SafeAreaView } from 'react-native-safe-area-context'
import { useEffect, useRef, useState } from 'react'
import { Text } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { randomUUID } from 'expo-crypto'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { readingPracticeService as service } from '@/features/practice/services/reading.practice.service'
import type {
  ReadingAttemptResultEnhanced,
  ReadingPassage,
  ReadingType,
  TimerPresetMode,
} from '@/features/practice/types/reading.practice'
import {
  Action,
  DifficultyFilter,
  Loading,
  Notice,
  Pages,
  Panel,
  PracticeScreen,
  Tabs,
  failureText,
} from '@/features/practice/components/practice.ui'
import type { PracticeDifficulty } from '@/features/practice/lib/practice.difficulty'
import { ContextFilter } from '@/features/practice/components/context.filter'
import { ReadingPassageCard } from '@/features/practice/components/reading.passage.card'
import { ReadingWorkspace } from '@/features/practice/components/reading.workspace'
import { ReadingResultModal } from '@/features/practice/components/reading.result.modal'
import { ReadingTimeModeModal } from '@/features/practice/components/reading.time.mode.modal'

const kinds = [
  { key: 'PART_6', label: 'TOEIC Part 6' },
  { key: 'PART_7', label: 'TOEIC Part 7' },
  { key: 'REAL_WORLD_TASK', label: 'Real-World Task' },
  { key: 'INFO_MATCHING', label: 'Information Matching' },
]
export default function ReadingPracticeScreen() {
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient()
  const params = useLocalSearchParams<{ session?: string; attempt?: string; context_id?: string }>()
  const [tab, setTab] = useState('list'),
    [kind, setKind] = useState<ReadingType>('PART_7'),
    [page, setPage] = useState(1),
    [context, setContext] = useState(typeof params.context_id === 'string' ? params.context_id : ''),
    [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all')
  useEffect(() => {
    if (typeof params.context_id === 'string' && params.context_id) {
      setContext(params.context_id)
      setPage(1)
    }
  }, [params.context_id])
  const [pending, setPending] = useState<ReadingPassage | null>(null),
    [result, setResult] = useState<ReadingAttemptResultEnhanced | null>(null),
    [starting, setStarting] = useState(false),
    [error, setError] = useState('')
  const keys = useRef<Record<string, string>>({}),
    startLock = useRef(false)
  const catalog = useQuery({
    queryKey: ['reading-catalog', kind, page, context, difficulty],
    enabled: !params.session && !params.attempt && tab === 'list',
    queryFn: () =>
      service.getPassages({
        reading_type: kind,
        page,
        limit: 9,
        context_id: context || undefined,
        ...(difficulty === 'all' ? {} : { difficulty_level: difficulty }),
      }),
  })
  const active = useQuery({
    queryKey: ['reading-active', owner],
    enabled: !!owner && !params.session && tab === 'list',
    queryFn: () => service.activeSessions(),
  })
  const history = useQuery({
    queryKey: ['reading-history', owner, page],
    enabled: !!owner && tab === 'history' && !params.attempt,
    queryFn: () => service.getAttemptHistory(undefined, { page, limit: 20 }),
  })
  const session = useQuery({
    queryKey: ['reading-session', owner, params.session],
    enabled: !!owner && !!params.session,
    queryFn: () => service.getSession(params.session!),
  })
  const attempt = useQuery({
    queryKey: ['reading-attempt', owner, params.attempt],
    enabled: !!owner && !!params.attempt,
    queryFn: () => service.reviewAttempt(params.attempt!),
  })
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['reading-history'] })
    void client.invalidateQueries({ queryKey: ['reading-active'] })
    void client.invalidateQueries({ queryKey: ['practice'] })
  }
  const back = () => {
    setResult(null)
    router.setParams({ session: undefined, attempt: undefined })
    refresh()
  }
  async function start(mode: TimerPresetMode) {
    if (!pending || startLock.current) return
    startLock.current = true
    setStarting(true)
    setError('')
    const key = pending._id + ':' + mode
    keys.current[key] ||= randomUUID()
    try {
      const row = await service.startSession({
        passage_id: pending._id,
        session_key: keys.current[key],
        time_mode: mode,
      })
      client.setQueryData(['reading-session', owner, row.session_id], row)
      delete keys.current[key]
      setPending(null)
      router.setParams({ session: row.session_id })
    } catch (e) {
      setError(failureText(e))
      setPending(null)
    } finally {
      startLock.current = false
      setStarting(false)
    }
  }
  if (params.session) {
    if (session.isPending) return <Loading />
    if (session.error || !session.data)
      return (
        <PracticeScreen title="Phiên Reading">
          <Notice
            error={failureText(session.error)}
            onRetry={() => void session.refetch()}
          />
          <Action label="Về danh sách" onPress={back} />
        </PracticeScreen>
      )
    return (
      <SafeAreaView className="flex-1 bg-background">
        <ReadingWorkspace
          key={session.data.session_id}
          passage={session.data.passage}
          session={session.data}
          timeLimitSeconds={session.data.time_limit_seconds}
          onBack={back}
          onFinish={(value) => {
            setResult(value)
            refresh()
          }}
        />
        <ReadingResultModal
          visible={!!result}
          result={result}
          passage={session.data.passage}
          onClose={back}
          onRetry={back}
        />
      </SafeAreaView>
    )
  }
  if (params.attempt) {
    return (
      <PracticeScreen title="Kết quả Reading">
        {attempt.isPending ? (
          <Loading />
        ) : attempt.error ? (
          <Notice
            error={failureText(attempt.error)}
            onRetry={() => void attempt.refetch()}
          />
        ) : attempt.data ? (
          <>
            <Panel>
              <Text className="font-bold text-textPrimary">
                {attempt.data.passage.title_vi || attempt.data.passage.title}
              </Text>
              <Text className="text-textSecondary">
                {attempt.data.passage.content}
              </Text>
            </Panel>
            <ReadingResultModal
              visible
              result={attempt.data.result}
              passage={attempt.data.passage}
              onClose={back}
              onRetry={back}
            />
          </>
        ) : null}
        <Action label="Về lịch sử" onPress={back} />
      </PracticeScreen>
    )
  }
  return (
    <PracticeScreen
      title="Luyện đọc Reading"
      description="Luyện đọc theo dạng bài, lưu phiên đang làm và xem lại kết quả."
    >
      <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value)
          setPage(1)
        }}
        items={[
          { key: 'list', label: 'Danh sách bài đọc' },
          { key: 'history', label: 'Lịch sử làm bài' },
        ]}
      />
      {error ? <Notice error={error} /> : null}
      {tab === 'history' ? (
        <>
          {!owner ? (
            <Notice error="Hãy đăng nhập để xem lịch sử." />
          ) : history.isPending ? (
            <Loading />
          ) : history.error ? (
            <Notice
              error={failureText(history.error)}
              onRetry={() => void history.refetch()}
            />
          ) : history.data?.length ? (
            history.data.map((row) => (
              <Panel key={row._id}>
                <Text className="font-bold text-textPrimary">
                  {(row as typeof row & { passage_title?: string })
                    .passage_title || 'Bài Reading đã lưu'}
                </Text>
                <Text className="text-textSecondary">
                  {row.score_percent}% · {row.correct_count}/
                  {row.total_questions} câu đúng ·{' '}
                  {new Date(row.completed_at).toLocaleString('vi-VN')}
                </Text>
                <Action
                  label="Xem kết quả"
                  secondary
                  onPress={() => router.setParams({ attempt: row._id })}
                />
              </Panel>
            ))
          ) : (
            <Text className="text-textSecondary">Chưa có lịch sử làm bài.</Text>
          )}
          <Pages
            page={page}
            totalPages={page + ((history.data?.length || 0) === 20 ? 1 : 0)}
            onChange={setPage}
          />
        </>
      ) : (
        <>
          {active.error ? (
            <Notice
              error="Chưa tải được phiên đang làm."
              onRetry={() => void active.refetch()}
            />
          ) : active.data?.length ? (
            <Panel>
              <Text className="font-bold text-textPrimary">
                Tiếp tục phiên đang làm
              </Text>
              {active.data.map((row) => (
                <Action
                  key={row.session_id}
                  label={row.passage_title}
                  secondary
                  onPress={() => router.setParams({ session: row.session_id })}
                />
              ))}
            </Panel>
          ) : null}
          <Tabs
            value={kind}
            items={kinds}
            onChange={(value) => {
              setKind(value as ReadingType)
              setPage(1)
            }}
          />
          <ContextFilter
            domain="READING"
            value={context}
            onChange={(value) => {
              setContext(value)
              setPage(1)
            }}
          />
          <DifficultyFilter
            value={difficulty}
            onChange={(value) => {
              setDifficulty(value)
              setPage(1)
            }}
          />
          {catalog.isPending ? (
            <Loading />
          ) : catalog.error ? (
            <Notice
              error={failureText(catalog.error)}
              onRetry={() => void catalog.refetch()}
            />
          ) : catalog.data?.passages.length ? (
            catalog.data.passages.map((row) => (
              <ReadingPassageCard
                key={row._id}
                passage={row}
                onStartPractice={() => setPending(row)}
              />
            ))
          ) : (
            <Text className="text-textSecondary">Không có bài phù hợp.</Text>
          )}
          {!!catalog.data && (
            <Pages
              page={page}
              totalPages={catalog.data.pagination.total_pages}
              total={catalog.data.pagination.total}
              size={9}
              onChange={setPage}
            />
          )}
        </>
      )}
      <ReadingTimeModeModal
        visible={!!pending && !starting}
        questionCount={
          pending?.question_count || pending?.questions?.length || 0
        }
        onSelect={(mode) => void start(mode)}
        onCancel={() => setPending(null)}
      />
      {!!starting && <Loading />}
    </PracticeScreen>
  )
}
