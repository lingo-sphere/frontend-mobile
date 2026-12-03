import { useMemo, useState } from 'react'
import { Text } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router, type Href } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useWritingExercisesQuery,
  useMyWritingSubmissionsQuery,
} from '../hooks/use.writing.query'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing.practice'
import {
  type MobileWritingDraft,
  writingScoreLabel,
} from '@/features/practice/lib/writing.mobile'
import {
  resolvePracticeDifficulty,
  type PracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { writingTimeOptions } from '@/features/practice/lib/writing.time.mode'
import {
  Action,
  DifficultyFilter,
  Loading,
  Notice,
  Pages,
  Panel,
  PracticeScreen,
  SearchField,
  Tabs,
  failureText,
} from '@/features/practice/components/practice.ui'
import { WritingExerciseCard } from '@/features/practice/components/writing.exercise.card'
import { WritingDetailModal } from '@/features/practice/components/writing.detail.modal'
import { WritingWorkspace } from '@/features/practice/components/writing.workspace'
import { WritingResultModal } from '@/features/practice/components/writing.result.modal'

export default function WritingPracticeScreen() {
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id),
    client = useQueryClient()
  const [tab, setTab] = useState('list'),
    [search, setSearch] = useState(''),
    [type, setType] = useState(''),
    [difficulty, setDifficulty] = useState<PracticeDifficulty | 'all'>('all'),
    [page, setPage] = useState(1)
  const [selected, setSelected] = useState<WritingExercise | null>(null),
    [workspace, setWorkspace] = useState<{
      exercise: WritingExercise
      seconds: number
      parent?: string
      version?: number
    } | null>(null),
    [result, setResult] = useState<WritingSubmission | null>(null)
  const exercises = useWritingExercisesQuery(),
    history = useMyWritingSubmissionsQuery(
      { page, limit: 20 },
      tab === 'history',
    )
  const drafts = useQuery({
    queryKey: ['writing-device-drafts', owner],
    enabled: !!owner && !workspace,
    queryFn: async () => {
      const prefix = `writing-draft:${owner}:`,
        keys = (await AsyncStorage.getAllKeys()).filter(
          (key) => key.startsWith(prefix) && key.endsWith(':practice'),
        )
      const pairs = await AsyncStorage.multiGet(keys)
      return pairs.flatMap(([key, text]) => {
        try {
          const value = JSON.parse(text || 'null') as MobileWritingDraft | null
          return value?.content?.trim()
            ? [
                {
                  key,
                  exerciseId: key.slice(prefix.length).split(':')[0],
                  draft: value,
                },
              ]
            : []
        } catch {
          return []
        }
      })
    },
  })
  const matching = useMemo(
    () =>
      (exercises.data || []).filter(
        (row) =>
          (!type || row.exercise_type === type) &&
          (!search ||
            `${row.title} ${row.title_vi} ${row.description || ''}`
              .toLowerCase()
              .includes(search.trim().toLowerCase())),
      ),
    [exercises.data, type, search],
  )
  const counts = useMemo(
    () =>
      matching.reduce(
        (counts, row) => {
          counts[
            resolvePracticeDifficulty(
              row.difficulty_level,
              row.writing_level,
              row.cefr_level,
            )
          ]++
          return counts
        },
        { EASY: 0, MEDIUM: 0, HARD: 0 },
      ),
    [matching],
  )
  const rows = useMemo(
    () =>
      matching.filter(
        (row) =>
          difficulty === 'all' ||
          resolvePracticeDifficulty(
            row.difficulty_level,
            row.writing_level,
            row.cefr_level,
          ) === difficulty,
      ),
    [matching, difficulty],
  )
  const current = Math.min(page, Math.max(1, Math.ceil(rows.length / 9)))
  const types = [
    ...new Set(exercises.data?.map((row) => row.exercise_type) || []),
  ]
  const typeLabel: Record<string, string> = {
    DESCRIBE_PICTURE: 'Mô tả ảnh',
    WRITE_EMAIL: 'Phản hồi email',
    EXPRESS_OPINION: 'Viết bài luận',
    SENTENCE_COMPLETION: 'Hoàn thành câu',
    SENTENCE_ARRANGEMENT: 'Sắp xếp câu',
    PARAPHRASING: 'Diễn đạt lại',
    KEYWORD_WRITING: 'Viết theo từ khóa',
    TOPIC_WRITING: 'Viết theo chủ đề',
    DIARY: 'Nhật ký',
  }
  const refresh = () => {
    void client.invalidateQueries({
      queryKey: ['writing-device-drafts', owner],
    })
    void client.invalidateQueries({ queryKey: ['practice'] })
  }
  if (workspace)
    return (
      <>
        <WritingWorkspace
          key={`${workspace.exercise.id}:${workspace.parent || 'practice'}`}
          exercise={workspace.exercise}
          timeLimitSeconds={workspace.seconds}
          parentSubmissionId={workspace.parent}
          versionNumber={workspace.version || 1}
          onBack={() => {
            setWorkspace(null)
            refresh()
          }}
          onFinish={(value) => {
            setWorkspace(null)
            setResult(value)
            refresh()
          }}
        />
        <WritingResultModal
          visible={!!result}
          submission={result}
          exercise={workspace.exercise}
          onClose={() => setResult(null)}
          onTryAgain={() => setResult(null)}
        />
      </>
    )
  return (
    <PracticeScreen
      title="Luyện viết Writing"
      description="Luyện viết theo chủ đề, nhận phản hồi và xem lại các bài đã làm."
    >
      <Tabs
        value={tab}
        onChange={(value) => {
          setTab(value)
          setPage(1)
        }}
        items={[
          { key: 'list', label: 'Danh sách bài viết' },
          { key: 'history', label: 'Lịch sử làm bài' },
        ]}
      />
      {tab === 'history' ? (
        <>
          {!owner ? (
            <Notice error="Hãy đăng nhập để xem lịch sử bài viết." />
          ) : history.isPending ? (
            <Loading />
          ) : history.error ? (
            <Notice
              error={failureText(history.error)}
              onRetry={() => void history.refetch()}
            />
          ) : history.data?.items.length ? (
            history.data.items.map((row) => (
              <Panel key={row.id}>
                <Text className="font-bold text-textPrimary">
                  {row.exercise?.title_vi ||
                    row.exercise?.title ||
                    row.task_snapshot?.title ||
                    'Bài viết đã lưu'}
                </Text>
                <Text className="text-textSecondary">
                  {writingScoreLabel(row)} · {row.word_count} từ ·{' '}
                  {new Date(row.created_at).toLocaleString('vi-VN')}
                </Text>
                <Text numberOfLines={3} className="text-sm text-textSecondary">
                  {row.content}
                </Text>
                <Action
                  label="Xem chi tiết"
                  secondary
                  onPress={() =>
                    router.push(
                      `/practice/writing-result?submission_id=${row.id}&from=history` as Href,
                    )
                  }
                />
              </Panel>
            ))
          ) : (
            <Text className="text-textSecondary">Chưa có bài viết đã nộp.</Text>
          )}
          {!!history.data && (
            <Pages
              page={page}
              totalPages={history.data.total_pages}
              total={history.data.total}
              size={20}
              onChange={setPage}
            />
          )}
        </>
      ) : (
        <>
          {drafts.error ? (
            <Notice
              error="Chưa đọc được bản nháp trên thiết bị."
              onRetry={() => void drafts.refetch()}
            />
          ) : drafts.data?.length ? (
            <Panel>
              <Text className="font-bold text-textPrimary">
                Tiếp tục bản nháp
              </Text>
              {drafts.data.map((row) => {
                const exercise = exercises.data?.find(
                  (ex) => ex.id === row.exerciseId,
                )
                return exercise ? (
                  <Action
                    key={row.key}
                    secondary
                    label={exercise.title_vi || exercise.title}
                    onPress={() =>
                      setWorkspace({
                        exercise,
                        seconds:
                          row.draft.time_limit_seconds &&
                          row.draft.time_limit_seconds > 0
                            ? row.draft.time_limit_seconds
                            : writingTimeOptions(
                                exercise.exercise_type,
                                exercise.estimated_minutes,
                              ).normal,
                      })
                    }
                  />
                ) : null
              })}
            </Panel>
          ) : null}
          <SearchField
            value={search}
            onChange={(value) => {
              setSearch(value)
              setPage(1)
            }}
          />
          <DifficultyFilter
            value={difficulty}
            counts={counts}
            onChange={(value) => {
              setDifficulty(value)
              setPage(1)
            }}
          />
          <Tabs
            value={type}
            onChange={(value) => {
              setType(value)
              setPage(1)
            }}
            items={[
              { key: '', label: 'Tất cả dạng bài' },
              ...types.map((key) => ({ key, label: typeLabel[key] || key })),
            ]}
          />
          <Text className="text-sm text-textSecondary">
            Tìm thấy {rows.length} bài · Hiển thị{' '}
            {rows.length ? (current - 1) * 9 + 1 : 0}–
            {Math.min(current * 9, rows.length)} / {rows.length}
          </Text>
          {exercises.isPending ? (
            <Loading />
          ) : exercises.error ? (
            <Notice
              error={failureText(exercises.error)}
              onRetry={() => void exercises.refetch()}
            />
          ) : rows.length ? (
            rows
              .slice((current - 1) * 9, current * 9)
              .map((row) => (
                <WritingExerciseCard
                  key={row.id}
                  exercise={row}
                  onSelect={setSelected}
                />
              ))
          ) : (
            <Text className="text-textSecondary">Không có bài phù hợp.</Text>
          )}
          <Pages
            page={current}
            totalPages={Math.ceil(rows.length / 9)}
            total={rows.length}
            size={9}
            onChange={setPage}
          />
        </>
      )}
      <WritingDetailModal
        visible={!!selected}
        exercise={selected}
        onClose={() => setSelected(null)}
        onStart={(exercise, seconds) => {
          setSelected(null)
          setWorkspace({ exercise, seconds })
        }}
      />
      <WritingResultModal
        visible={!!result}
        submission={result}
        exercise={
          result?.exercise ||
          exercises.data?.find((row) => row.id === result?.exercise_id) ||
          null
        }
        onClose={() => {
          setResult(null)
          setTab('history')
        }}
        onTryAgain={() => {
          const exercise = exercises.data?.find(
            (row) => row.id === result?.exercise_id,
          )
          if (exercise)
            setWorkspace({
              exercise,
              seconds: writingTimeOptions(
                exercise.exercise_type,
                exercise.estimated_minutes,
              ).normal,
              parent: result?.id,
              version: (result?.version_number || 1) + 1,
            })
          setResult(null)
        }}
      />
    </PracticeScreen>
  )
}
