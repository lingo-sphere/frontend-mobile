import { useCallback, useRef, useState, type ComponentRef } from 'react'
import { Platform, ScrollView, Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ArrowLeft } from 'lucide-react-native'
import { Image } from 'expo-image'
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg'
import { randomUUID } from 'expo-crypto'
import {
  router,
  useFocusEffect,
  useLocalSearchParams,
  type Href,
} from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  vocabularyService,
  type BackendGrammarPoint,
  type BackendGrammarFormulaDetail,
} from '@/features/vocabulary/services/vocabulary.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { grammarPracticeService } from '@/features/practice/services/grammar.practice.service'
import {
  speakingGrammarService,
  type RemediationKind,
} from '@/features/practice/services/speaking.grammar.service'
import { SpeakingGrammarSourceBanner } from '@/features/practice/components/speaking.grammar.source'
import { Action, Loading, Notice, Panel, failureText } from '@/features/practice/components/practice.ui'
import { useTheme } from '@/contexts/theme.context'
import { tUi } from '@/i18n/ui.text'

const FORMULA_SYMBOLS: Array<{
  symbol: string
  vi: string
  en: string
  pattern: RegExp
}> = [
  { symbol: 'S', vi: 'Chủ ngữ', en: 'Subject', pattern: /\bS\b/ },
  { symbol: 'V', vi: 'Động từ', en: 'Verb', pattern: /\bV(?!-?ing|-?ed|1|2|3|0|inf)\b/ },
  { symbol: 'V0 / V-inf', vi: 'Động từ nguyên mẫu', en: 'Base verb', pattern: /\b(?:V0|V-?inf|V_inf|V1)\b/i },
  { symbol: 'V-s/es', vi: 'Động từ chia ngôi thứ 3', en: '3rd-person singular verb', pattern: /\bV-?s(?:\/es)?\b/i },
  { symbol: 'V2 / V-ed', vi: 'Động từ quá khứ', en: 'Past simple verb', pattern: /\b(?:V2|V-?ed)\b/i },
  { symbol: 'V3 / P2', vi: 'Quá khứ phân từ', en: 'Past participle', pattern: /\b(?:V3|P2|Vpp|P\.P)\b/i },
  { symbol: 'V-ing', vi: 'Hiện tại phân từ / V-ing', en: 'Present participle / Gerund', pattern: /\bV-?ing\b/i },
  { symbol: 'O', vi: 'Tân ngữ', en: 'Object', pattern: /\bO\b/ },
  { symbol: 'Adj', vi: 'Tính từ', en: 'Adjective', pattern: /\bAdj\b/i },
  { symbol: 'Adv', vi: 'Trạng từ', en: 'Adverb', pattern: /\bAdv\b/i },
  { symbol: 'N', vi: 'Danh từ', en: 'Noun', pattern: /\bN(?:P)?\b/ },
  { symbol: 'Aux / Modal', vi: 'Trợ động từ / Khuyết thiếu', en: 'Auxiliary / Modal', pattern: /\b(?:Aux|Modal|do\/does|did|have\/has|will|be)\b/i },
]

type FormulaComponentEntry =
  | string
  | { label?: string; text?: string; token?: string; role?: string; description?: string }

