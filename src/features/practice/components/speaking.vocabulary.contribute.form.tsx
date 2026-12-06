// Biểu mẫu đóng góp từ mới vào từ điển hệ thống khi từ đã nói chưa có trong từ điển (đồng bộ với Web).
import { useState } from 'react'
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { PlusCircle } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  speakingVocabularyService,
  type SpeakingWordDetail,
} from '@/features/practice/services/speaking.vocabulary.service'

const LEXICAL_TYPES = [
  ['word', 'Word'],
  ['phrase', 'Phrase'],
  ['phrasal_verb', 'Phrasal verb'],
  ['idiom', 'Idiom'],
  ['collocation', 'Collocation'],
] as const
const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const
const PARTS_OF_SPEECH = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'preposition',
  'conjunction',
  'pronoun',
  'phrase',
] as const

const splitCommaList = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

function Chips<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: {
  options: readonly T[]
  value: T
  onChange: (next: T) => void
  disabled?: boolean
}) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {options.map((option) => (
        <TouchableOpacity
          key={option}
          disabled={disabled}
          accessibilityRole="button"
          onPress={() => onChange(option)}
          className={`px-2.5 py-1 rounded-lg border ${
            value === option ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/70'
          }`}
        >
          <Text
            className={`text-[11px] font-bold ${
              value === option ? 'text-primaryForeground' : 'text-textSecondary'
            }`}
          >
            {option}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  )
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  maxLength,
  editable = true,
}: {
  label: string
  value: string
  onChangeText: (text: string) => void
  placeholder?: string
  multiline?: boolean
  maxLength?: number
  editable?: boolean
}) {
  const { colors } = useTheme()
  return (
    <View className="gap-1">
      <Text className="text-[11px] font-bold text-textSecondary">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textTertiary}
        multiline={multiline}
        maxLength={maxLength}
        editable={editable}
        className="border border-border/70 rounded-xl px-3 py-2 text-sm text-textPrimary bg-surface"
        style={multiline ? { minHeight: 64, textAlignVertical: 'top' } : undefined}
      />
    </View>
  )
}

