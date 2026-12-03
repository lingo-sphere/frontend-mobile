import { useEffect, useRef, useState, type ComponentRef } from 'react'
import { Image, Text, TextInput, View } from 'react-native'
import { useListeningLifecycle } from '../hooks/use.listening.lifecycle'
import { useWritingImage } from '@/features/practice/hooks/use-writing-image'
import { listeningLifecycleService as service } from '../services/listening-lifecycle.service'
import type {
  ListeningKind,
  ListeningResult,
} from '../types/listening-lifecycle'
import {
  Action,
  Loading,
  Notice,
  Panel,
  PracticeScreen,
  Tabs,
  failureText,
} from '@/features/practice/components/practice-ui'
import { ListeningAudio } from '@/features/practice/components/listening-audio'

function DictationInput({ sessionId, blank, value, disabled, checked, inputRef, onChange, onNext }: {
  sessionId: string
  blank: { key: string; label: string; inputLength?: number }
  value: string
  disabled: boolean
  checked?: { user_answer: string; correct_answer: string; is_correct: boolean }
  inputRef: (node: ComponentRef<typeof TextInput> | null) => void
  onChange: (value: string) => void
  onNext: () => void
}) {
  const [feedback, setFeedback] = useState<{ answer: string; correct: boolean } | null>(null)
  const [error, setError] = useState(false)
  const normalized = value.normalize('NFC')
  useEffect(() => {
    if (disabled || !blank.inputLength || normalized.length !== blank.inputLength) return
    let active = true
    const timer = setTimeout(() => {
      void service.checkBlank(sessionId, blank.key, normalized).then(result => {
        if (active) { setFeedback({ answer: normalized, correct: result.is_correct }); setError(false) }
      }).catch(() => { if (active) setError(true) })
    }, 350)
    return () => { active = false; clearTimeout(timer) }
  }, [sessionId, blank.key, blank.inputLength, normalized, disabled])
  const current = checked ? checked.is_correct : feedback?.answer === normalized ? feedback.correct : undefined
  return <View className="gap-1.5">
    <TextInput ref={inputRef} accessibilityLabel={`Ô ${blank.label}`} autoCapitalize="none" autoCorrect={false}
      value={checked ? checked.user_answer : value} editable={!disabled} returnKeyType="next" onSubmitEditing={onNext}
      onChangeText={text => { const next = text.normalize('NFC'); const trimmed = blank.inputLength ? next.slice(0, blank.inputLength) : next; setError(false); onChange(trimmed); if (blank.inputLength && trimmed.length === blank.inputLength && normalized.length < blank.inputLength) onNext() }}
      className={`min-h-12 border rounded-xl p-3 text-textPrimary ${current === true ? 'border-success' : current === false ? 'border-error' : 'border-border'}`}
      style={checked && !checked.is_correct && checked.user_answer ? { textDecorationLine: 'line-through' } : undefined}
    />
    {checked && !checked.is_correct && <Text className="text-success font-semibold">{checked.correct_answer}</Text>}
    {error && !checked && <Text className="text-textSecondary text-xs">Chưa kiểm tra được, hãy thử sửa lại.</Text>}
  </View>
}

export function ListeningSavedResult({ result }: { result: ListeningResult }) {
  return (
    <View className="gap-4">
      <Panel>
        <Text
          accessibilityRole="header"
          className="text-xl font-bold text-primary"
        >
          {result.score_percent}% độ chính xác
        </Text>
        <Text className="text-textPrimary">
          Đúng {result.correct_count}/
          {result.total_questions ?? result.total_blanks ?? 0} câu · Kết quả đã
          lưu trên hệ thống
        </Text>
      </Panel>
      {result.details?.map((row, i) => (
        <Panel key={i}>
          <Text className="font-semibold text-textPrimary">
            Câu {i + 1}. {row.question_text}
          </Text>
          <Text className={row.is_correct ? 'text-success' : 'text-error'}>
            {row.is_correct ? 'Đúng' : 'Chưa đúng'} · Bạn chọn:{' '}
            {row.user_answer || 'Bỏ trống'}
          </Text>
          <Text className="text-textPrimary">Đáp án: {row.correct_answer}</Text>
          {(row.explanation_vi || row.explanation) && (
            <Text className="text-textSecondary leading-6">
              {row.explanation_vi || row.explanation}
            </Text>
          )}
          {(row.distractor_reason_vi || row.distractor_reason) && (
            <Text className="text-textSecondary leading-6">
              {row.distractor_reason_vi || row.distractor_reason}
            </Text>
          )}
        </Panel>
      ))}
      {result.segment_results?.map((row) => (
        <Panel key={row.segment_index}>
          <Text className="text-textPrimary leading-6">{row.text}</Text>
          {row.answers.map((answer) => (
            <Text
              key={answer.blank_index}
              className={answer.is_correct ? 'text-success' : 'text-error'}
            >
              Ô {answer.blank_index + 1}: {answer.user_answer || 'Bỏ trống'} ·
              Đáp án: {answer.correct_answer}
            </Text>
          ))}
        </Panel>
      ))}
    </View>
  )
}

