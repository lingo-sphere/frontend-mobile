import { SafeAreaView } from 'react-native-safe-area-context'
import { useRef, useState } from 'react'
import { Text } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { randomUUID } from 'expo-crypto'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { grammarPracticeService as service } from '@/features/practice/services/grammar.practice.service'
import type {
  CEFRLevel,
  GrammarSessionResult,
  GrammarTopicItem,
} from '@/features/practice/types/grammar.practice'
import {
  Action,
  Loading,
  Notice,
  Pages,
  Panel,
  PracticeScreen,
  Tabs,
  failureText,
} from '@/features/practice/components/practice.ui'
import { GrammarWorkspace } from '@/features/practice/components/grammar.workspace'
import { GrammarResultModal } from '@/features/practice/components/grammar.result.modal'
import { GrammarTopicCard } from '@/features/practice/components/grammar.topic.card'
import { GrammarLevelSelector } from '@/features/practice/components/grammar.level.selector'
import { GrammarLibrary } from '@/features/practice/components/grammar.library'

export default function GrammarPracticeScreen() {
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient(),
    params = useLocalSearchParams<{ session?: string; theory?: string; grammar_knowledge_id?: string; context_id?: string }>()
  const targetGrammarId = typeof params.grammar_knowledge_id === 'string' ? params.grammar_knowledge_id : ''
  const targetContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const [tab, setTab] = useState('practice'),
    [level, setLevel] = useState<CEFRLevel>('A1'),
    [page, setPage] = useState(1),
    [starting, setStarting] = useState(''),
    [error, setError] = useState(''),
    [result, setResult] = useState<GrammarSessionResult | null>(null)
  const keys = useRef<Record<string, string>>({}),
    lock = useRef(false)
  const levels = useQuery({
    queryKey: ['grammar-levels', owner],
    queryFn: () => service.getLevels(owner),
  })
  const topics = useQuery({
    queryKey: ['grammar-topics', owner, level],
    enabled: tab === 'practice' && !params.session,
    queryFn: () => service.getTopics(level, owner),
  })
  const targetedTopics = useQuery({
    queryKey: ['grammar-topics-all', owner, targetGrammarId],
    enabled: tab === 'practice' && !params.session && !!targetGrammarId,
    queryFn: () => service.getTopics(undefined, owner),
  })
  const recommendedTopic =
    (targetGrammarId
      ? topics.data?.find((t) => t._id === targetGrammarId) || targetedTopics.data?.find((t) => t._id === targetGrammarId)
      : undefined) ||
    (targetContextId ? topics.data?.find((t) => (t as { context_id?: string }).context_id === targetContextId) : undefined)
  const pending = useQuery({
    queryKey: ['grammar-sessions', owner, 'pending'],
    enabled: !!owner && tab === 'practice' && !params.session,
    queryFn: () => service.getSessions(1, { status: 'IN_PROGRESS', limit: 50 }),
  })
  const history = useQuery({
    queryKey: ['grammar-sessions', owner, 'history', page],
    enabled: !!owner && tab === 'history' && !params.session,
    queryFn: () =>
      service.getSessions(page, { status: 'COMPLETED', limit: 20 }),
  })
  const session = useQuery({
    queryKey: ['grammar-session', owner, params.session],
    enabled: !!owner && !!params.session,
    queryFn: () => service.getSession(params.session!),
  })
  const theory = useQuery({
    queryKey: ['grammar-theory-targets', params.theory, owner],
    enabled: !!owner && !!params.theory && !!params.session,
    queryFn: () => service.getTheoryTargets(params.theory!),
  })
  const refresh = () => {
    for (const key of ['grammar-levels', 'grammar-topics', 'grammar-sessions'])
      void client.invalidateQueries({ queryKey: [key, owner] })
  }
  const back = () => {
    setResult(null)
    router.setParams({ session: undefined, theory: undefined })
    refresh()
  }
  async function start(topic: GrammarTopicItem) {
    if (lock.current || !topic.is_unlocked || topic.total_questions < 6) return
    lock.current = true
    setStarting(topic._id)
    setError('')
    keys.current[topic._id] ||= randomUUID()
    try {
      const row = await service.createSession({
        grammar_knowledge_id: topic._id,
        cefr_level: topic.cefr_level,
        question_count: 10,
        session_key: keys.current[topic._id],
      })
      client.setQueryData(['grammar-session', owner, row.session_id], row)
      router.setParams({ session: row.session_id })
      delete keys.current[topic._id]
    } catch (e) {
      setError(failureText(e))
    } finally {
      setStarting('')
      lock.current = false
    }
  }
  if (params.session) {
    if (session.isPending) return <Loading />
    if (session.error || !session.data)
      return (
        <PracticeScreen title="Phiên Ngữ pháp">
          <Notice
            error={failureText(session.error)}
            onRetry={() => void session.refetch()}
          />
          <Action label="Về danh sách" onPress={back} />
        </PracticeScreen>
      )
    const row = session.data,
      canReturn = theory.data?.links.some(
        (link) => link.topic?._id === row.grammar_knowledge_id,
      )
    return (
      <SafeAreaView className="flex-1 bg-background">
        <GrammarWorkspace
          key={row.session_id}
          session={row}
          userId={owner}
          onClose={() => {
            back()
            if (canReturn) router.back()
          }}
          onFinish={(value) => {
            setResult(value)
            refresh()
          }}
        />
        <GrammarResultModal
          visible={!!result}
          result={result}
          topicTitle={row.topic_name_vi || row.topic_name_en}
          topicTitleEn={row.topic_name_en}
          cefrLevel={row.cefr_level}
          onClose={back}
          onRetry={back}
        />
      </SafeAreaView>
    )
  }
  const summary = levels.data?.find((row) => row.level === level)
  return (
    <PracticeScreen
      title="Ngữ pháp tiếng Anh"
      description="Luyện theo cấp độ CEFR, xem lịch sử và tra cứu lý thuyết."
    >
      <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value)
          setPage(1)
        }}
        items={[
          { key: 'practice', label: 'Danh sách bài ngữ pháp' },
          { key: 'history', label: 'Lịch sử làm bài' },
          { key: 'handbook', label: 'Tra cứu lý thuyết' },
        ]}
      />
      {error ? <Notice error={error} /> : null}
      {tab === 'practice' && recommendedTopic ? (
        <Panel>
          <Text className="text-xs font-extrabold uppercase text-primary">Gợi ý luyện tập từ câu sai</Text>
          <Text className="text-sm font-bold text-textPrimary mt-1">
            {recommendedTopic.name_vi || recommendedTopic.name_en} ({recommendedTopic.cefr_level})
          </Text>
          <Action
            label={
              !recommendedTopic.is_unlocked
                ? `Cấp độ ${recommendedTopic.cefr_level} chưa mở khóa`
                : recommendedTopic.total_questions < 6
                  ? 'Chủ điểm chưa đủ câu hỏi'
                  : starting === recommendedTopic._id
                    ? 'Đang mở...'
                    : 'Luyện chủ điểm này ngay'
            }
            busy={starting === recommendedTopic._id}
            disabled={!recommendedTopic.is_unlocked || recommendedTopic.total_questions < 6}
            onPress={() => void start(recommendedTopic)}
          />
        </Panel>
      ) : null}
      {tab === 'handbook' ? (
        <GrammarLibrary />
      ) : tab === 'history' ? (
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
          ) : history.data?.items.length ? (
            history.data.items.map((row) => (
              <Panel key={row.session_id}>
                <Text className="font-bold text-textPrimary">
                  {row.topic_name_vi || row.topic_name_en}
                </Text>
                <Text className="text-textSecondary">
                  {row.cefr_level} · {row.correct_count ?? 0}/
                  {row.total_questions} câu đúng · {row.score_percent}%
                </Text>
                <Text className="text-xs text-textSecondary">
                  {row.completed_at
                    ? new Date(row.completed_at).toLocaleString('vi-VN')
                    : ''}
                </Text>
                <Action
                  label="Xem kết quả"
                  secondary
                  onPress={() => router.setParams({ session: row.session_id })}
                />
              </Panel>
            ))
          ) : (
            <Text className="text-textSecondary">Chưa có lịch sử làm bài.</Text>
          )}
          {!!history.data && (
            <Pages
              page={page}
              totalPages={Math.ceil(history.data.total / 20)}
              total={history.data.total}
              size={20}
              onChange={setPage}
            />
          )}
        </>
      ) : (
        <>
          {pending.error ? (
            <Notice
              error="Chưa tải được phiên đang làm."
              onRetry={() => void pending.refetch()}
            />
          ) : pending.data?.items.length ? (
            <Panel>
              <Text className="font-bold text-textPrimary">
                Tiếp tục phiên đang làm
              </Text>
              {pending.data.items.map((row) => (
                <Action
                  key={row.session_id}
                  label={`${row.topic_name_vi || row.topic_name_en} · ${row.answered_questions}/${row.total_questions} câu`}
                  secondary
                  onPress={() => router.setParams({ session: row.session_id })}
                />
              ))}
            </Panel>
          ) : null}
          {levels.error ? (
            <Notice
              error={failureText(levels.error)}
              onRetry={() => void levels.refetch()}
            />
          ) : (
            <GrammarLevelSelector
              selectedLevel={level}
              levels={levels.data || []}
              onSelectLevel={setLevel}
            />
          )}
          {!!summary && (
            <Panel>
              <Text className="font-bold text-textPrimary">
                {summary.display_name} · {summary.total_topics} chủ điểm
              </Text>
              <Text className="text-textSecondary">
                {summary.total_attempts
                  ? `${summary.accuracy_rate}% chính xác · ${summary.total_correct}/${summary.total_attempts} câu đúng`
                  : 'Chưa có dữ liệu độ chính xác'}
              </Text>
            </Panel>
          )}
          {topics.isPending ? (
            <Loading />
          ) : topics.error ? (
            <Notice
              error={failureText(topics.error)}
              onRetry={() => void topics.refetch()}
            />
          ) : topics.data?.length ? (
            topics.data.map((topic) => (
              <GrammarTopicCard
                key={topic._id}
                topic={topic}
                isStarting={starting === topic._id}
                onStartPractice={(topic) => void start(topic)}
              />
            ))
          ) : (
            <Text className="text-textSecondary">
              Chưa có chủ điểm ở cấp độ này.
            </Text>
          )}
        </>
      )}
    </PracticeScreen>
  )
}