function extractFormulaComponents(
  form?: BackendGrammarFormulaDetail,
  fallbackPattern?: string,
): Array<{ label: string; role?: string }> {
  const raw = (form as (BackendGrammarFormulaDetail & { components?: FormulaComponentEntry[] }) | undefined)?.components
  if (Array.isArray(raw) && raw.length > 0) {
    return raw
      .map((entry) => {
        if (typeof entry === 'string') return { label: entry.trim() }
        const label = (entry.label || entry.text || entry.token || '').trim()
        const role = (entry.role || entry.description || '').trim() || undefined
        return { label, role }
      })
      .filter((item) => Boolean(item.label))
  }
  const source = (form?.pattern || fallbackPattern || '').trim()
  if (!source || !source.includes('+')) return []
  return source
    .split(/\s*\+\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((label) => ({ label }))
}

function FormulaComponentChips({
  items,
}: {
  items: Array<{ label: string; role?: string }>
}) {
  if (!items.length) return null
  return (
    <View className="flex-row flex-wrap items-center gap-1.5">
      {items.map((item, idx) => (
        <View key={`${item.label}-${idx}`} className="flex-row items-center gap-1.5">
          {idx > 0 ? (
            <Text className="text-xs font-black text-textTertiary">+</Text>
          ) : null}
          <View className="px-2.5 py-1 rounded-xl bg-surface border border-primary/25">
            <Text className="font-mono text-xs font-bold text-primary">
              {item.label}
            </Text>
            {Boolean(item.role) ? (
              <Text className="text-[10px] text-textSecondary">
                {item.role}
              </Text>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  )
}

function FormulaSymbolLegend({
  patternsText,
  isVi,
}: {
  patternsText: string
  isVi: boolean
}) {
  const matched = FORMULA_SYMBOLS.filter((item) => item.pattern.test(patternsText))
  const displaySymbols =
    matched.length > 0 ? matched : FORMULA_SYMBOLS.slice(0, 6)

  return (
    <Panel>
      <Text className="text-xs font-extrabold uppercase tracking-wider text-textTertiary">
        {isVi ? 'Chú giải ký hiệu công thức' : 'Formula symbol legend'}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {displaySymbols.map((item) => (
          <View
            key={item.symbol}
            className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-xl bg-surfaceSubtle border border-border/60"
          >
            <Text className="font-mono text-xs font-black text-primary">
              {item.symbol}
            </Text>
            <Text className="text-[11px] font-medium text-textSecondary">
              {isVi ? item.vi : item.en}
            </Text>
          </View>
        ))}
      </View>
    </Panel>
  )
}

function Example({
  en,
  vi,
  highlight,
  explanation,
}: {
  en: string
  vi?: string
  highlight?: string
  explanation?: string
}) {
  const phrases = (highlight || '')
    .split(/\.\.\.|…/)
    .map((value) => value.trim())
    .filter(Boolean)
  const pattern = phrases.length
    ? new RegExp(
        '(' +
          phrases
            .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
            .join('|') +
          ')',
        'gi',
      )
    : null
  return (
    <View className="border-l-2 border-primary pl-3 gap-1">
      <Text className="text-base leading-7 text-textPrimary">
        {pattern
          ? en.split(pattern).map((part, index) => (
              <Text
                key={index}
                className={
                  phrases.some((p) => p.toLowerCase() === part.toLowerCase())
                    ? 'font-bold text-primary'
                    : ''
                }
              >
                {part}
              </Text>
            ))
          : en}
      </Text>
      {Boolean(vi) ? (
        <Text className="text-sm leading-6 text-textSecondary">{vi}</Text>
      ) : null}
      {Boolean(explanation) ? (
        <Text className="text-xs leading-5 text-textTertiary italic">
          {explanation}
        </Text>
      ) : null}
    </View>
  )
}

function Formula({
  form,
  initial,
  isVi,
}: {
  form: BackendGrammarFormulaDetail
  initial: boolean
  isVi: boolean
}) {
  const [open, setOpen] = useState(initial),
    [all, setAll] = useState(false)
  const components = extractFormulaComponents(form)
  return (
    <Panel>
      <Action
        label={form.form_label}
        secondary
        onPress={() => setOpen(!open)}
      />
      {!!open && (
        <>
          <Text className="font-mono text-base text-primary leading-7">
            {form.pattern}
          </Text>
          {components.length > 0 ? (
            <FormulaComponentChips items={components} />
          ) : null}
          {!!form.explanation && (
            <Text className="text-sm text-textSecondary leading-6">
              {form.explanation}
            </Text>
          )}
          {form.examples.slice(0, all ? undefined : 1).map((ex, i) => {
            const exWithMeta = ex as typeof ex & { explanation?: string }
            return (
              <Example
                key={i}
                en={ex.sentence_en}
                vi={ex.sentence_vi}
                highlight={
                  typeof ex.highlight === 'string' ? ex.highlight : undefined
                }
                explanation={
                  typeof exWithMeta.explanation === 'string'
                    ? exWithMeta.explanation
                    : undefined
                }
              />
            )
          })}
          {form.examples.length > 1 && (
            <Action
              secondary
              label={
                all
                  ? isVi
                    ? 'Thu gọn ví dụ'
                    : 'Show fewer examples'
                  : isVi
                    ? `Xem thêm ${form.examples.length - 1} ví dụ`
                    : `Show ${form.examples.length - 1} more examples`
              }
              onPress={() => setAll(!all)}
            />
          )}
        </>
      )}
    </Panel>
  )
}

function Diagram({
  point,
  isVi,
}: {
  point: BackendGrammarPoint
  isVi: boolean
}) {
  const { colors } = useTheme()
  const tense = (
    {
      'present-simple-tense': {
        title: isVi
          ? 'Thói quen lặp lại theo thời gian'
          : 'Repeated habits over time',
        marks: [40, 95, 150, 205, 260],
      },
      'past-simple-tense': {
        title: isVi
          ? 'Hành động đã kết thúc trong quá khứ'
          : 'Completed action in the past',
        marks: [85],
      },
      'present-continuous-tense': {
        title: isVi
          ? 'Hành động đang diễn ra quanh hiện tại'
          : 'Action in progress around now',
        marks: [150],
      },
    } as Record<string, { title: string; marks: number[] }>
  )[point.slug]
  const nonTenseComponents = !tense
    ? extractFormulaComponents(point.formula_details[0], point.structure_form)
    : []

  return (
    <View className="rounded-xl bg-primary/5 p-4 gap-2">
      <Text className="text-sm font-semibold text-textPrimary">
        {tense?.title || (isVi ? 'Sơ đồ cấu trúc câu' : 'Sentence structure diagram')}
      </Text>
      {tense ? (
        <Svg
          viewBox="0 0 300 76"
          width="100%"
          height={96}
          accessibilityLabel={tense.title}
        >
          <Line
            x1={15}
            x2={285}
            y1={30}
            y2={30}
            stroke={colors.primary}
            strokeWidth={2}
          />
          <Line
            x1={150}
            x2={150}
            y1={12}
            y2={45}
            stroke={colors.primary}
            strokeDasharray="3 3"
          />
          {tense.marks.map((x) => (
            <Circle key={x} cx={x} cy={30} r={4} fill={colors.primary} />
          ))}
          <SvgText x={20} y={65} fontSize={11} fill={colors.textSecondary}>
            {isVi ? 'Quá khứ' : 'Past'}
          </SvgText>
          <SvgText x={127} y={65} fontSize={11} fill={colors.textSecondary}>
            {isVi ? 'Hiện tại' : 'Present'}
          </SvgText>
          <SvgText x={242} y={65} fontSize={11} fill={colors.textSecondary}>
            {isVi ? 'Tương lai' : 'Future'}
          </SvgText>
        </Svg>
      ) : nonTenseComponents.length > 0 ? (
        <FormulaComponentChips items={nonTenseComponents} />
      ) : (
        <Text className="font-mono text-base leading-7 text-primary">
          {point.structure_form ||
            point.formula_details[0]?.pattern ||
            (isVi
              ? 'Xem công thức và ví dụ bên dưới.'
              : 'See formulas and examples below.')}
        </Text>
      )}
    </View>
  )
}

export default function GrammarTheoryScreen() {
  const { i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const { slug, speaking_attempt, speaking_issue, writing_submission, writing_issue } =
      useLocalSearchParams<{
        slug: string
        speaking_attempt?: string
        speaking_issue?: string
        writing_submission?: string
        writing_issue?: string
      }>(),
    owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient()
  // Nguồn lỗi Speaking/Writing: khi có, bài luyện được tạo từ chính lỗi đó (server tự chọn chủ điểm)
  const sourceKind: RemediationKind =
    writing_submission || writing_issue ? 'WRITING' : 'SPEAKING'
  const sourceAttempt = sourceKind === 'WRITING' ? writing_submission : speaking_attempt
  const sourceIssueId = sourceKind === 'WRITING' ? writing_issue : speaking_issue
  const sourceRequested = Boolean(sourceAttempt || sourceIssueId)
  const sourceValid = Boolean(
    sourceAttempt &&
      sourceIssueId &&
      /^[a-f\d]{24}$/i.test(sourceAttempt) &&
      /^[a-f\d]{24}$/i.test(sourceIssueId),
  )
  const sourceQuery = useQuery({
    queryKey: [sourceKind === 'WRITING' ? 'writing-grammar' : 'speaking-grammar', owner, sourceAttempt],
    queryFn: () => speakingGrammarService.source(sourceAttempt!, sourceKind),
    enabled: Boolean(owner && sourceValid),
    staleTime: 30_000,
    retry: 1,
  })
  const sourceIssue = sourceQuery.data?.issues.find(
    (item) =>
      item.issue_id === sourceIssueId &&
      item.target?.theory_slug === slug &&
      item.theory_available,
  )
  const sourceError =
    sourceRequested &&
    (!sourceValid || sourceQuery.isError || (sourceQuery.isSuccess && !sourceIssue))
  const sourceLoading = sourceRequested && sourceValid && sourceQuery.isPending
  const library = useQuery({
    queryKey: ['grammar-points'],
    queryFn: () => vocabularyService.getGrammarPoints(),
    staleTime: 300000,
  })
  const point = library.data?.find((row) => row.slug === slug)
  const targets = useQuery({
    queryKey: ['grammar-theory-targets', slug, owner],
    enabled: !!owner && !!point?.practice_links.length,
    queryFn: () => grammarPracticeService.getTheoryTargets(slug),
  })
  const [starting, setStarting] = useState(''),
    [error, setError] = useState(''),
    [moreExamples, setMoreExamples] = useState(false)
  const keys = useRef<Record<string, string>>({}),
    lock = useRef(false),
    scroll = useRef<ComponentRef<typeof ScrollView>>(null),
    positions = useRef<Record<string, number>>({})
  useFocusEffect(
    useCallback(() => {
      lock.current = false
      setStarting('')
    }, []),
  )
  async function start(code: string) {
    if (
      sourceRequested &&
      (!sourceIssue ||
        sourceIssue.target?.topic_code !== code ||
        sourceIssue.availability !== 'READY')
    ) {
      setError(
        isVi
          ? 'Nguồn lỗi hoặc bài luyện hiện chưa sẵn sàng.'
          : 'The remediation source or practice topic is not ready yet.',
      )
      return
    }
    const link = targets.data?.links.find((row) => row.topic_code === code)
    if (
      !link?.topic?.is_unlocked ||
      link.topic.total_questions < 6 ||
      lock.current
    )
      return
    lock.current = true
    setStarting(code)
    setError('')
    const requestKey = sourceRequested
      ? `${sourceKind}:${sourceAttempt}:${sourceIssueId}:${code}`
      : code
    keys.current[requestKey] ||= randomUUID()
    try {
      // Server tự phân giải liên kết đã lưu và chọn chủ điểm, client không gửi topic ID
      const row = sourceRequested
        ? await speakingGrammarService.start(
            sourceAttempt!,
            sourceIssueId!,
            keys.current[requestKey],
            sourceKind,
          )
        : await grammarPracticeService.startFromTheory(slug, code, keys.current[requestKey])
      client.setQueryData(['grammar-session', owner, row.session_id], row)
      delete keys.current[requestKey]
      router.push(
        `/practice/grammar?session=${row.session_id}&theory=${encodeURIComponent(slug)}` as Href,
      )
    } catch (e) {
      setError(failureText(e))
      lock.current = false
      setStarting('')
      void targets.refetch()
    }
  }
  const links = () => (
    <Panel>
      <Text className="text-lg font-bold text-textPrimary">
        {isVi ? 'Luyện tập cấu trúc' : 'Practice this structure'}
      </Text>
      {!!error && <Notice error={error} />}
      {sourceLoading ? <Loading /> : null}
      {sourceError && !sourceLoading ? (
        <Notice
          error={
            isVi
              ? 'Không xác minh được nguồn lỗi Speaking/Writing cho bài luyện này; chỉ có thể đọc lý thuyết.'
              : 'Could not verify the Speaking/Writing source for this exercise; theory remains available.'
          }
          onRetry={sourceValid ? () => void sourceQuery.refetch() : undefined}
        />
      ) : null}
      <Text className="text-sm leading-6 text-textSecondary">
        {isVi
          ? 'Mở bài luyện thuộc đúng chủ điểm đã được liên kết với cấu trúc này.'
          : 'Open a practice session linked directly to this grammar structure.'}
      </Text>
      {!owner ? (
        <Text className="text-textSecondary">
          {isVi ? 'Hãy đăng nhập để luyện tập.' : 'Sign in to start practicing.'}
        </Text>
      ) : targets.isFetching ? (
        <Loading />
      ) : targets.error ? (
        <Notice
          error={failureText(targets.error)}
          onRetry={() => void targets.refetch()}
        />
      ) : targets.data?.links.length ? (
        targets.data.links.map((link) => (
          <Action
            key={link.topic_code}
            secondary
            label={
              isVi
                ? link.scope_vi || link.topic?.name_vi || link.topic?.name_en || tUi('Luyện tập chủ điểm này')
                : link.scope_en || link.topic?.name_en || link.topic?.name_vi || tUi('Luyện tập chủ điểm này')
            }
            disabled={
              !!starting ||
              !link.topic?.is_unlocked ||
              (link.topic?.total_questions || 0) < 6 ||
              (sourceRequested &&
                (sourceLoading ||
                  sourceError ||
                  sourceIssue?.target?.topic_code !== link.topic_code ||
                  sourceIssue?.availability !== 'READY'))
            }
            busy={starting === link.topic_code}
            onPress={() => void start(link.topic_code)}
          />
        ))
      ) : (
        <Text className="text-textSecondary">
          {isVi
            ? 'Chưa có bài luyện được liên kết. Bạn có thể tra cứu toàn bộ nội dung bên trên.'
            : 'No linked practice exercises yet. You can review all theory sections above.'}
        </Text>
      )}
    </Panel>
  )
  if (library.isPending)
    return (
      <SafeAreaView className="flex-1 bg-background">
        <Loading />
      </SafeAreaView>
    )
  if (library.error)
    return (
      <SafeAreaView className="flex-1 bg-background p-4">
        <Notice
          error={failureText(library.error)}
          onRetry={() => void library.refetch()}
        />
      </SafeAreaView>
    )
  if (!point)
    return (
      <SafeAreaView className="flex-1 bg-background p-4">
        <Notice
          error={
            isVi
              ? 'Không tìm thấy cấu trúc ngữ pháp.'
              : 'Grammar structure not found.'
          }
          onRetry={() => router.back()}
        />
      </SafeAreaView>
    )
  const sections = [
    { id: 'overview', label: isVi ? 'Khi nào dùng?' : 'When to use' },
    { id: 'formulas', label: isVi ? 'Công thức' : 'Formulas' },
    { id: 'examples', label: isVi ? 'Ví dụ' : 'Examples' },
    { id: 'notes', label: isVi ? 'Lưu ý & lỗi thường gặp' : 'Notes & common mistakes' },
    { id: 'practice', label: isVi ? 'Luyện tập cấu trúc' : 'Practice structure' },
  ]
  const allPatternsText = [
    point.structure_form || '',
    ...point.formula_details.map((f) => f.pattern || ''),
  ].join(' ')
  return (
    <SafeAreaView
      edges={Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined}
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 border-b border-border/70 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={6}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={isVi ? 'Quay lại' : 'Back'}
          className="flex-row items-center gap-2 min-h-[40px] pr-3"
        >
          <View className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60">
            <ArrowLeft size={18} color={colors.textPrimary} />
          </View>
          <Text className="text-sm font-bold text-textPrimary">
            {isVi ? 'Quay lại' : 'Back'}
          </Text>
        </TouchableOpacity>
        {Boolean(point.cefr_level) ? (
          <View className="px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/20">
            <Text className="text-[11px] font-black text-primary">
              {point.cefr_level}
            </Text>
          </View>
        ) : null}
      </View>
      <View className="flex-1 bg-background">
        <ScrollView
          ref={scroll}
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
        >
        {sourceIssue && sourceQuery.data ? (
          <SpeakingGrammarSourceBanner
            source={{
              source_kind: sourceKind,
              attempt_id: sourceQuery.data.attempt_id,
              exercise_id: sourceQuery.data.exercise_id,
              exercise_title: sourceQuery.data.exercise_title,
              issue_id: sourceIssue.issue_id,
              turn_number: sourceIssue.turn_number,
              original: sourceIssue.original,
              corrected: sourceIssue.corrected,
              category: sourceIssue.category,
              explanation: sourceIssue.explanation,
              recorded_at: sourceQuery.data.recorded_at,
              mapping_version: sourceQuery.data.mapping_version,
              rule_code: sourceIssue.target?.rule_code || '',
              topic_code: sourceIssue.target?.topic_code || '',
              theory_slug: sourceIssue.target?.theory_slug ?? null,
            }}
          />
        ) : null}
        <Text
          accessibilityRole="header"
          className="text-2xl font-bold text-textPrimary"
        >
          {isVi ? point.title_vi || point.title_en : point.title_en || point.title_vi}
        </Text>
        <Text className="text-sm text-textSecondary">
          {point.title_en} · {point.cefr_level}
        </Text>
        <Text className="text-base leading-7 text-textSecondary">
          {isVi
            ? point.description_vi || point.description_en
            : point.description_en || point.description_vi}
        </Text>
        <View className="gap-2">
          <Text className="text-[11px] font-extrabold uppercase tracking-wider text-textTertiary">
            {isVi ? 'Trong bài này' : 'In this lesson'}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
          >
            {sections.map((section, i) => (
              <TouchableOpacity
                key={section.id}
                activeOpacity={0.75}
                accessibilityRole="button"
                onPress={() =>
                  scroll.current?.scrollTo({
                    y: Math.max(0, (positions.current[section.id] || 0) - 12),
                    animated: true,
                  })
                }
                className="flex-row items-center gap-1.5 px-3 py-2 rounded-full bg-surface border border-border/80"
              >
                <Text className="text-[11px] font-black text-primary">
                  0{i + 1}
                </Text>
                <Text className="text-xs font-bold text-textPrimary">
                  {section.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        <View
          onLayout={(event) => {
            positions.current.overview = event.nativeEvent.layout.y
          }}
        >
          <Panel>
            <Text className="text-xl font-bold text-textPrimary">
              {isVi ? 'Khi nào dùng?' : 'When to use'}
            </Text>
            <Diagram point={point} isVi={isVi} />
            {!!point.image_url && (
              <Image
                source={{ uri: resolveMediaUrl(point.image_url) }}
                contentFit="contain"
                style={{ height: 180, width: '100%' }}
                accessibilityLabel={
                  isVi ? `Minh họa ${point.title_vi}` : `Illustration for ${point.title_en}`
                }
              />
            )}
            <Text className="text-base leading-7 text-textSecondary">
              {isVi ? point.rule_vi || point.rule_en : point.rule_en || point.rule_vi}
            </Text>
          </Panel>
        </View>
        <View
          onLayout={(event) => {
            positions.current.formulas = event.nativeEvent.layout.y
          }}
          className="gap-3"
        >
          <Text className="text-xl font-bold text-textPrimary">
            {isVi ? 'Công thức' : 'Formulas'}
          </Text>
          <FormulaSymbolLegend patternsText={allPatternsText} isVi={isVi} />
          {point.formula_details.length ? (
            point.formula_details.map((form, i) => (
              <Formula
                key={form.form_type + '-' + i}
                form={form}
                initial={i === 0}
                isVi={isVi}
              />
            ))
          ) : (
            <Panel>
              <Text className="font-mono text-primary leading-7">
                {point.structure_form}
              </Text>
              <FormulaComponentChips
                items={extractFormulaComponents(undefined, point.structure_form)}
              />
            </Panel>
          )}
        </View>
        <View
          onLayout={(event) => {
            positions.current.examples = event.nativeEvent.layout.y
          }}
        >
          <Panel>
            <Text className="text-xl font-bold text-textPrimary">
              {isVi ? 'Ví dụ trong ngữ cảnh' : 'Examples in context'}
            </Text>
            {point.examples
              .slice(0, moreExamples ? undefined : 2)
              .map((ex, i) => {
                const exWithMeta = ex as typeof ex & {
                  highlight?: string
                  explanation?: string
                }
                return (
                  <Example
                    key={i}
                    en={ex.sentence_en}
                    vi={ex.sentence_vi}
                    highlight={
                      typeof exWithMeta.highlight === 'string'
                        ? exWithMeta.highlight
                        : undefined
                    }
                    explanation={
                      typeof exWithMeta.explanation === 'string'
                        ? exWithMeta.explanation
                        : undefined
                    }
                  />
                )
              })}
            {point.examples.length > 2 && (
              <Action
                secondary
                label={
                  moreExamples
                    ? isVi
                      ? 'Thu gọn ví dụ'
                      : 'Show fewer examples'
                    : isVi
                      ? `Xem thêm ${point.examples.length - 2} ví dụ`
                      : `Show ${point.examples.length - 2} more examples`
                }
                onPress={() => setMoreExamples(!moreExamples)}
              />
            )}
          </Panel>
        </View>
        <View
          onLayout={(event) => {
            positions.current.notes = event.nativeEvent.layout.y
          }}
        >
          <Panel>
            <Text className="text-xl font-bold text-textPrimary">
              {isVi ? 'Lưu ý & lỗi thường gặp' : 'Notes & common mistakes'}
            </Text>
            <Text className="text-base text-textSecondary leading-7">
              {point.common_mistakes ||
                (isVi
                  ? 'Chưa có ghi chú lỗi riêng cho cấu trúc này.'
                  : 'No specific mistake notes recorded for this structure yet.')}
            </Text>
            {!!point.usage_notes && (
              <Text className="text-base text-textSecondary leading-7">
                {point.usage_notes}
              </Text>
            )}
          </Panel>
        </View>
        <View
          onLayout={(event) => {
            positions.current.practice = event.nativeEvent.layout.y
          }}
        >
          {links()}
        </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