export function SpeakingVocabularyContributeForm({
  initialWord,
  vi,
  disabled,
  onCreated,
}: {
  initialWord: string
  vi: boolean
  disabled?: boolean
  onCreated: (created: SpeakingWordDetail) => void
}) {
  const { colors } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const [word, setWord] = useState(initialWord)
  const [lexicalType, setLexicalType] = useState<string>('word')
  const [cefrLevel, setCefrLevel] = useState<string>('B1')
  const [pronunciation, setPronunciation] = useState('')
  const [partOfSpeech, setPartOfSpeech] = useState<string>('noun')
  const [shortMeaningVi, setShortMeaningVi] = useState('')
  const [definitionVi, setDefinitionVi] = useState('')
  const [exampleEn, setExampleEn] = useState('')
  const [exampleVi, setExampleVi] = useState('')
  const [synonyms, setSynonyms] = useState('')
  const [antonyms, setAntonyms] = useState('')
  const [collocations, setCollocations] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  const canSubmit = Boolean(word.trim() && definitionVi.trim() && !pending && !disabled)

  const submit = async () => {
    if (!canSubmit) return
    setPending(true)
    setError('')
    try {
      const created = await speakingVocabularyService.contribute({
        word: word.trim(),
        lexical_type: lexicalType,
        cefr_level: cefrLevel,
        pronunciation: pronunciation.trim() || undefined,
        meanings: [
          {
            part_of_speech: partOfSpeech,
            definition_vi: definitionVi.trim(),
            short_meaning_vi: shortMeaningVi.trim() || undefined,
            synonyms: splitCommaList(synonyms),
            antonyms: splitCommaList(antonyms),
            collocations: splitCommaList(collocations),
            examples:
              exampleEn.trim() || exampleVi.trim()
                ? [{ sentence_en: exampleEn.trim(), sentence_vi: exampleVi.trim() }]
                : [],
          },
        ],
      })
      onCreated(created)
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : vi
            ? 'Chưa gửi được đóng góp. Hãy thử lại.'
            : 'Could not submit the contribution. Please retry.',
      )
    } finally {
      setPending(false)
    }
  }

  if (!expanded) {
    return (
      <View className="gap-2 rounded-2xl border border-warning/30 bg-warningSoft p-3.5">
        <Text className="text-sm text-textPrimary leading-5">
          {vi
            ? `Từ “${initialWord}” không có trong từ điển hệ thống. Bạn có muốn đóng góp từ này bổ sung vào từ điển hệ thống không?`
            : `“${initialWord}” is not in the system dictionary. Would you like to contribute this word to the system dictionary?`}
        </Text>
        <Text className="text-xs text-textSecondary">
          {vi
            ? 'Hệ thống sẽ tự động tạo phát âm US & UK, lưu vào Sổ tay của bạn và gửi quản trị viên duyệt.'
            : 'The system will auto-generate US & UK audio, save it to your notebook, and submit it for admin review.'}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={disabled}
          onPress={() => {
            setWord(initialWord)
            setExpanded(true)
          }}
          className="flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border border-warning/40 bg-surface"
        >
          <PlusCircle size={15} color={colors.primary} />
          <Text className="text-xs font-bold text-primary">
            {vi ? 'Đóng góp từ này vào từ điển' : 'Contribute this word'}
          </Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View className="gap-3 rounded-2xl border border-border/80 bg-surfaceSubtle/50 p-3.5">
      <Text className="text-sm font-black text-textPrimary">
        {vi ? 'Đóng góp từ vựng mới vào hệ thống' : 'Contribute new dictionary entry'}
      </Text>
      <ScrollView nestedScrollEnabled style={{ maxHeight: 360 }} contentContainerStyle={{ gap: 10 }}>
        <Field
          label={vi ? 'Từ / cụm từ' : 'Word / phrase'}
          value={word}
          onChangeText={setWord}
          maxLength={120}
          editable={!pending}
        />
        <Field
          label={vi ? 'Phiên âm IPA' : 'IPA pronunciation'}
          value={pronunciation}
          onChangeText={setPronunciation}
          placeholder="/ˈeksəmpl/"
          editable={!pending}
        />
        <Text className="text-[11px] font-bold text-textSecondary">
          {vi ? 'Loại mục từ' : 'Lexical type'}
        </Text>
        <Chips
          options={LEXICAL_TYPES.map(([id]) => id)}
          value={lexicalType}
          onChange={setLexicalType}
          disabled={pending}
        />
        <Text className="text-[11px] font-bold text-textSecondary">CEFR</Text>
        <Chips options={CEFR_LEVELS} value={cefrLevel as (typeof CEFR_LEVELS)[number]} onChange={setCefrLevel} disabled={pending} />
        <Text className="text-[11px] font-bold text-textSecondary">
          {vi ? 'Từ loại' : 'Part of speech'}
        </Text>
        <Chips options={PARTS_OF_SPEECH} value={partOfSpeech as (typeof PARTS_OF_SPEECH)[number]} onChange={setPartOfSpeech} disabled={pending} />
        <Field
          label={vi ? 'Nghĩa ngắn (tiếng Việt)' : 'Short meaning (Vietnamese)'}
          value={shortMeaningVi}
          onChangeText={setShortMeaningVi}
          editable={!pending}
        />
        <Field
          label={vi ? 'Định nghĩa (tiếng Việt) *' : 'Definition (Vietnamese) *'}
          value={definitionVi}
          onChangeText={setDefinitionVi}
          multiline
          editable={!pending}
        />
        <Field
          label={vi ? 'Câu ví dụ (tiếng Anh)' : 'Example sentence (English)'}
          value={exampleEn}
          onChangeText={setExampleEn}
          multiline
          editable={!pending}
        />
        <Field
          label={vi ? 'Câu ví dụ (tiếng Việt)' : 'Example sentence (Vietnamese)'}
          value={exampleVi}
          onChangeText={setExampleVi}
          multiline
          editable={!pending}
        />
        <Field
          label={vi ? 'Đồng nghĩa (cách nhau bằng dấu phẩy)' : 'Synonyms (comma separated)'}
          value={synonyms}
          onChangeText={setSynonyms}
          editable={!pending}
        />
        <Field
          label={vi ? 'Trái nghĩa (cách nhau bằng dấu phẩy)' : 'Antonyms (comma separated)'}
          value={antonyms}
          onChangeText={setAntonyms}
          editable={!pending}
        />
        <Field
          label="Collocations"
          value={collocations}
          onChangeText={setCollocations}
          editable={!pending}
        />
      </ScrollView>
      {error ? (
        <View className="rounded-xl border border-error/25 bg-errorSoft px-3 py-2">
          <Text accessibilityRole="alert" className="text-xs text-error">
            {error}
          </Text>
        </View>
      ) : null}
      <View className="flex-row gap-2">
        <TouchableOpacity
          disabled={pending}
          onPress={() => setExpanded(false)}
          className="flex-1 py-2.5 rounded-xl border border-border items-center"
        >
          <Text className="text-xs font-bold text-textSecondary">{vi ? 'Hủy' : 'Cancel'}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          disabled={!canSubmit}
          onPress={() => void submit()}
          className={`flex-1 py-2.5 rounded-xl bg-primary items-center ${canSubmit ? '' : 'opacity-50'}`}
        >
          {pending ? (
            <ActivityIndicator size="small" color={colors.primaryForeground} />
          ) : (
            <Text className="text-xs font-bold text-primaryForeground">
              {vi ? 'Gửi đóng góp và lưu từ' : 'Submit and save word'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  )
}
