// Banner nguồn lỗi: phiên Grammar này được tạo để khắc phục lỗi Speaking/Writing nào (đồng bộ với Web).
import { Text, TouchableOpacity, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import type { SpeakingGrammarSource } from '@/features/practice/types/grammar.practice'

export function speakingResultHref(source: Pick<SpeakingGrammarSource, 'attempt_id' | 'source_kind'>): Href {
  const route = source.source_kind === 'WRITING' ? 'writing-result' : 'speaking-result'
  return `/practice/${route}?submission_id=${encodeURIComponent(source.attempt_id)}` as Href
}

export function SpeakingGrammarSourceBanner({ source }: { source: SpeakingGrammarSource }) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const writing = source.source_kind === 'WRITING'
  const skill = writing ? 'Writing' : 'Speaking'
  const date = new Date(source.recorded_at)
  const when = Number.isFinite(date.getTime())
    ? ` · ${new Intl.DateTimeFormat(vi ? 'vi-VN' : 'en-US', {
        timeZone: 'Asia/Ho_Chi_Minh',
        dateStyle: 'medium',
        timeStyle: 'medium',
      }).format(date)} (UTC+7)`
    : ''
  return (
    <View
      accessibilityRole="summary"
      className="mx-3 mt-3 gap-1.5 rounded-2xl border border-primary/20 bg-primary/5 p-3.5"
    >
      <Text className="text-sm font-bold text-textPrimary">
        {vi ? `Luyện từ lỗi ${skill} của bạn` : `Practice from your ${skill} feedback`}
      </Text>
      <Text selectable className="text-sm text-textPrimary">
        “{source.original}” → “{source.corrected}”
      </Text>
      <Text className="text-xs text-textSecondary">
        {source.exercise_title}
        {source.turn_number && !writing ? ` · ${vi ? 'Lượt' : 'Turn'} ${source.turn_number}` : ''}
        {when}
      </Text>
      <Text className="text-xs text-textSecondary">
        {writing
          ? vi
            ? 'Bài Grammar giúp củng cố kiến thức. Hãy viết lại để kiểm tra khả năng vận dụng.'
            : 'Grammar practice reinforces knowledge. Rewrite to check your written use.'
          : vi
            ? 'Làm đúng bài Grammar giúp củng cố kiến thức. Hãy nói lại để kiểm tra khả năng vận dụng.'
            : 'Correct Grammar answers reinforce knowledge. Record again to check your spoken use.'}
      </Text>
      <TouchableOpacity
        accessibilityRole="link"
        onPress={() => router.push(speakingResultHref(source))}
        className="self-start py-1.5"
      >
        <Text className="text-xs font-bold text-primary underline">
          {vi ? `Quay lại kết quả ${skill}` : `Back to ${skill} result`}
        </Text>
      </TouchableOpacity>
    </View>
  )
}
