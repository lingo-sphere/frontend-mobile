import { useCallback, useRef, useState, type ComponentRef } from 'react'
import { useTranslation } from 'react-i18next'
import { ScrollView, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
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
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  vocabularyService,
  type BackendGrammarPoint,
  type BackendGrammarFormulaDetail,
} from '@/features/vocabulary/services/vocabulary.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { grammarPracticeService } from '@/features/practice/services/grammar.practice.service'
import { Action, Loading, Notice, Panel, failureText } from '@/features/practice/components/practice.ui'

function Example({
  en,
  vi,
  highlight,
}: {
  en: string
  vi?: string
  highlight?: string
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
      {!!vi && (
        <Text className="text-sm leading-6 text-textSecondary">{vi}</Text>
      )}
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
          {!!form.explanation && (
            <Text className="text-sm text-textSecondary leading-6">
              {form.explanation}
            </Text>
          )}
          {form.examples.slice(0, all ? undefined : 1).map((ex, i) => (
            <Example
              key={i}
              en={ex.sentence_en}
              vi={ex.sentence_vi}
              highlight={
                typeof ex.highlight === 'string' ? ex.highlight : undefined
              }
            />
          ))}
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
                    : `Show ${form.examples.length - 1} more ${form.examples.length - 1 === 1 ? 'example' : 'examples'}`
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
          : 'Action happening around now',
        marks: [150],
      },
    } as Record<string, { title: string; marks: number[] }>
  )[point.slug]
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
            stroke="#047857"
            strokeWidth={2}
          />
          <Line
            x1={150}
            x2={150}
            y1={12}
            y2={45}
            stroke="#047857"
            strokeDasharray="3 3"
          />
          {tense.marks.map((x) => (
            <Circle key={x} cx={x} cy={30} r={4} fill="#047857" />
          ))}
          <SvgText x={20} y={65} fontSize={11} fill="#475569">
            {isVi ? 'Quá khứ' : 'Past'}
          </SvgText>
          <SvgText x={127} y={65} fontSize={11} fill="#475569">
            {isVi ? 'Hiện tại' : 'Present'}
          </SvgText>
          <SvgText x={242} y={65} fontSize={11} fill="#475569">
            {isVi ? 'Tương lai' : 'Future'}
          </SvgText>
        </Svg>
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
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { slug } = useLocalSearchParams<{ slug: string }>(),
    owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient()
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
    keys.current[code] ||= randomUUID()
    try {
      const row = await grammarPracticeService.startFromTheory(
        slug,
        code,
        keys.current[code],
      )
      client.setQueryData(['grammar-session', owner, row.session_id], row)
      delete keys.current[code]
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
      <Text className="text-sm leading-6 text-textSecondary">
        {isVi
          ? 'Mở bài luyện thuộc đúng chủ điểm đã được liên kết với cấu trúc này.'
          : 'Open practice exercises linked to this grammar structure.'}
      </Text>
      {!owner ? (
        <Text className="text-textSecondary">
          {isVi ? 'Hãy đăng nhập để luyện tập.' : 'Please sign in to practice.'}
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
                ? link.scope_vi || link.topic?.name_vi || link.topic_code
                : link.topic?.name_en || link.scope_vi || link.topic?.name_vi || link.topic_code
            }
            disabled={
              !!starting ||
              !link.topic?.is_unlocked ||
              (link.topic?.total_questions || 0) < 6
            }
            busy={starting === link.topic_code}
            onPress={() => void start(link.topic_code)}
          />
        ))
      ) : (
        <Text className="text-textSecondary">
          {isVi
            ? 'Chưa có bài luyện được liên kết. Bạn có thể tra cứu toàn bộ nội dung bên trên.'
            : 'No linked practice exercises yet. You can review the full theory above.'}
        </Text>
      )}
    </Panel>
  )
  if (library.isPending) return <Loading />
  if (library.error)
    return (
      <Notice
        error={failureText(library.error)}
        onRetry={() => void library.refetch()}
      />
    )
  if (!point)
    return (
      <Notice
        error={isVi ? 'Không tìm thấy cấu trúc ngữ pháp.' : 'Grammar structure not found.'}
        onRetry={() => router.back()}
      />
    )
  const sections = [
    { id: 'overview', label: isVi ? 'Khi nào dùng?' : 'When to use?' },
    { id: 'formulas', label: isVi ? 'Công thức' : 'Formulas' },
    { id: 'examples', label: isVi ? 'Ví dụ' : 'Examples' },
    { id: 'notes', label: isVi ? 'Lưu ý & lỗi thường gặp' : 'Notes & common mistakes' },
    { id: 'practice', label: isVi ? 'Luyện tập cấu trúc' : 'Practice' },
  ]
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="p-3 border-b border-border bg-surface">
        <Action
          label={isVi ? 'Về thư viện lý thuyết' : 'Back to Theory Library'}
          secondary
          onPress={() => router.back()}
        />
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}
      >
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
          {isVi ? point.description_vi || point.description_en : point.description_en || point.description_vi}
        </Text>
        <Panel>
          <Text className="font-semibold text-textPrimary">
            {isVi ? 'Trong bài này' : 'In this lesson'}
          </Text>
          {sections.map((section, i) => (
            <Action
              key={section.id}
              secondary
              label={`0${i + 1} ${section.label}`}
              onPress={() =>
                scroll.current?.scrollTo({
                  y: Math.max(0, (positions.current[section.id] || 0) - 12),
                  animated: true,
                })
              }
            />
          ))}
        </Panel>
        <View
          onLayout={(event) => {
            positions.current.overview = event.nativeEvent.layout.y
          }}
        >
          <Panel>
            <Text className="text-xl font-bold text-textPrimary">
              {isVi ? 'Khi nào dùng?' : 'When to use?'}
            </Text>
            <Diagram point={point} isVi={isVi} />
            {!!point.image_url && (
              <Image
                source={{ uri: resolveMediaUrl(point.image_url) }}
                contentFit="contain"
                style={{ height: 180, width: '100%' }}
                accessibilityLabel={
                  isVi
                    ? `Minh họa ${point.title_vi}`
                    : `Illustration for ${point.title_en || point.title_vi}`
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
              .map((ex, i) => (
                <Example
                  key={i}
                  en={ex.sentence_en}
                  vi={ex.sentence_vi}
                  highlight={
                    typeof ex.highlight === 'string' ? ex.highlight : undefined
                  }
                />
              ))}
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
                      : `Show ${point.examples.length - 2} more ${point.examples.length - 2 === 1 ? 'example' : 'examples'}`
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
                  : 'No specific mistake notes for this structure yet.')}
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
    </SafeAreaView>
  )
}
