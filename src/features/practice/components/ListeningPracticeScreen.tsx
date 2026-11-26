import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { listeningPracticeService as catalog } from '../services/listening-practice.service'
import { listeningLifecycleService as service } from '../services/listening-lifecycle.service'
import { LISTENING_SUBTYPES } from '../lib/listening-catalog'
import type { ListeningKind } from '../types/listening-lifecycle'
import type { ListeningTabType } from '../types/listening-practice'
import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
  type PracticeDifficulty,
} from '../lib/practice-difficulty'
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
} from './PracticeUi'
import { ContextFilter } from './ContextFilter'
import { ListeningWorkspace } from './ListeningWorkspace'

const KINDS: { key: ListeningKind; label: string }[] = [
  { key: 'part1', label: 'Part 1: Tranh' },
  { key: 'part2', label: 'Part 2: Hỏi đáp' },
  { key: 'part3', label: 'Part 3: Hội thoại' },
  { key: 'part4', label: 'Part 4: Bài nói' },
  { key: 'dictation', label: 'Nghe chép chính tả' },
]
export default function ListeningPracticeScreen() {
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient(),
    params = useLocalSearchParams<{
      session?: string
      kind?: string
      exercise?: string
      setup?: string
      context_id?: string
    }>()
  const [tab, setTab] = useState('practice'),
    [kind, setKind] = useState<ListeningKind>('part1'),
    [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all'),
    [cefr, setCefr] = useState('all'),
    [subtype, setSubtype] = useState('all'),
    [context, setContext] = useState(typeof params.context_id === 'string' ? params.context_id : ''),
    [page, setPage] = useState(1),
    [historyPage, setHistoryPage] = useState(1)
  useEffect(() => {
    if (typeof params.context_id === 'string' && params.context_id) {
      setContext(params.context_id)
      setPage(1)
    }
  }, [params.context_id])
  const activeKind = KINDS.some((k) => k.key === params.kind)
    ? (params.kind as ListeningKind)
    : kind
  const webTab = (
    kind === 'dictation' ? 'DICTATION' : `PART_${kind.slice(-1)}`
  ) as ListeningTabType
  const filters = {
    context_id: context || undefined,
    difficulty: difficulty === 'all' ? undefined : difficulty,
    cefr_level: cefr === 'all' ? undefined : cefr,
    subtype: subtype === 'all' ? undefined : subtype,
  }
  const field = {
    part1: 'picture_type',
    part2: 'question_type',
    part3: 'conversation_type',
    part4: 'talk_type',
    dictation: 'subtype',
  }[kind]
  const queryParams = {
    page,
    limit: 9,
    ...filters,
    ...(subtype !== 'all' ? { [field]: subtype } : {}),
  }
  const listing = useQuery({
    queryKey: ['listening-catalog', kind, queryParams],
    enabled: tab === 'practice' && !params.session && !params.setup,
    queryFn: () =>
      kind === 'part1'
        ? catalog.getPart1Questions(queryParams)
        : kind === 'part2'
          ? catalog.getPart2Questions(queryParams)
          : kind === 'part3'
            ? catalog.getPart3Conversations(queryParams)
            : kind === 'part4'
              ? catalog.getPart4Talks(queryParams)
              : catalog.getDictationExercises(queryParams),
  })
  const pending = useQuery({
    queryKey: ['listening-pending', owner],
    enabled: !!owner && !params.session && !params.setup,
    queryFn: service.pending,
  })
  const history = useQuery({
    queryKey: ['listening-history', owner, kind, historyPage],
    enabled: !!owner && tab === 'history' && !params.session && !params.setup,
    queryFn: () => service.history(historyPage, 20, kind),
  })
  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['listening-pending', owner] })
    void client.invalidateQueries({ queryKey: ['listening-history', owner] })
  }
  const back = () => {
    router.setParams({
      session: undefined,
      kind: undefined,
      exercise: undefined,
      setup: undefined,
    })
    refresh()
  }
  if (params.session || params.setup)
    return (
      <ListeningWorkspace
        key={`${activeKind}:${params.exercise || (params.setup ? 'setup' : params.session)}`}
        kind={activeKind}
        resumeId={params.session}
        exerciseId={params.exercise}
        filters={filters}
        onStarted={(session) => router.setParams({ session, kind: activeKind })}
        onBack={back}
        onCompleted={refresh}
      />
    )
  const subs = LISTENING_SUBTYPES[webTab],
    pagination = listing.data?.pagination
  return (
    <PracticeScreen
      title="Luyện nghe tiếng Anh"
      description="Luyện TOEIC Part 1–4 và nghe chép chính tả. Lưu tiến độ và kết quả cùng hệ thống với web."
    >
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { key: 'practice', label: 'Danh sách bài nghe' },
          { key: 'history', label: 'Lịch sử làm bài' },
        ]}
      />
      <Tabs
        value={kind}
        items={KINDS}
        onChange={(key) => {
          setKind(key as ListeningKind)
          setPage(1)
          setHistoryPage(1)
          setSubtype('all')
        }}
      />
      {!owner && (
        <Notice error="Đăng nhập để lưu bài làm và xem lịch sử trên các thiết bị." />
      )}
      {tab === 'practice' ? (
        <>
          {!!pending.error && (
            <Notice
              error={failureText(pending.error)}
              onRetry={() => void pending.refetch()}
            />
          )}
          {!!pending.data?.length && (
            <Panel>
              <Text
                accessibilityRole="header"
                className="font-semibold text-textPrimary"
              >
                Tiếp tục phiên đang làm
              </Text>
              {pending.data.map((row) => (
                <Panel key={`${row.kind}:${row.session_id}`}>
                  <Text className="font-semibold text-textPrimary">
                    {row.title}
                  </Text>
                  <Text className="text-textSecondary">
                    {row.answered}/{row.total} câu ·{' '}
                    {new Date(row.updated_at).toLocaleString('vi-VN')}
                  </Text>
                  <Action
                    secondary
                    label="Tiếp tục"
                    onPress={() =>
                      router.setParams({
                        kind: row.kind,
                        session: row.session_id,
                      })
                    }
                  />
                </Panel>
              ))}
            </Panel>
          )}
          <ContextFilter
            domain="LISTENING"
            value={context}
            onChange={(id) => {
              setContext(id)
              setPage(1)
            }}
          />
          <DifficultyFilter
            value={difficulty}
            onChange={(v) => {
              setDifficulty(v)
              setPage(1)
            }}
          />
          <Text className="text-textSecondary text-xs">Trình độ CEFR</Text>
          <Tabs
            value={cefr}
            onChange={(v) => {
              setCefr(v)
              setPage(1)
            }}
            items={['all', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((key) => ({
              key,
              label: key === 'all' ? 'Tất cả' : key,
            }))}
          />
          {subs.length > 0 && (
            <Tabs
              value={subtype}
              onChange={(v) => {
                setSubtype(v)
                setPage(1)
              }}
              items={[
                { key: 'all', label: 'Tất cả dạng bài' },
                ...subs.map((s) => ({ key: s.value, label: s.vi })),
              ]}
            />
          )}
          {kind !== 'dictation' && (
            <Action
              secondary
              disabled={!owner}
              label="Tạo phiên luyện tổng hợp theo bộ lọc"
              onPress={() => router.setParams({ setup: '1', kind })}
            />
          )}
          {listing.isPending ? (
            <Loading />
          ) : listing.error ? (
            <Notice
              error={failureText(listing.error)}
              onRetry={() => void listing.refetch()}
            />
          ) : (
            <>
              {!listing.data?.items.length && (
                <Panel>
                  <Text className="text-textSecondary">
                    Chưa có bài phù hợp bộ lọc.
                  </Text>
                </Panel>
              )}
              {listing.data?.items.map((row) => (
                <Panel key={row._id}>
                  <Text className="text-base font-semibold text-textPrimary">
                    {row.title_vi ||
                      row.title ||
                      KINDS.find((k) => k.key === kind)?.label}
                  </Text>
                  <Text className="text-textSecondary">
                    {practiceDifficultyLabel(
                      resolvePracticeDifficulty(row.difficulty_level),
                      true,
                    )}
                    · {row.cefr_level}
                  </Text>
                  <Action
                    label="Xem và bắt đầu"
                    disabled={!owner}
                    onPress={() =>
                      router.setParams({ setup: '1', kind, exercise: row._id })
                    }
                  />
                </Panel>
              ))}
              <Pages
                page={page}
                totalPages={pagination?.totalPages || 1}
                total={pagination?.total || 0}
                size={9}
                onChange={setPage}
              />
            </>
          )}
        </>
      ) : history.isPending && owner ? (
        <Loading />
      ) : history.error ? (
        <Notice
          error={failureText(history.error)}
          onRetry={() => void history.refetch()}
        />
      ) : (
        <>
          {!history.data?.items.length && (
            <Panel>
              <Text className="text-textSecondary">
                Chưa có lịch sử làm bài nghe dạng này.
              </Text>
            </Panel>
          )}
          {history.data?.items.map((row) => (
            <Panel key={`${row.kind}:${row.session_id}`}>
              <Text className="font-semibold text-textPrimary">
                {row.title}
              </Text>
              <Text className="text-primary font-semibold">
                {row.score_percent}% · Đúng {row.correct_count}/{row.total}
              </Text>
              <Text className="text-textSecondary">
                {new Date(row.completed_at).toLocaleString('vi-VN')} ·{' '}
                {row.total_time_seconds} giây
              </Text>
              {row.result_available ? (
                <Action
                  secondary
                  label="Xem kết quả"
                  onPress={() =>
                    router.setParams({
                      kind: row.kind,
                      session: row.session_id,
                    })
                  }
                />
              ) : (
                <Text className="text-textSecondary">
                  Bài cũ chưa có chi tiết đáp án.
                </Text>
              )}
            </Panel>
          ))}
          <Pages
            page={historyPage}
            totalPages={history.data?.total_pages || 1}
            total={history.data?.total || 0}
            size={20}
            onChange={setHistoryPage}
          />
        </>
      )}
    </PracticeScreen>
  )
}
