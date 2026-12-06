import { useMemo, useState } from 'react'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router, type Href } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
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
          { key: '', label: isVi ? 'Tất cả chủ điểm' : 'All topics' },
          ...categories.map((key) => ({
            key,
            label: key.replaceAll('_', ' '),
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
          ...['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((key) => ({
            key,
            label: key,
          })),
        ]}
      />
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
              {row.title_en} · {row.cefr_level}
            </Text>
            <Text className="text-sm leading-6 text-textSecondary">
              {isVi ? row.description_vi || row.description_en : row.description_en || row.description_vi}
            </Text>
            <Text className="font-mono text-primary">
              {row.structure_form || row.formula_details[0]?.pattern}
            </Text>
            <Action
              label={isVi ? 'Xem lý thuyết' : 'View Theory'}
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
        <Text className="text-textSecondary">
          {isVi ? 'Không có cấu trúc phù hợp.' : 'No matching grammar structures found.'}
        </Text>
      )}
      <Pages
        page={current}
        totalPages={totalPages}
        total={rows.length}
        size={9}
        onChange={setPage}
      />
    </>
  )
}
