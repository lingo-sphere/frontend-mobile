import { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useWritingSrsQuery, useWritingSrsDetail } from '@/features/practice/hooks/use.writing.srs'
import {
  writingSrsKey,
  type WritingSrsFilter,
  type WritingSrsItem,
} from '@/features/practice/types/writing.srs'
import { writingSrsService } from '@/features/practice/services/writing.srs.service'
import { WritingAction, WritingError, WritingSection } from '@/features/practice/components/writing.ui'
import { WritingCorrectionActions } from '@/features/practice/components/writing.correction.actions'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { useTheme } from '@/contexts/theme.context'
const scalar = (value: unknown) => (typeof value === 'string' ? value : '')
const isClassifiedContext = (id?: string | null) => {
  const k = String(id || '').trim().toLowerCase()
  return Boolean(k) && k !== 'general' && k !== 'unknown' && k !== 'unclassified'
}
export function WritingSrsView() {
  const { colors } = useTheme()
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi'),
    tr = (a: string, b: string) => (vi ? a : b)
  const params = useLocalSearchParams(),
    qc = useQueryClient()
  const rawStatus = scalar(params.w_status),
    rawKind = scalar(params.w_kind),
    ctx = scalar(params.w_context)
  const filters: WritingSrsFilter = {
    status: ['DUE', 'ALL', 'PAUSED', 'STABLE'].includes(rawStatus)
      ? (rawStatus as WritingSrsFilter['status'])
      : 'DUE',
    kind: ['GRAMMAR', 'VOCABULARY', 'COMMUNICATION'].includes(rawKind)
      ? rawKind
      : '',
    context_id: /^[a-f\d]{24}$/i.test(ctx) ? ctx : '',
    search: scalar(params.w_search).slice(0, 120),
    page: Math.max(1, Math.floor(Number(scalar(params.w_page)) || 1)),
  }
  const [detailId, setDetailId] = useState<string | null>(null),
    [error, setError] = useState(''),
    [showContexts, setShowContexts] = useState(false)
  const pendingSearch = useRef(filters.search),
    autoSync = useRef(false)
  useEffect(() => {
    pendingSearch.current = filters.search
  }, [filters.search])
  const query = useWritingSrsQuery(filters),
    detail = useWritingSrsDetail(detailId)
  const change = (patch: Record<string, string>) =>
    router.setParams({ section: 'WRITING', w_page: '1', ...patch })
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: writingSrsKey })
  }
  const sync = useMutation({
    mutationFn: writingSrsService.sync,
    onSuccess: (result) => {
      invalidate()
      setError(
        result.remaining > 0 && result.processed === 0
          ? tr(
              'Chưa đồng bộ được lịch ôn. Điểm bài đã lưu; hãy thử lại sau.',
              'Review sync is unavailable. Your grades are saved; retry later.',
            )
          : '',
      )
    },
    onError: (e) => setError(e.message),
  })
  const syncNow = sync.mutate
  useEffect(() => {
    if (query.data?.pending_submissions && !autoSync.current) {
      autoSync.current = true
      syncNow()
    }
  }, [query.data?.pending_submissions, syncNow])
  const start = useMutation({
    mutationFn: ({
      id,
      mode,
      exercise,
    }: {
      id: string
      mode: 'REWRITE' | 'TRANSFER'
      exercise?: string
    }) => writingSrsService.start(id, mode, exercise),
    onSuccess: (row) => {
      setDetailId(null)
      router.push(
        `/practice/writing-review?review_session=${row.review_session_id}` as Href,
      )
    },
    onError: (e) => setError(e.message),
  })
  const pause = useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) =>
      writingSrsService.pause(id, paused),
    onSuccess: () => {
      invalidate()
      setError('')
    },
    onError: (e) => setError(e.message),
  })
  const busy = start.isPending || pause.isPending
  const kindName = (key: string) =>
    ({
      GRAMMAR: tr('Ngữ pháp', 'Grammar'),
      VOCABULARY: tr('Từ và cụm từ', 'Words and phrases'),
      COMMUNICATION: tr('Giao tiếp theo ngữ cảnh', 'Communication in context'),
    })[key] || key
  const stateName = (key: string) =>
    ({
      MONITORING: tr('Mới ghi nhận', 'Monitoring'),
      NEEDS_PRACTICE: tr('Cần luyện thêm', 'Needs practice'),
      IMPROVING: tr('Đang cải thiện', 'Improving'),
      STABLE: tr('Vận dụng ổn định', 'Stable application'),
    })[key] || key
  const sourceName = (sourceType?: string) =>
    sourceType === 'EXAM'
      ? tr('Bài thi TOEIC', 'TOEIC Exam')
      : sourceType === 'COURSE'
        ? tr('Kiểm tra khóa học', 'Course Test')
        : tr('Luyện viết', 'Writing Practice')
  const resolveSourceRoute = (writing: WritingSrsItem['writing']) => {
    const sourceType =
      writing.last_error_source_type || writing.last_source_type || 'PRACTICE'
    const meta = writing.last_error_source_meta || writing.last_source_meta
    if (sourceType === 'EXAM' && meta?.attempt_id) {
      return {
        href: `/exam-history/${meta.attempt_id}` as Href,
        label: tr('Xem kết quả bài thi', 'View exam result'),
        sourceType,
      }
    }
    if (sourceType === 'COURSE' && meta?.course_id) {
      return {
        href: `/course/${meta.course_id}` as Href,
        label: tr('Xem bài kiểm tra khóa học', 'View course test'),
        sourceType,
      }
    }
    const id = writing.last_error_submission_id || writing.last_submission_id
    return {
      href:
        id && /^[a-f\d]{24}$/i.test(id)
          ? (`/practice/writing-result?submission_id=${id}` as Href)
          : null,
      label: tr('Xem bài nộp nguồn', 'View source submission'),
      sourceType,
    }
  }
  const reason = (key: string) =>
    ({
      ERROR: tr('Lỗi còn xuất hiện', 'Error observed'),
      INDEPENDENT_TRANSFER: tr(
        'Tự vận dụng đúng trong bài khác, đủ khoảng cách ôn',
        'Eligible independent use in a different task',
      ),
      ASSISTED: tr('Có mở gợi ý trong lượt ôn', 'Used an in-session hint'),
      REWRITE: tr('Sửa lại bài cũ', 'Revised original task'),
      NOT_OBSERVED: tr(
        'Chưa có bằng chứng vận dụng',
        'No observed opportunity',
      ),
      OLDER_EVIDENCE: tr(
        'Bằng chứng cũ; giữ lịch mới hơn',
        'Older evidence; newer schedule retained',
      ),
      NEEDS_CLASSIFICATION: tr(
        'Cần phân loại lỗi cụ thể hơn trước khi xác nhận tiến bộ',
        'More precise classification is needed',
      ),
      NEEDS_DELAY_OR_NEW_EXERCISE: tr(
        'Đã dùng đúng; cần bài khác và khoảng cách ít nhất 24 giờ',
        'Correct use; another task and at least 24 hours are needed',
      ),
    })[key] || key
  const label = (item: WritingSrsItem) =>
    vi ? item.writing.label : item.writing.label_en
  const date = (value: string) =>
    new Date(value).toLocaleString(vi ? 'vi-VN' : 'en-US')
  const pages = query.data ? Math.ceil(query.data.total / query.data.limit) : 0
  const chip = (text: string, active: boolean, onPress: () => void) => (
    <AnimatedSelectionChip
      key={text}
      label={text}
      selected={active}
      onPress={onPress}
    />
  )
  const header = (
    <View className="gap-4 pb-4">
      <WritingSection>
        <Text
          accessibilityRole="header"
          className="text-xl font-bold text-textPrimary"
        >
          {tr(
            'Ôn Writing theo lỗi và ngữ cảnh',
            'Writing review by error and context',
          )}
        </Text>
        <Text className="text-sm text-textSecondary">
          {tr(
            'Sửa bài cũ giúp hiểu lỗi. Vận dụng đúng ở các bài khác cách ngày giúp xác nhận tiến bộ; không suy thành thạo từ điểm tổng.',
            'Revision helps you understand errors. Correct use in different tasks on later days provides evidence of progress; overall scores do not establish mastery.',
          )}
        </Text>
        <WritingAction
          secondary
          label={tr('Làm mới', 'Refresh')}
          busy={query.isFetching}
          onPress={() => void query.refetch()}
        />
      </WritingSection>
      {query.data && (
        <View className="flex-row flex-wrap gap-2">
          {[
            [tr('Đến hạn', 'Due'), query.data.summary.due],
            [tr('Tổng mục tiêu', 'Targets'), query.data.summary.total],
            [tr('Ổn định', 'Stable'), query.data.summary.stable],
            [tr('Tạm dừng', 'Paused'), query.data.summary.paused],
          ].map(([name, value]) => (
            <View
              key={String(name)}
              className="flex-grow min-w-[45%] rounded-xl border border-border bg-surface p-3"
            >
              <Text className="text-2xl font-bold text-textPrimary">
                {value}
              </Text>
              <Text className="text-xs text-textSecondary">{name}</Text>
            </View>
          ))}
        </View>
      )}
      {!!query.data?.pending_submissions && (
        <WritingSection>
          <Text className="text-sm text-textSecondary">
            {tr(
              `Còn ${query.data.pending_submissions} bài chờ đồng bộ bằng chứng. Điểm bài đã được lưu.`,
              `${query.data.pending_submissions} graded submissions await evidence sync. Grades are saved.`,
            )}
          </Text>
          <WritingAction
            secondary
            label={tr('Đồng bộ tiếp', 'Continue sync')}
            busy={sync.isPending}
            onPress={() => sync.mutate()}
          />
        </WritingSection>
      )}
      {Boolean(error) ? <WritingError message={error} /> : null}
      <Text className="text-xs font-bold text-textSecondary">
        {tr('Trạng thái', 'Status')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {[
          ['DUE', tr('Đến hạn', 'Due')],
          ['ALL', tr('Tất cả', 'All')],
          ['STABLE', tr('Ổn định', 'Stable')],
          ['PAUSED', tr('Tạm dừng', 'Paused')],
        ].map(([key, text]) =>
          chip(text, filters.status === key, () => change({ w_status: key })),
        )}
      </ScrollView>
      <Text className="text-xs font-bold text-textSecondary">
        {tr('Nhóm mục tiêu', 'Target group')}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {['', 'GRAMMAR', 'VOCABULARY', 'COMMUNICATION'].map((key) =>
          chip(
            key ? kindName(key) : tr('Tất cả nhóm', 'All groups'),
            filters.kind === key,
            () => change({ w_kind: key }),
          ),
        )}
      </ScrollView>
      <View className="flex-row gap-2">
        <TextInput
          accessibilityLabel={tr(
            'Tìm mục tiêu hoặc câu sai',
            'Find a target or error',
          )}
          key={filters.search}
          defaultValue={filters.search}
          onChangeText={(value) => {
            pendingSearch.current = value
          }}
          onSubmitEditing={(event) =>
            change({ w_search: event.nativeEvent.text.trim() })
          }
          maxLength={120}
          returnKeyType="search"
          placeholder={tr(
            'Tìm mục tiêu hoặc câu sai',
            'Find a target or error',
          )}
          placeholderTextColor={colors.textTertiary}
          className="flex-1 rounded-xl border border-border p-3 text-sm text-textPrimary bg-surface"
        />
        <WritingAction
          secondary
          label={tr('Tìm', 'Search')}
          onPress={() => change({ w_search: pendingSearch.current.trim() })}
        />
      </View>
      <View className="flex-row gap-2">
        <WritingAction
          secondary
          label={tr('Lọc ngữ cảnh', 'Filter context')}
          onPress={() => setShowContexts(true)}
        />
        <WritingAction
          secondary
          label={tr('Đặt lại', 'Reset')}
          onPress={() =>
            change({ w_status: 'DUE', w_kind: '', w_context: '', w_search: '' })
          }
        />
      </View>
      {Boolean(filters.context_id) ? (
        <Text className="text-sm text-textSecondary">
          {tr('Ngữ cảnh', 'Context')}:{' '}
          {(vi
            ? query.data?.contexts.find((row) => row._id === filters.context_id)
                ?.name
            : query.data?.contexts.find((row) => row._id === filters.context_id)
                ?.name_en) || tr('Ngữ cảnh đã lưu', 'Saved context')}
        </Text>
      ) : null}
      {query.isError && (
        <WritingError
          message={query.error.message}
          retryLabel={tr('Thử lại', 'Retry')}
          onRetry={() => void query.refetch()}
        />
      )}
    </View>
  )
  return (
    <View className="flex-1">
      <FlatList
        data={query.isError ? [] : query.data?.items || []}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={header}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          query.isPending ? (
            <ActivityIndicator
              accessibilityLabel={tr('Đang tải lịch ôn', 'Loading reviews')}
            />
          ) : query.isError ? undefined : (
            <WritingSection>
              <Text className="font-semibold text-textPrimary">
                {query.data?.summary.total
                  ? tr(
                      'Không có mục phù hợp bộ lọc',
                      'No targets match these filters',
                    )
                  : tr(
                      'Chưa có lỗi Writing cần theo dõi',
                      'No writing targets yet',
                    )}
              </Text>
              <Text className="text-sm text-textSecondary">
                {tr(
                  'Mục tiêu được ghi nhận từ bài viết đã chấm. Không có lỗi được ghi nhận chưa đủ để kết luận đã thành thạo.',
                  'Targets come from graded writing. No recorded errors alone does not establish mastery.',
                )}
              </Text>
              <WritingAction
                label={tr('Luyện viết', 'Practice writing')}
                onPress={() => router.push('/practice/writing')}
              />
            </WritingSection>
          )
        }
        renderItem={({ item }) => (
          <WritingSection>
            <View className="flex-row justify-between gap-2">
              <Text className="flex-1 text-xs font-bold text-primary">
                {kindName(item.writing.kind)} ·{' '}
                {sourceName(
                  item.writing.last_error_source_type ||
                    item.writing.last_source_type,
                )}
              </Text>
              <Text className="text-xs text-textSecondary">
                {item.status === 'PAUSED'
                  ? tr('Tạm dừng', 'Paused')
                  : stateName(item.writing.state)}
              </Text>
            </View>
            <Text
              accessibilityRole="header"
              className="font-bold text-textPrimary"
            >
              {label(item)}
            </Text>
            {Boolean(item.writing.original) ? (
              <Text selectable className="text-sm italic text-textPrimary">
                “{item.writing.original}”
              </Text>
            ) : null}
            <Text className="text-xs text-textSecondary">
              {tr('Lỗi ghi nhận', 'Recorded errors')}:{' '}
              {item.writing.error_count} ·{' '}
              {tr('Vận dụng độc lập đủ điều kiện', 'Eligible independent use')}:{' '}
              {item.writing.independent_successes}
            </Text>
            <Text className="text-xs text-textSecondary">
              {tr('Lịch tiếp theo', 'Next review')}: {date(item.due_at)}
            </Text>
            <WritingAction
              label={tr('Luyện đề cùng ngữ cảnh', 'Practice matching tasks')}
              secondary
              onPress={() => {
                const primaryCtx = (item.writing.context_stats || []).find(
                  (c) => c.context_id && c.context_id !== 'GENERAL',
                )
                const contextId =
                  (item.context_id && item.context_id !== 'GENERAL'
                    ? item.context_id
                    : primaryCtx?.context_id) || ''
                const grammarKnowledgeId = item.grammar_knowledge_id || ''
                const topicName =
                  (vi ? primaryCtx?.name : primaryCtx?.name_en) ||
                  primaryCtx?.name ||
                  label(item)
                const query = new URLSearchParams()
                if (contextId) query.set('context_id', contextId)
                if (grammarKnowledgeId) query.set('grammar_knowledge_id', grammarKnowledgeId)
                if (topicName) query.set('topic_name', topicName)
                const qs = query.toString()
                router.push((qs ? `/practice/writing?${qs}` : '/practice/writing') as Href)
              }}
            />
            <WritingAction
              label={tr('Chi tiết & luyện lại', 'Details & practice')}
              onPress={() => {
                setError('')
                setDetailId(item._id)
              }}
            />
            <WritingAction
              secondary
              label={
                item.status === 'PAUSED'
                  ? tr('Tiếp tục ôn', 'Resume review')
                  : tr('Tạm dừng ôn', 'Pause review')
              }
              disabled={busy}
              onPress={() =>
                pause.mutate({ id: item._id, paused: item.status !== 'PAUSED' })
              }
            />
          </WritingSection>
        )}
        ListFooterComponent={
          <View className="gap-4 pt-4">
            {!!query.data?.total && (
              <View className="gap-2">
                <Text className="text-sm text-textSecondary">
                  {query.data.total} {tr('mục', 'targets')} ·{' '}
                  {tr('Trang', 'Page')} {filters.page}/{Math.max(1, pages)}
                </Text>
                <View className="flex-row justify-between">
                  <WritingAction
                    secondary
                    label={tr('Trước', 'Previous')}
                    disabled={filters.page <= 1}
                    onPress={() => change({ w_page: String(filters.page - 1) })}
                  />
                  <WritingAction
                    secondary
                    label={tr('Sau', 'Next')}
                    disabled={filters.page >= pages}
                    onPress={() => change({ w_page: String(filters.page + 1) })}
                  />
                </View>
              </View>
            )}
            {(() => {
              const classifiedContexts = (query.data?.contexts || []).filter((row) =>
                isClassifiedContext(row._id),
              )
              if (!classifiedContexts.length) return null
              return (
                <WritingSection>
                  <Text className="font-bold text-textPrimary">
                    {tr('Bằng chứng theo ngữ cảnh', 'Evidence by context')}
                  </Text>
                  <Text className="text-xs text-textSecondary">
                    {tr(
                      'Đây là số quan sát, không phải phần trăm thành thạo.',
                      'These are observation counts, not mastery percentages.',
                    )}
                  </Text>
                  {classifiedContexts.map((row) => {
                    const ctxLabel =
                      (vi ? row.name : row.name_en) ||
                      row.name ||
                      tr('Ngữ cảnh đã lưu', 'Saved context')
                    return (
                      <View
                        key={row._id}
                        className="flex-row items-center justify-between gap-2 pt-2 border-t border-border/60"
                      >
                        <View className="flex-1 gap-1">
                          <Text className="font-semibold text-textPrimary">
                            {ctxLabel}
                          </Text>
                          <Text className="text-xs text-textSecondary">
                            {tr('Lỗi', 'Errors')}: {row.errors} ·{' '}
                            {tr('Dùng đúng', 'Correct use')}: {row.applications} ·{' '}
                            {tr('Độc lập', 'Independent')}:{' '}
                            {row.independent_successes}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => {
                            const query = new URLSearchParams({
                              context_id: row._id,
                              topic_name: ctxLabel,
                            })
                            router.push(`/practice/writing?${query.toString()}` as Href)
                          }}
                          activeOpacity={0.8}
                          className="px-3 py-1.5 rounded-xl bg-primarySoft border border-primary/25"
                        >
                          <Text className="text-xs font-extrabold text-primary">
                            {tr('Luyện đề', 'Practice')}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )
                  })}
                </WritingSection>
              )
            })()}
          </View>
        }
      />
      <Modal
        visible={showContexts}
        animationType="slide"
        onRequestClose={() => setShowContexts(false)}
      >
        <SafeAreaView
          className="flex-1 bg-surfaceSubtle"
          edges={['top', 'bottom']}
        >
          <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
            <Text
              accessibilityRole="header"
              className="text-lg font-bold text-textPrimary"
            >
              {tr('Chọn ngữ cảnh', 'Choose a context')}
            </Text>
            <WritingAction
              secondary
              label={tr('Tất cả ngữ cảnh', 'All contexts')}
              onPress={() => {
                change({ w_context: '' })
                setShowContexts(false)
              }}
            />
            {query.data?.contexts
              .filter((row) => isClassifiedContext(row._id))
              .map((row) => (
                <WritingAction
                  key={row._id}
                  secondary
                  label={
                    (vi ? row.name : row.name_en) ||
                    tr('Ngữ cảnh đã lưu', 'Saved context')
                  }
                  onPress={() => {
                    change({ w_context: row._id })
                    setShowContexts(false)
                  }}
                />
              ))}
            <WritingAction
              secondary
              label={tr('Đóng', 'Close')}
              onPress={() => setShowContexts(false)}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={!!detailId}
        animationType="slide"
        onRequestClose={() => {
          if (!start.isPending) setDetailId(null)
        }}
      >
        <SafeAreaView
          className="flex-1 bg-surfaceSubtle"
          edges={['top', 'bottom']}
        >
          <View className="p-4 bg-surface border-b border-border">
            <WritingAction
              secondary
              label={tr('Đóng chi tiết', 'Close details')}
              disabled={start.isPending}
              onPress={() => setDetailId(null)}
            />
          </View>
          <ScrollView
            contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
          >
            {detail.isPending ? (
              <ActivityIndicator />
            ) : detail.isError ? (
              <WritingError
                message={detail.error.message}
                retryLabel={tr('Thử lại', 'Retry')}
                onRetry={() => void detail.refetch()}
              />
            ) : (
              detail.data && (
                <>
                  <Text
                    accessibilityRole="header"
                    className="text-xl font-bold text-textPrimary"
                  >
                    {label(detail.data.item)}
                  </Text>
                  {Boolean(error) ? <WritingError message={error} /> : null}
                  <WritingSection>
                    {Boolean(detail.data.item.writing.original) ? (
                      <Text selectable className="text-base text-textPrimary">
                        {detail.data.item.writing.original}
                      </Text>
                    ) : null}
                    {Boolean(detail.data.item.writing.corrected) ? (
                      <Text selectable className="text-base text-success">
                        → {detail.data.item.writing.corrected}
                      </Text>
                    ) : null}
                    <Text selectable className="text-sm text-textSecondary">
                      {detail.data.item.writing.explanation}
                    </Text>
                    {(() => {
                      const src = resolveSourceRoute(detail.data.item.writing)
                      return (
                        <>
                          <Text className="text-xs text-textSecondary">
                            {tr('Nguồn', 'Source')}: {sourceName(src.sourceType)} ·{' '}
                            {detail.data.item.writing.last_error_exercise_title ||
                              detail.data.item.writing.last_exercise_title}
                          </Text>
                          {src.href ? (
                            <WritingAction
                              secondary
                              label={src.label}
                              onPress={() => {
                                setDetailId(null)
                                router.push(src.href!)
                              }}
                            />
                          ) : null}
                        </>
                      )
                    })()}
                    {(() => {
                      const itemKind = detail.data.item.writing.kind
                      if (itemKind !== 'GRAMMAR' && itemKind !== 'VOCABULARY') return null
                      const sourceSubId = String(
                        detail.data.item.writing.last_error_submission_id ||
                          detail.data.item.writing.last_submission_id ||
                          '',
                      )
                      if (!sourceSubId || !detail.data.item.writing.original) return null
                      const errorType = String(
                        detail.data.item.writing.error_type || itemKind,
                      ).toUpperCase()
                      return (
                        <WritingCorrectionActions
                          submissionId={sourceSubId}
                          error={{
                            type: errorType,
                            original: detail.data.item.writing.original,
                            correction: detail.data.item.writing.corrected || '',
                          }}
                        />
                      )
                    })()}
                  </WritingSection>
                  <WritingSection>
                    <Text className="font-bold text-textPrimary">
                      {tr('Luyện lại có mục tiêu', 'Targeted practice')}
                    </Text>
                    <Text className="text-sm text-textSecondary">
                      {tr(
                        'Sửa bài gốc không tăng mức ổn định. Cần hai lượt dùng đúng ở bài khác, cách nhau ít nhất 24 giờ và không mở gợi ý trong lượt ôn. Bài cùng ngữ cảnh chỉ được ghi nhận khi có cơ hội vận dụng.',
                        'Revision does not establish stability. Two correct applications in different tasks, at least 24 hours apart without in-session hints, are required. Related tasks count only when there is an opportunity to use the target.',
                      )}
                    </Text>
                    <WritingAction
                      secondary
                      label={tr('Sửa lại bài gốc', 'Revise original')}
                      disabled={
                        busy ||
                        !detail.data.can_rewrite ||
                        detail.data.item.status === 'PAUSED'
                      }
                      onPress={() =>
                        start.mutate({ id: detailId!, mode: 'REWRITE' })
                      }
                    />
                    {!detail.data.can_rewrite && (
                      <Text className="text-sm text-textSecondary">
                        {(detail.data.item.writing.last_error_source_type ||
                          detail.data.item.writing.last_source_type) === 'EXAM'
                          ? tr(
                              'Lỗi này ghi nhận từ bài thi TOEIC nên không sửa trực tiếp đề thi gốc. Hãy chọn một bài viết mới bên dưới để luyện vận dụng độc lập (SRS).',
                              'This error came from a TOEIC Exam, so the original test cannot be revised inline. Choose a new practice task below to confirm independent transfer.',
                            )
                          : (detail.data.item.writing.last_error_source_type ||
                                detail.data.item.writing.last_source_type) ===
                              'COURSE'
                            ? tr(
                                'Lỗi này ghi nhận từ bài kiểm tra khóa học nên không sửa trực tiếp bài gốc. Hãy chọn một bài viết mới bên dưới để luyện vận dụng độc lập (SRS).',
                                'This error came from a course test, so the original prompt cannot be revised inline. Choose a new practice task below to confirm independent transfer.',
                              )
                            : tr(
                                'Bài gốc không còn khả dụng hoặc thiếu dữ kiện để chấm.',
                                'The original task is unavailable or lacks grading context.',
                              )}
                      </Text>
                    )}
                    {detail.data.candidates.length ? (
                      detail.data.candidates.map((candidate) => (
                        <View
                          key={candidate.id}
                          className="gap-2 border-t border-border pt-3"
                        >
                          <Text className="font-semibold text-textPrimary">
                            {vi
                              ? candidate.title_vi || candidate.title
                              : candidate.title}
                          </Text>
                          <Text className="text-xs text-textSecondary">
                            {candidate.cefr_level} ·{' '}
                            {candidate.match === 'CONTEXT'
                              ? tr('Cùng ngữ cảnh', 'Related context')
                              : tr('Có mục tiêu liên quan', 'Related target')}
                          </Text>
                          <WritingAction
                            label={tr('Viết bài mới', 'Write a new response')}
                            disabled={
                              busy || detail.data!.item.status === 'PAUSED'
                            }
                            onPress={() =>
                              start.mutate({
                                id: detailId!,
                                mode: 'TRANSFER',
                                exercise: candidate.id,
                              })
                            }
                          />
                        </View>
                      ))
                    ) : (
                      <Text className="text-sm text-textSecondary">
                        {tr(
                          'Chưa có bài khác phù hợp trong ngân hàng. Bạn có thể sửa bài gốc hoặc luyện Writing; thiếu bài kiểm chứng không được tính thành tiến bộ.',
                          'No related alternative is available. You can revise the original or practice writing; missing opportunities are not counted as progress.',
                        )}
                      </Text>
                    )}
                  </WritingSection>
                  <WritingSection>
                    <Text className="font-bold text-textPrimary">
                      {tr('Lịch sử bằng chứng gần đây', 'Recent evidence')}
                    </Text>
                    {detail.data.history.map((entry) => (
                      <View
                        key={entry.submission_id}
                        className="gap-2 py-2 border-b border-border"
                      >
                        <Text className="text-xs text-textSecondary">
                          {date(entry.created_at)} · {sourceName(entry.source_type)}
                        </Text>
                        {entry.observations.map((ob, index) => (
                          <View key={index} className="gap-1">
                            <Text className="font-semibold text-textPrimary">
                              {reason(ob.reason)}
                            </Text>
                            <Text
                              selectable
                              className="text-sm text-textSecondary"
                            >
                              {ob.explanation}
                            </Text>
                            {ob.evidence.map((quote, i) => (
                              <Text
                                selectable
                                key={i}
                                className="text-sm italic text-textPrimary"
                              >
                                “{quote}”
                              </Text>
                            ))}
                          </View>
                        ))}
                      </View>
                    ))}
                  </WritingSection>
                </>
              )
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  )
}
