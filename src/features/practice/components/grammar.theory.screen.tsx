import { useCallback, useRef, useState, type ComponentRef } from 'react'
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
}: {
  form: BackendGrammarFormulaDetail
  initial: boolean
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
                  ? 'Thu gọn ví dụ'
                  : `Xem thêm ${form.examples.length - 1} ví dụ`
              }
              onPress={() => setAll(!all)}
            />
          )}
        </>
      )}
    </Panel>
  )
}
function Diagram({ point }: { point: BackendGrammarPoint }) {
  const tense = (
    {
      'present-simple-tense': {
        title: 'Thói quen lặp lại theo thời gian',
        marks: [40, 95, 150, 205, 260],
      },
      'past-simple-tense': {
        title: 'Hành động đã kết thúc trong quá khứ',
        marks: [85],
      },
      'present-continuous-tense': {
        title: 'Hành động đang diễn ra quanh hiện tại',
        marks: [150],
      },
    } as Record<string, { title: string; marks: number[] }>
  )[point.slug]
  return (
    <View className="rounded-xl bg-primary/5 p-4 gap-2">
      <Text className="text-sm font-semibold text-textPrimary">
        {tense?.title || 'Sơ đồ cấu trúc câu'}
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
            Quá khứ
          </SvgText>
          <SvgText x={127} y={65} fontSize={11} fill="#475569">
            Hiện tại
          </SvgText>
          <SvgText x={242} y={65} fontSize={11} fill="#475569">
            Tương lai
          </SvgText>
        </Svg>
      ) : (
        <Text className="font-mono text-base leading-7 text-primary">
          {point.structure_form ||
            point.formula_details[0]?.pattern ||
            'Xem công thức và ví dụ bên dưới.'}
        </Text>
      )}
    </View>
  )
}
export default function GrammarTheoryScreen() {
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
        Luyện tập cấu trúc
      </Text>
      {!!error && <Notice error={error} />}
      <Text className="text-sm leading-6 text-textSecondary">
        Mở bài luyện thuộc đúng chủ điểm đã được liên kết với cấu trúc này.
      </Text>
      {!owner ? (
        <Text className="text-textSecondary">Hãy đăng nhập để luyện tập.</Text>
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
            label={link.scope_vi || link.topic?.name_vi || link.topic_code}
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
          Chưa có bài luyện được liên kết. Bạn có thể tra cứu toàn bộ nội dung
          bên trên.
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
        error="Không tìm thấy cấu trúc ngữ pháp."
        onRetry={() => router.back()}
      />
    )
  const sections = [
    { id: 'overview', label: 'Khi nào dùng?' },
    { id: 'formulas', label: 'Công thức' },
    { id: 'examples', label: 'Ví dụ' },
    { id: 'notes', label: 'Lưu ý & lỗi thường gặp' },
    { id: 'practice', label: 'Luyện tập cấu trúc' },
  ]
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="p-3 border-b border-border bg-surface">
        <Action
          label="Về thư viện lý thuyết"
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
          {point.title_vi || point.title_en}
        </Text>
        <Text className="text-sm text-textSecondary">
          {point.title_en} · {point.cefr_level}
        </Text>
        <Text className="text-base leading-7 text-textSecondary">
          {point.description_vi || point.description_en}
        </Text>
        <Panel>
          <Text className="font-semibold text-textPrimary">Trong bài này</Text>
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
              Khi nào dùng?
            </Text>
            <Diagram point={point} />
            {!!point.image_url && (
              <Image
                source={{ uri: resolveMediaUrl(point.image_url) }}
                contentFit="contain"
                style={{ height: 180, width: '100%' }}
                accessibilityLabel={`Minh họa ${point.title_vi}`}
              />
            )}
            <Text className="text-base leading-7 text-textSecondary">
              {point.rule_vi || point.rule_en}
            </Text>
          </Panel>
        </View>
        <View
          onLayout={(event) => {
            positions.current.formulas = event.nativeEvent.layout.y
          }}
          className="gap-3"
        >
          <Text className="text-xl font-bold text-textPrimary">Công thức</Text>
          {point.formula_details.length ? (
            point.formula_details.map((form, i) => (
              <Formula
                key={form.form_type + '-' + i}
                form={form}
                initial={i === 0}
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
              Ví dụ trong ngữ cảnh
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
                    ? 'Thu gọn ví dụ'
                    : `Xem thêm ${point.examples.length - 2} ví dụ`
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
              Lưu ý & lỗi thường gặp
            </Text>
            <Text className="text-base text-textSecondary leading-7">
              {point.common_mistakes ||
                'Chưa có ghi chú lỗi riêng cho cấu trúc này.'}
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
