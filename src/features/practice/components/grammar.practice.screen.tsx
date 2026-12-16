import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useEffect, useRef, useState } from 'react'
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { Lock, Search, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { router, useLocalSearchParams } from 'expo-router'
import { randomUUID } from 'expo-crypto'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { grammarPracticeService as service } from '@/features/practice/services/grammar.practice.service'
import { speakingGrammarService } from '@/features/practice/services/speaking.grammar.service'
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
import { SpeakingGrammarSourceBanner, speakingResultHref } from '@/features/practice/components/speaking.grammar.source'
import { GrammarLibrary } from '@/features/practice/components/grammar.library'
import { ContextFilter, normalizePracticeText } from '@/features/practice/components/context.filter'
import { GrammarFilter } from '@/features/practice/components/grammar.filter'
import { useTheme } from '@/contexts/theme.context'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

export default function GrammarPracticeScreen() {
  useUiLanguage()
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient(),
    params = useLocalSearchParams<{
      session?: string
      theory?: string
      grammar_knowledge_id?: string
      context_id?: string
      topic?: string
      topic_code?: string
      topic_name?: string
      level?: string
    }>()
  const targetGrammarId = typeof params.grammar_knowledge_id === 'string' ? params.grammar_knowledge_id : ''
  const targetContextId = typeof params.context_id === 'string' ? params.context_id : ''
  const targetTopic = typeof params.topic === 'string' ? params.topic : (typeof params.topic_code === 'string' ? params.topic_code : '')
  const targetTopicName = typeof params.topic_name === 'string' ? params.topic_name : ''
  const paramLevel = typeof params.level === 'string' ? (params.level.toUpperCase() as CEFRLevel) : undefined
  const [dismissedFilter, setDismissedFilter] = useState(false)
  const [selectedContext, setSelectedContext] = useState<string | null>(null)
  const [selectedGrammar, setSelectedGrammar] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const activeContextId = selectedContext ?? (dismissedFilter ? '' : targetContextId)
  const activeGrammarId = selectedGrammar ?? (dismissedFilter ? '' : targetGrammarId)
  const [tab, setTab] = useState('practice'),
    [level, setLevel] = useState<CEFRLevel>(() =>
      paramLevel && ['A1', 'A2', 'B1', 'B2', 'C1'].includes(paramLevel) ? paramLevel : 'A1',
    ),
    [historyStatus, setHistoryStatus] = useState<'ALL' | 'COMPLETED' | 'IN_PROGRESS' | 'ABANDONED'>('ALL'),
    [historyLevel, setHistoryLevel] = useState<'ALL' | CEFRLevel>('ALL'),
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
    queryKey: ['grammar-topics', owner, level, activeContextId],
    enabled: tab === 'practice' && !params.session,
    queryFn: () => service.getTopics(level, owner, activeContextId || undefined),
  })
  const hasDeepLinkTarget = !dismissedFilter && Boolean(targetGrammarId || targetContextId || targetTopic || targetTopicName)
  const isFilteringAcrossLevels = Boolean(
    searchQuery.trim() || hasDeepLinkTarget || activeContextId || activeGrammarId,
  )
  const targetedTopics = useQuery({
    queryKey: ['grammar-topics-all', owner, activeContextId],
    enabled: tab === 'practice' && !params.session && isFilteringAcrossLevels,
    queryFn: () => service.getTopics(undefined, owner, activeContextId || undefined),
  })
  const allSearchTopics = targetedTopics.data || topics.data || []
  const recommendedTopic = activeGrammarId || !dismissedFilter
    ? (activeGrammarId ? allSearchTopics.find((t) => t._id === activeGrammarId) : undefined) ||
      (!dismissedFilter && targetTopic
        ? allSearchTopics.find(
            (t) =>
              t._id === targetTopic ||
              t.code?.toLowerCase() === targetTopic.toLowerCase() ||
              t.name_en?.toLowerCase() === targetTopic.toLowerCase() ||
              t.name_vi?.toLowerCase() === targetTopic.toLowerCase(),
          )
        : undefined) ||
      (!dismissedFilter && targetTopicName
        ? allSearchTopics.find(
            (t) =>
              t.name_en?.toLowerCase().includes(targetTopicName.toLowerCase()) ||
              t.name_vi?.toLowerCase().includes(targetTopicName.toLowerCase()),
          )
        : undefined)
    : undefined

  useEffect(() => {
    if (recommendedTopic?.cefr_level && recommendedTopic.cefr_level !== level) {
      setLevel(recommendedTopic.cefr_level as CEFRLevel)
    }
  }, [recommendedTopic?.cefr_level])

  const history = useQuery({
    queryKey: ['grammar-sessions', owner, 'history', page, historyStatus, historyLevel],
    enabled: !!owner && tab === 'history' && !params.session,
    queryFn: () =>
      service.getSessions(page, {
        ...(historyStatus !== 'ALL' ? { status: historyStatus } : {}),
        ...(historyLevel !== 'ALL' ? { level: historyLevel } : {}),
        limit: 20,
      }),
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
  const sessionSource = session.data?.speaking_grammar_source
  const back = () => {
    setResult(null)
    router.setParams({ session: undefined, theory: undefined })
    refresh()
    // Phiên tạo từ lỗi Speaking/Writing: đóng phiên thì quay về kết quả của bài đó (giống Web)
    if (sessionSource) router.push(speakingResultHref(sessionSource))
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
        context_id: activeContextId || undefined,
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
        <PracticeScreen title={tUi('Phiên Ngữ pháp')}>
          <Notice
            error={failureText(session.error)}
            onRetry={() => void session.refetch()}
          />
          <Action label={tUi('Về danh sách')} onPress={back} />
        </PracticeScreen>
      )
    const row = session.data,
      canReturn = theory.data?.links.some(
        (link) => link.topic?._id === row.grammar_knowledge_id,
      )
    return (
      <SafeAreaView className="flex-1 bg-background">
        {row.speaking_grammar_source ? (
          <SpeakingGrammarSourceBanner source={row.speaking_grammar_source} />
        ) : null}
        <GrammarWorkspace
          key={row.session_id}
          session={row}
          userId={owner}
          exitLabel={
            row.speaking_grammar_source
              ? row.speaking_grammar_source.source_kind === 'WRITING'
                ? tUi('Về kết quả Writing')
                : tUi('Về kết quả Speaking')
              : undefined
          }
          onClose={() => {
            back()
            if (canReturn && !sessionSource) router.back()
          }}
          onFinish={(value) => {
            setResult(value)
            refresh()
          }}
        />
        <GrammarResultModal
          visible={!!result}
          result={result}
          questions={row.questions}
          topicTitle={row.topic_name_vi || row.topic_name_en}
          topicTitleEn={row.topic_name_en}
          cefrLevel={row.cefr_level}
          onClose={back}
          onRetry={() => {
            void (async () => {
              const src = row.speaking_grammar_source
              const targetId = row.grammar_knowledge_id
              setResult(null)
              if (!src && !targetId) {
                back()
                return
              }
              try {
                const next = src
                  ? await speakingGrammarService.start(
                      src.attempt_id,
                      src.issue_id,
                      randomUUID(),
                      src.source_kind || 'SPEAKING',
                    )
                  : await service.createSession({
                      grammar_knowledge_id: targetId,
                      cefr_level: row.cefr_level,
                      question_count: 10,
                      session_key: randomUUID(),
                    })
                client.setQueryData(['grammar-session', owner, next.session_id], next)
                refresh()
                router.setParams({ session: next.session_id })
              } catch {
                back()
              }
            })()
          }}
        />
      </SafeAreaView>
    )
  }
  const summary = levels.data?.find((row) => row.level === level)
  return (
    <PracticeScreen
      title={tUi('Ngữ pháp tiếng Anh')}
      description={tUi('Luyện theo cấp độ CEFR, xem lịch sử và tra cứu lý thuyết.')}
    >
<PracticeDailyLimitNotice skill="GRAMMAR" />
                <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value)
          setPage(1)
        }}
        items={[
          { key: 'practice', label: tUi('Danh sách bài ngữ pháp') },
          { key: 'history', label: tUi('Lịch sử làm bài') },
          { key: 'handbook', label: tUi('Tra cứu lý thuyết') },
        ]}
      />
      {error ? <Notice error={error} /> : null}
      {tab === 'practice' && (recommendedTopic || hasDeepLinkTarget) ? (
        <Panel>
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-xs font-extrabold uppercase text-primary">{tUi('Gợi ý luyện tập từ câu sai')}</Text>
            <TouchableOpacity
              onPress={() => {
                setDismissedFilter(true)
                setSelectedContext('')
                setSelectedGrammar('')
              }}
              className="px-2.5 py-1 rounded-full bg-surfaceSubtle border border-border"
            >
              <Text className="text-[11px] font-bold text-textPrimary">{tUi('Bỏ lọc')}</Text>
            </TouchableOpacity>
          </View>
          {recommendedTopic ? (
            <>
              <Text className="text-sm font-bold text-textPrimary mt-1">
                {recommendedTopic.name_vi || recommendedTopic.name_en} ({recommendedTopic.cefr_level})
              </Text>
              <Action
                label={
                  !recommendedTopic.is_unlocked
                    ? tUi('Cấp độ {{v0}} chưa mở khóa', { v0: recommendedTopic.cefr_level })
                    : recommendedTopic.total_questions < 6
                      ? tUi('Chủ điểm chưa đủ câu hỏi')
                      : starting === recommendedTopic._id
                        ? tUi('Đang mở...')
                        : tUi('Luyện chủ điểm này ngay')
                }
                busy={starting === recommendedTopic._id}
                disabled={!recommendedTopic.is_unlocked || recommendedTopic.total_questions < 6}
                onPress={() => void start(recommendedTopic)}
              />
            </>
          ) : (
            <Text className="text-xs text-textSecondary mt-1">
              {targetTopicName || targetTopic || tUi('Đang lọc theo ngữ cảnh từ câu sai.')}
            </Text>
          )}
        </Panel>
      ) : null}
      {tab === 'handbook' ? (
        <GrammarLibrary />
      ) : tab === 'history' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
            <View className="flex-row gap-2">
              {(
                [
                  { id: 'ALL', label: tUi('Tất cả') },
                  { id: 'COMPLETED', label: tUi('Hoàn thành') },
                  { id: 'IN_PROGRESS', label: tUi('Đang làm') },
                  { id: 'ABANDONED', label: tUi('Đã bỏ') },
                ] as const
              ).map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => {
                    setHistoryStatus(opt.id)
                    setPage(1)
                  }}
                  className={`px-3 py-1.5 rounded-full border ${
                    historyStatus === opt.id
                      ? 'bg-primary border-primary'
                      : 'bg-surface border-border'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      historyStatus === opt.id ? 'text-white' : 'text-textSecondary'
                    }`}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
            <View className="flex-row gap-2">
              {(['ALL', 'A1', 'A2', 'B1', 'B2', 'C1'] as const).map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  onPress={() => {
                    setHistoryLevel(lvl)
                    setPage(1)
                  }}
                  className={`px-3 py-1 rounded-full border ${
                    historyLevel === lvl
                      ? 'bg-primarySoft border-primary'
                      : 'bg-surface border-border'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      historyLevel === lvl ? 'text-primary' : 'text-textSecondary'
                    }`}
                  >
                    {lvl === 'ALL' ? tUi('Mọi cấp') : lvl}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
          {!owner ? (
            <Notice error={tUi('Hãy đăng nhập để xem lịch sử.')} />
          ) : history.isPending ? (
            <Loading />
          ) : history.error ? (
            <Notice
              error={failureText(history.error)}
              onRetry={() => void history.refetch()}
            />
          ) : history.data?.items.length ? (
            history.data.items.map((row) => {
              const isAbandoned = row.status === 'ABANDONED'
              const isInProgress = row.status === 'IN_PROGRESS'
              return (
                <Panel key={row.session_id}>
                  <Text className="font-bold text-textPrimary">
                    {row.topic_name_vi || row.topic_name_en}
                  </Text>
                  <Text className="text-textSecondary">
                    {row.cefr_level} · {row.correct_count ?? 0}/
                    {row.total_questions} {tUi('câu đúng ·')} {row.score_percent}%
                  </Text>
                  <Text className="text-xs text-textSecondary">
                    {row.completed_at
                      ? new Date(row.completed_at).toLocaleString(uiLocale())
                      : isInProgress
                        ? tUi('Đang làm dở')
                        : isAbandoned
                          ? tUi('Đã hủy phiên')
                          : ''}
                  </Text>
                  <Action
                    label={
                      isAbandoned
                        ? tUi('Phiên đã hủy')
                        : isInProgress
                          ? tUi('Tiếp tục làm')
                          : tUi('Xem kết quả')
                    }
                    secondary={!isInProgress}
                    disabled={isAbandoned}
                    onPress={() => router.setParams({ session: row.session_id })}
                  />
                </Panel>
              )
            })
          ) : (
            <Text className="text-textSecondary">{tUi('Chưa có lịch sử làm bài.')}</Text>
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
                {summary.display_name} · {summary.completed_topics}/{summary.total_topics}{' '}
                {isVi ? 'chủ điểm' : 'topics'} ({Math.round(summary.completion_rate)}%)
              </Text>
              <Text className="text-textSecondary">
                {summary.total_attempts
                  ? isVi
                    ? `${summary.accuracy_rate}% chính xác · ${summary.total_correct}/${summary.total_attempts} câu đúng`
                    : `${summary.accuracy_rate}% accuracy · ${summary.total_correct}/${summary.total_attempts} correct`
                  : isVi
                    ? 'Chưa có dữ liệu độ chính xác'
                    : 'No accuracy data yet'}
              </Text>
              <Text className="text-[11px] leading-4 text-textTertiary">
                {isVi
                  ? 'Quy tắc mở cấp tiếp theo: Hoàn thành ≥ 80% chủ điểm và đạt ≥ 80% độ chính xác.'
                  : 'Unlock next level: Complete ≥ 80% of topics and reach ≥ 80% overall accuracy.'}
              </Text>
            </Panel>
          )}

          <View className="gap-2.5">
            <View className="flex-row items-center bg-surface border border-border rounded-2xl px-3.5 h-11">
              <Search size={16} color={colors.textTertiary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={
                  isVi ? 'Tìm kiếm chủ điểm ngữ pháp...' : 'Search grammar topics...'
                }
                placeholderTextColor={colors.textTertiary}
                className="flex-1 ml-2 text-xs font-medium text-textPrimary"
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={15} color={colors.textTertiary} />
                </TouchableOpacity>
              ) : null}
            </View>
            <ContextFilter
              domain="GRAMMAR"
              value={activeContextId}
              onChange={(id) => {
                setSelectedContext(id)
                if (!id && !activeGrammarId) setDismissedFilter(true)
              }}
            />
            <GrammarFilter
              value={activeGrammarId || recommendedTopic?._id || ''}
              onChange={(id) => {
                setSelectedGrammar(id)
                if (!id) setDismissedFilter(true)
              }}
            />
          </View>

          {(() => {
            const q = normalizePracticeText(searchQuery.trim())
            const isSearching = Boolean(q)
            const hasGrammarFilter = Boolean(
              activeGrammarId || (!dismissedFilter && (targetTopic || targetTopicName)),
            )
            const sourceTopics =
              isFilteringAcrossLevels && targetedTopics.data
                ? targetedTopics.data
                : topics.data || []

            const matchedTopics = sourceTopics.filter((topic) => {
              if (hasGrammarFilter) {
                if (recommendedTopic) {
                  if (topic._id !== recommendedTopic._id) return false
                } else if (activeGrammarId) {
                  if (topic._id !== activeGrammarId) return false
                } else if (!dismissedFilter && targetTopic) {
                  if (normalizePracticeText(topic.code || '') !== normalizePracticeText(targetTopic)) {
                    return false
                  }
                } else if (!dismissedFilter && targetTopicName) {
                  const hayName = normalizePracticeText(`${topic.name_vi || ''} ${topic.name_en || ''} ${topic.code || ''}`)
                  if (!hayName.includes(normalizePracticeText(targetTopicName))) return false
                }
              }
              if (q) {
                const hay = normalizePracticeText(
                  `${topic.name_vi || ''} ${topic.name_en || ''} ${topic.code || ''} ${topic.description_vi || ''}`,
                )
                if (!hay.includes(q)) return false
              }
              return true
            })

            const unlockedTopics = isFilteringAcrossLevels
              ? matchedTopics.filter((topic) => topic.is_unlocked !== false)
              : matchedTopics
            const lockedMatches = isFilteringAcrossLevels
              ? matchedTopics.filter((topic) => topic.is_unlocked === false)
              : []

            if (isFilteringAcrossLevels ? targetedTopics.isPending : topics.isPending) {
              return <Loading />
            }
            if (topics.error) {
              return (
                <Notice
                  error={failureText(topics.error)}
                  onRetry={() => void topics.refetch()}
                />
              )
            }

            return (
              <>
                {lockedMatches.length > 0 ? (
                  <View className="rounded-2xl border border-warning/30 bg-warningSoft p-3.5 gap-1.5">
                    <View className="flex-row items-start gap-2">
                      <Lock size={16} color={colors.warning} style={{ marginTop: 2 }} />
                      <View className="flex-1 gap-1">
                        <Text className="text-xs font-bold text-textPrimary">
                          {isVi
                            ? lockedMatches.length === 1
                              ? `Chủ điểm "${lockedMatches[0].name_vi || lockedMatches[0].name_en}" (${lockedMatches[0].cefr_level}) chưa được mở khóa.`
                              : `Có ${lockedMatches.length} chủ điểm khớp tìm kiếm nhưng chưa được mở khóa: ${lockedMatches
                                  .slice(0, 3)
                                  .map((t) => `"${t.name_vi || t.name_en}" (${t.cefr_level})`)
                                  .join(', ')}${lockedMatches.length > 3 ? '…' : ''}.`
                            : lockedMatches.length === 1
                              ? `Topic "${lockedMatches[0].name_en || lockedMatches[0].name_vi}" (${lockedMatches[0].cefr_level}) is currently locked.`
                              : `${lockedMatches.length} matching topics are locked.`}
                        </Text>
                        <Text className="text-[11px] leading-4 text-textSecondary">
                          {isVi
                            ? 'Cách mở khóa: Hoàn thành ít nhất 80% bài tập và đạt tối thiểu 80% độ chính xác tổng ở cấp độ trước đó để tự động mở khóa.'
                            : 'How to unlock: Complete at least 80% of exercises and achieve at least 80% overall accuracy in the previous level.'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ) : null}

                {unlockedTopics.length > 0 ? (
                  <>
                    <Text className="text-xs font-semibold text-textSecondary">
                      {isVi
                        ? `Tổng cộng: ${unlockedTopics.length} bài tập`
                        : `Total: ${unlockedTopics.length} exercises`}
                    </Text>
                    {unlockedTopics.map((topic) => (
                      <GrammarTopicCard
                        key={topic._id}
                        topic={topic}
                        isStarting={starting === topic._id}
                        onStartPractice={(t) => void start(t)}
                      />
                    ))}
                  </>
                ) : lockedMatches.length === 0 ? (
                  <Text className="text-textSecondary">
                    {isVi
                      ? 'Không tìm thấy chủ điểm ngữ pháp phù hợp.'
                      : 'No matching grammar topics found.'}
                  </Text>
                ) : null}
              </>
            )
          })()}
        </>
      )}
    </PracticeScreen>
  )
}