export function ListeningWorkspace({
  kind,
  resumeId,
  exerciseId,
  filters,
  onStarted,
  onBack,
  onCompleted,
}: {
  kind: ListeningKind
  resumeId?: string
  exerciseId?: string
  filters: Parameters<typeof service.create>[2]
  onStarted: (id: string) => void
  onBack: () => void
  onCompleted: () => void
}) {
  const state = useListeningLifecycle(kind, resumeId, onStarted),
    [preset, setPreset] = useState('standard'),
    [difficulty, setDifficulty] = useState('MEDIUM'),
    [leaveError, setLeaveError] = useState(''),
    [hintBusy, setHintBusy] = useState(''),
    [confirm, setConfirm] = useState(false),
    lock = useRef(false),
    completed = useRef(false),
    blankInputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({})
  const group = state.session?.groups[state.draft.current_index],
    image = useWritingImage(
      group?.image,
      !!group && (group.showImageBefore || group.hasListened || !!state.result),
    )
  const expired = Boolean(group && !group.untimed && state.remaining <= 0)
  useEffect(() => {
    if (state.result && !completed.current) {
      completed.current = true
      onCompleted()
    }
  }, [state.result, onCompleted])
  async function leave() {
    if (lock.current || state.busy) return
    lock.current = true
    try {
      if (state.session && !state.result) await state.save()
      onBack()
    } catch (e) {
      setLeaveError(failureText(e))
    } finally {
      lock.current = false
    }
  }
  async function hint(key: string) {
    if (hintBusy || state.busy || !state.session) return
    setHintBusy(key)
    setLeaveError('')
    try {
      await service.hint(state.session.id, key)
      await state.refreshSession()
    } catch (e) {
      setLeaveError(failureText(e))
    } finally {
      setHintBusy('')
    }
  }
  const total =
      state.session?.groups.reduce(
        (n, g) => n + g.questions.length + g.blanks.length,
        0,
      ) || 0,
    answered = Object.values(state.draft.answers).filter((a) => a.trim()).length
  return (
    <PracticeScreen
      onBack={() => void leave()}
      title={state.session?.title || 'Chuẩn bị bài nghe'}
      description="Luyện nghe với phiên được lưu trên hệ thống."
    >
      {!!state.error && (
        <Notice
          error={state.error}
          onRetry={() =>
            void (state.session
              ? state.pendingSubmit
                ? state.submit()
                : state.save().catch((e) => setLeaveError(failureText(e)))
              : resumeId
                ? state.reload()
                : state.start(exerciseId, filters, preset, difficulty))
          }
        />
      )}
      {!!leaveError && (
        <Notice error={leaveError} onRetry={() => void leave()} />
      )}
      {!!state.busy && !state.session ? (
        <Loading />
      ) : state.result ? (
        <ListeningSavedResult result={state.result} />
      ) : !state.session ? (
        <Panel>
          {resumeId ? (
            <Action label="Tải lại phiên" onPress={() => state.reload()} />
          ) : (
            <>
              {kind !== 'dictation' && <>
              <Text className="font-semibold text-textPrimary">
                Thời gian trả lời
              </Text>
              <Tabs
                value={preset}
                onChange={setPreset}
                items={[
                  { key: 'quick', label: 'Nhanh' },
                  { key: 'standard', label: 'Tiêu chuẩn' },
                  { key: 'intensive', label: 'Chuyên sâu' },
                ]}
              />
              </>}
              {kind === 'dictation' && (
                <>
                  <Text className="font-semibold text-textPrimary">
                    Mức hỗ trợ điền từ
                  </Text>
                  <Tabs
                    value={difficulty}
                    onChange={setDifficulty}
                    items={[
                      { key: 'EASY', label: 'Dễ' },
                      { key: 'MEDIUM', label: 'Trung bình' },
                      { key: 'HARD', label: 'Khó' },
                    ]}
                  />
                </>
              )}
              <Action
                label="Bắt đầu làm bài"
                busy={state.busy}
                onPress={() =>
                  void state.start(exerciseId, filters, preset, difficulty)
                }
              />
            </>
          )}
        </Panel>
      ) : group ? (
        <>
          <Panel>
            <Text className="font-bold text-textPrimary">
              Phần {state.draft.current_index + 1}/{state.session.groups.length}{' '}
              · {group.title}
            </Text>
            <Text className="text-textSecondary">
              {answered}/{total} câu đã trả lời
              {!group.untimed && ` · Còn ${state.remaining} giây trả lời`}
            </Text>
            <Text className="text-textSecondary text-xs">
              {state.saveStatus === 'saving'
                ? 'Đang lưu…'
                : state.saveStatus === 'saved'
                  ? 'Đã lưu tiến độ'
                  : state.saveStatus === 'error'
                    ? 'Chưa lưu lên server'
                    : 'Đang lưu tự động'}
            </Text>
            {state.saveStatus === 'error' && (
              <Action
                label="Lưu lại tiến độ"
                secondary
                onPress={() =>
                  void state.save().catch((e) => setLeaveError(failureText(e)))
                }
              />
            )}
            <ListeningAudio
              key={`${state.session.id}:${group.index}`}
              group={group}
              kind={kind}
              sessionId={state.session.id}
              position={state.draft.audio_position}
              speed={state.draft.playback_speed}
              disabled={state.busy || (!group.untimed && !!group.completed)}
              onPosition={state.position}
              onRefresh={state.refreshSession}
            />
            {kind === 'dictation' && (
              <Tabs
                value={String(state.draft.playback_speed)}
                onChange={(n) => state.update({ playback_speed: Number(n) })}
                items={[0.75, 1, 1.25].map((n) => ({
                  key: String(n),
                  label: `${n}×`,
                }))}
              />
            )}
          </Panel>
          {!!group.image &&
            (group.showImageBefore || group.hasListened) &&
            (image.data ? (
              <Image
                accessibilityLabel="Hình minh họa bài nghe"
                source={{ uri: image.data }}
                style={{ height: 220, width: '100%', borderRadius: 16 }}
                resizeMode="contain"
              />
            ) : image.error ? (
              <Notice
                error="Không tải được hình bài nghe"
                onRetry={() => void image.refetch()}
              />
            ) : (
              <Loading />
            ))}
          {group.showQuestionsBefore || group.hasListened ? (
            <>
              {group.questions.map((q, i) => (
                <Panel key={q.key}>
                  <Text className="font-semibold text-textPrimary leading-6">
                    {i + 1}. {q.text}
                  </Text>
                  {q.options.map((option) => (
                    <Action
                      secondary={state.draft.answers[q.key] !== option.key}
                      key={option.key}
                      label={`${option.key}. ${option.text}`}
                      disabled={
                        state.busy ||
                        state.pendingSubmit ||
                        expired ||
                        group.completed
                      }
                      onPress={() =>
                        state.update({
                          answers: {
                            ...state.draft.answers,
                            [q.key]: option.key,
                          },
                        })
                      }
                    />
                  ))}
                </Panel>
              ))}
              {(!!group.preview || group.blanks.length > 0) && <Panel>
                <Text className="font-bold text-textSecondary text-xs">ĐIỀN NHỮNG GÌ BẠN NGHE ĐƯỢC</Text>
                {!!group.preview && <Text className="text-textPrimary leading-7">{group.preview}</Text>}
              {group.blanks.map((blank, index) => (
                <View key={blank.key} className="gap-2 border-t border-border pt-3">
                  <Text className="text-textSecondary text-xs font-semibold">
                    Ô {blank.label}
                    {blank.firstLetter
                      ? ` · Bắt đầu bằng ${blank.firstLetter}`
                      : ''}
                    {blank.length ? ` · ${blank.length} ký tự` : ''}
                  </Text>
                  <DictationInput
                    sessionId={state.session!.id}
                    blank={blank}
                    value={state.draft.answers[blank.key] || ''}
                    disabled={state.busy || state.pendingSubmit || expired || !!group.completed}
                    checked={group.checkedResult?.answers?.find(a => a.blank_index === Number(blank.key.split('_')[1]))}
                    inputRef={node => { blankInputs.current[blank.key] = node }}
                    onNext={() => { const next = group.blanks[index + 1]; if (next) blankInputs.current[next.key]?.focus() }}
                    onChange={(answer) =>
                      state.update({
                        answers: {
                          ...state.draft.answers,
                          [blank.key]: answer,
                        },
                      })
                    }
                  />
                  {!!blank.hint && (
                    <Text className="text-primary">Gợi ý: {blank.hint}</Text>
                  )}
                  {!!state.session?.settings?.enable_hints &&
                    blank.hintsAvailable > 0 &&
                    !group.completed && (
                      <Action
                        secondary
                        label={`Gợi ý (${blank.hintsAvailable})`}
                        disabled={
                          expired || state.busy || !!hintBusy
                        }
                        onPress={() => void hint(blank.key)}
                      />
                    )}
                </View>
              ))}
              </Panel>}
              {!!group.checkedResult && (
                <Panel>
                  <Text className="text-primary font-semibold">
                    Kết quả đoạn: {group.checkedResult.score_percent}%
                  </Text>
                </Panel>
              )}
              {!!group.completed &&
                state.session.settings?.show_transcript_after &&
                group.dialogue && (
                  <Panel>
                    {group.dialogue.map((line, i) => (
                      <View key={i}>
                        <Text className="text-textPrimary leading-6">
                          {line.text}
                        </Text>
                        {!!line.text_vi && (
                          <Text className="text-textSecondary leading-6">
                            {line.text_vi}
                          </Text>
                        )}
                      </View>
                    ))}
                  </Panel>
                )}
            </>
          ) : (
            <Panel>
              <Text className="text-textSecondary">
                Nghe hết audio để mở câu hỏi. Thời gian trả lời bắt đầu sau lượt
                nghe đầu tiên.
              </Text>
            </Panel>
          )}
          {expired && (
            <Text className="text-error">
              Đã hết thời gian trả lời phần này. Bạn có thể chuyển phần hoặc nộp
              bài.
            </Text>
          )}
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Action
                secondary
                label="Phần trước"
                disabled={state.busy || state.draft.current_index === 0}
                onPress={() =>
                  state.update({
                    current_index: state.draft.current_index - 1,
                    audio_position:
                      state.session!.groups[state.draft.current_index - 1]
                        .start,
                  })
                }
              />
            </View>
            <View className="flex-1">
              <Action
                secondary
                label="Phần tiếp"
                disabled={
                  state.busy ||
                  state.draft.current_index >= state.session.groups.length - 1
                }
                onPress={() =>
                  state.update({
                    current_index: state.draft.current_index + 1,
                    audio_position:
                      state.session!.groups[state.draft.current_index + 1]
                        .start,
                  })
                }
              />
            </View>
          </View>
          {kind === 'dictation' &&
            state.session.settings?.show_answers_immediately &&
            !group.completed && (
              <Action
                secondary
                label="Kiểm tra đoạn"
                disabled={state.busy || expired}
                onPress={() => void state.check()}
              />
            )}
          <Action
            label="Nộp bài"
            busy={state.busy}
            onPress={() => setConfirm(true)}
          />
          {!!confirm && (
            <Panel>
              <Text className="text-textPrimary">
                Bạn đã trả lời {answered}/{total} câu. Nộp bài để chấm và lưu
                kết quả?
              </Text>
              <Action
                label="Xác nhận nộp bài"
                busy={state.busy}
                onPress={() => {
                  setConfirm(false)
                  void state.submit()
                }}
              />
              <Action
                secondary
                label="Tiếp tục làm"
                onPress={() => setConfirm(false)}
              />
            </Panel>
          )}
        </>
      ) : (
        <Notice error="Phiên chưa có câu hỏi. Hãy quay lại danh sách." />
      )}
    </PracticeScreen>
  )
}
