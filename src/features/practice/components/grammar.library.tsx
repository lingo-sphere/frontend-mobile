import { useMemo, useState } from 'react'
import { Text, View } from 'react-native'
import { router, type Href } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import {
  Action,
  Loading,
  Notice,
  Pages,
  Panel,
  SearchField,
  Tabs,
  failureText,
} from '@/features/practice/components/practice.ui'

const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  VERB_TENSES: { vi: 'Các thì động từ', en: 'Verb Tenses' },
  TENSES: { vi: 'Các thì', en: 'Tenses' },
  MODALS: { vi: 'Động từ khuyết thiếu', en: 'Modal Verbs' },
  MODAL_VERBS: { vi: 'Động từ khuyết thiếu', en: 'Modal Verbs' },
  PASSIVE_VOICE: { vi: 'Câu bị động', en: 'Passive Voice' },
  CONDITIONALS: { vi: 'Câu điều kiện', en: 'Conditionals' },
  CONDITIONAL_SENTENCES: { vi: 'Câu điều kiện', en: 'Conditionals' },
  RELATIVE_CLAUSES: { vi: 'Mệnh đề quan hệ', en: 'Relative Clauses' },
  CLAUSES: { vi: 'Mệnh đề', en: 'Clauses' },
  REPORTED_SPEECH: { vi: 'Câu tường thuật', en: 'Reported Speech' },
  PREPOSITIONS: { vi: 'Giới từ', en: 'Prepositions' },
  ARTICLES: { vi: 'Mạo từ', en: 'Articles' },
  DETERMINERS: { vi: 'Từ hạn định', en: 'Determiners' },
  QUANTIFIERS: { vi: 'Lượng từ', en: 'Quantifiers' },
  NOUNS: { vi: 'Danh từ', en: 'Nouns' },
  PRONOUNS: { vi: 'Đại từ', en: 'Pronouns' },
  ADJECTIVES: { vi: 'Tính từ', en: 'Adjectives' },
  ADVERBS: { vi: 'Trạng từ', en: 'Adverbs' },
  ADJECTIVES_ADVERBS: { vi: 'Tính từ & Trạng từ', en: 'Adjectives & Adverbs' },
  CONJUNCTIONS: { vi: 'Liên từ', en: 'Conjunctions' },
  COMPARISONS: { vi: 'Câu so sánh', en: 'Comparisons' },
  GERUNDS_INFINITIVES: { vi: 'Danh động từ & Động từ nguyên mẫu', en: 'Gerunds & Infinitives' },
  GERUNDS_AND_INFINITIVES: { vi: 'Danh động từ & Động từ nguyên mẫu', en: 'Gerunds & Infinitives' },
  SENTENCE_STRUCTURE: { vi: 'Cấu trúc câu', en: 'Sentence Structure' },
  SUBJECT_VERB_AGREEMENT: { vi: 'Hòa hợp Chủ ngữ - Động từ', en: 'Subject-Verb Agreement' },
  QUESTIONS: { vi: 'Câu hỏi', en: 'Questions' },
  PHRASAL_VERBS: { vi: 'Cụm động từ', en: 'Phrasal Verbs' },
  WORD_FORMS: { vi: 'Từ loại', en: 'Word Forms' },
  PARTS_OF_SPEECH: { vi: 'Từ loại', en: 'Parts of Speech' },
  SUBJUNCTIVE: { vi: 'Thức giả định', en: 'Subjunctive' },
  INVERSION: { vi: 'Câu đảo ngữ', en: 'Inversion' },
  PARTICIPLES: { vi: 'Phân từ', en: 'Participles' },
  CAUSATIVES: { vi: 'Câu cầu khiến', en: 'Causatives' },
}

function formatCategoryLabel(raw: string, isVi: boolean): string {
  const normalizedKey = raw.trim().toUpperCase().replace(/[\s-]+/g, '_')
  const mapped = CATEGORY_LABELS[normalizedKey]
  if (mapped) return isVi ? mapped.vi : mapped.en
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export const grammarSearch = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

export function GrammarLibrary() {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const [search, setSearch] = useState(''),
    [category, setCategory] = useState(''),
    [cefr, setCefr] = useState(''),
    [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['grammar-points'],
    queryFn: () => vocabularyService.getGrammarPoints(),
    staleTime: 300000,
  })
  const categories = [...new Set(query.data?.map((row) => row.category) || [])]
  const rows = useMemo(
    () =>
      query.data?.filter(
        (row) =>
          (!category || row.category === category) &&
          (!cefr || row.cefr_level === cefr) &&
          (!search ||
            grammarSearch(
              `${row.title_vi} ${row.title_en} ${row.structure_form || ''}`,
            ).includes(grammarSearch(search))),
      ) || [],
    [query.data, search, category, cefr],
  )
  const totalPages = Math.max(1, Math.ceil(rows.length / 9)),
    current = Math.min(page, totalPages)
  const hasActiveFilters = Boolean(search.trim() || category || cefr)
  const clearFilters = () => {
    setSearch('')
    setCategory('')
    setCefr('')
    setPage(1)
  }

  return (
    <>
      <SearchField
        placeholder={isVi ? 'Tìm cấu trúc ngữ pháp…' : 'Search grammar structures…'}
        value={search}
        onChange={(value) => {
          setSearch(value)
          setPage(1)
        }}
      />
      <Tabs
        value={category}
        onChange={(value) => {
          setCategory(value)
          setPage(1)
        }}
        items={[
          { key: '', label: isVi ? 'Tất cả chủ điểm' : 'All categories' },
          ...categories.map((key) => ({
            key,
            label: formatCategoryLabel(key, isVi),
          })),
        ]}
      />
      <Tabs
        value={cefr}
        onChange={(value) => {
          setCefr(value)
          setPage(1)
        }}
        items={[
          { key: '', label: isVi ? 'Tất cả CEFR' : 'All CEFR' },
          ...['A1', 'A2', 'B1', 'B2', 'C1'].map((key) => ({
            key,
            label: key,
          })),
        ]}
      />
      {!query.isPending && !query.error ? (
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-textSecondary">
            {isVi
              ? `Tìm thấy ${rows.length} cấu trúc ngữ pháp`
              : `${rows.length} grammar structures found`}
          </Text>
          {hasActiveFilters ? (
            <Action
              label={isVi ? 'Xóa bộ lọc' : 'Clear filters'}
              secondary
              onPress={clearFilters}
            />
          ) : null}
        </View>
      ) : null}
      {query.isPending ? (
        <Loading />
      ) : query.error ? (
        <Notice
          error={failureText(query.error)}
          onRetry={() => void query.refetch()}
        />
      ) : rows.length ? (
        rows.slice((current - 1) * 9, current * 9).map((row) => (
          <Panel key={row._id}>
            <Text className="text-base font-bold text-textPrimary">
              {isVi ? row.title_vi || row.title_en : row.title_en || row.title_vi}
            </Text>
            <Text className="text-xs text-textSecondary">
              {row.title_en} · {row.cefr_level} · {formatCategoryLabel(row.category, isVi)}
            </Text>
            <Text className="text-sm leading-6 text-textSecondary">
              {isVi ? row.description_vi || row.description_en : row.description_en || row.description_vi}
            </Text>
            {Boolean(row.structure_form || row.formula_details[0]?.pattern) ? (
              <Text className="font-mono text-primary">
                {row.structure_form || row.formula_details[0]?.pattern}
              </Text>
            ) : null}
            <Action
              label={isVi ? 'Xem lý thuyết' : 'View theory'}
              secondary
              onPress={() =>
                router.push(
                  `/practice/grammar-theory?slug=${encodeURIComponent(row.slug)}` as Href,
                )
              }
            />
          </Panel>
        ))
      ) : (
        <Panel>
          <Text className="text-sm font-semibold text-textPrimary">
            {isVi ? 'Không có cấu trúc phù hợp.' : 'No matching grammar structures.'}
          </Text>
          <Text className="text-xs text-textSecondary">
            {isVi
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc đặt lại bộ lọc để xem thêm.'
              : 'Try adjusting your search or resetting filters.'}
          </Text>
          {hasActiveFilters ? (
            <Action
              label={isVi ? 'Xóa bộ lọc' : 'Clear filters'}
              secondary
              onPress={clearFilters}
            />
          ) : null}
        </Panel>
      )}
      {rows.length > 0 ? (
        <Pages
          page={current}
          totalPages={totalPages}
          total={rows.length}
          size={9}
          onChange={setPage}
        />
      ) : null}
    </>
  )
}
