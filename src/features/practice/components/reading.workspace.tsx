import { usePreventRemove } from 'expo-router'
import { readingText as rt } from '@/features/practice/lib/reading.text'
/**
 * @file reading-workspace.tsx
 * @description Không gian luyện đọc tương tác đa dạng trên Mobile:
 * - Hỗ trợ 4 định dạng bài đọc: TOEIC Part 6, TOEIC Part 7, Real-World Task và Information Matching
 * - Cơ chế chuyển đổi 1-chạm giữa "Bài Đọc / Dữ Liệu" và "Câu Hỏi & Đáp Án"
 * - Đồng hồ ghi nhận thời gian đã làm, người học chủ động nộp bài
 * - Phân loại 8 vi kỹ năng đọc & Tra cứu từ vựng nhúng liên kết
 */

import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  BackHandler,
  Alert,
} from 'react-native'
import {
  ArrowLeft,
  Bookmark,
  Clock,
  BookOpen,
  CheckCircle2,
  Target,
  Layers,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type {
  ReadingPassage,
  ReadingQuestion,
  ReadingAttemptResultEnhanced,
  ReadingSession,
} from '@/features/practice/types/reading.practice'
import { formatReadingTime } from '@/features/practice/types/reading.practice'
import { useReadingSession } from '../hooks/use.reading.session'
import { Notice, Loading } from '@/features/practice/components/practice.ui'

import { GrammarVocabPopover } from '@/features/practice/components/grammar.vocab.popover'
import { PracticeAttachment } from '@/features/practice/components/practice.attachment'
import { ReadingExitModal } from '@/features/practice/components/reading.exit.modal'
import { ReadingRichText } from '@/features/practice/components/reading.rich.text'
import { ReadingWordLookupSheet } from '@/features/practice/components/reading.word.lookup.sheet'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  findBlankQuestionIndex,
  formatReadingSkillLabel,
  getQuestionOptions,
  parseMultiDocumentSections,
} from '@/features/practice/lib/reading.display'

interface ReadingWorkspaceProps {
  passage: ReadingPassage
  session: ReadingSession
  onBack: () => void
  onFinish: (result: ReadingAttemptResultEnhanced) => void
}

export function ReadingWorkspace({
  passage,
  session,
  onBack,
  onFinish,
}: ReadingWorkspaceProps) {
  const questions: ReadingQuestion[] = passage.questions || []
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const readingType = passage.reading_type || 'PART_7'

  // View state: 'passage' (Đọc tài liệu) | 'questions' (Trả lời câu hỏi)
  const [activeView, setActiveView] = useState<'passage' | 'questions'>(
    'passage',
  )
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0)
  const state = useReadingSession(passage, session)
  const { userAnswers, elapsedTime, isSubmitting } = state
  const [showExitModal, setShowExitModal] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const repeatExit = useRef<(() => void) | null>(null)
  usePreventRemove(!leaving && !state.isSubmitted, ({ repeat }) => { repeatExit.current = repeat; setShowExitModal(true) })
  const [fontDelta, setFontDelta] = useState(0)
  const [lookupWord, setLookupWord] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const completed = useRef(false)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (state.isSubmitted) return false
      setShowExitModal(true)
      return true
    })
    return () => sub.remove()
  }, [state.isSubmitted])
  const handleManualSave = async () => {
    const success = await state.save()
    if (success) setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 1800)
  }
  useEffect(() => {
    if (state.attemptResult && !completed.current) {
      completed.current = true
      onFinish(state.attemptResult)
    }
  }, [state.attemptResult, onFinish])
  const handleSelectOption = state.select
  const handleSubmitAttempt = () => {
    if (isSubmitting || questions.length === 0 || !state.ready) return
    const done = Object.values(userAnswers).filter(Boolean).length
    const total = questions.length
    if (done < total) {
      showConfirm({
        title: isVi ? rt('Xác nhận nộp bài') : 'Submit reading test?',
        message: isVi
          ? rt(
              'Bạn mới trả lời {{done}}/{{total}} câu (còn {{remaining}} câu chưa chọn). Bạn vẫn muốn nộp bài?',
              { done, total, remaining: total - done },
            )
          : `You answered ${done}/${total} questions (${total - done} unanswered). Submit anyway?`,
        confirmText: isVi ? rt('Nộp bài ngay') : 'Submit now',
        cancelText: isVi ? rt('Tiếp tục làm') : 'Keep working',
        onConfirm: () => {
          void state.submit()
        },
      })
      return
    }
    void state.submit()
  }
  const [exitError, setExitError] = useState('')
  const leave = async () => {
    try {
      await state.exit()
      setLeaving(true)
      if (repeatExit.current) repeatExit.current()
      else onBack()
    } catch {
      setExitError(rt('Chưa đồng bộ được tiến độ. Hãy thử lại trước khi thoát.'))
    }
  }
  if (!state.ready) return <Loading />

  const answeredCount = Object.values(userAnswers).filter(Boolean).length
  const currentQuestion: ReadingQuestion | undefined =
    questions[activeQuestionIndex]
  const currentQId = currentQuestion
    ? currentQuestion._id || currentQuestion.id || ''
    : ''
  const isTimeCritical = false

  // Format label for skill type (đồng bộ nhãn VI/EN với Web)
  const formatSkillLabel = (skillType?: string) =>
    formatReadingSkillLabel(skillType, isVi)
  const multiDocument =
    readingType === 'PART_7' ? parseMultiDocumentSections(passage.content) : null

  return (
    <View className="flex-1 bg-surfaceSubtle">
      <ReadingWordLookupSheet word={lookupWord} onClose={() => setLookupWord('')} />
      {state.error ? (
        <Notice error={state.error} onRetry={() => void state.submit()} />
      ) : null}
      {exitError ? (
        <Notice error={exitError} onRetry={() => void leave()} />
      ) : null}
      {state.saveError ? (
        <Notice error={state.saveError} onRetry={() => void state.save()} />
      ) : null}
      {state.saveError ? (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() =>
            Alert.alert(
              isVi ? 'Tải bản đã lưu?' : 'Load saved version?',
              isVi
                ? 'Thay bản nháp trên máy bằng tiến độ mới nhất trên máy chủ.'
                : "Replace this device's draft with the latest server progress.",
              [
                { text: isVi ? 'Hủy' : 'Cancel', style: 'cancel' },
                {
                  text: isVi ? 'Tải bản đã lưu' : 'Load saved version',
                  onPress: () =>
                    void state.loadSaved().catch(() =>
                      setExitError(
                        isVi
                          ? 'Chưa tải được bản đã lưu. Hãy thử lại.'
                          : 'Could not load the saved version. Please retry.',
                      ),
                    ),
                },
              ],
            )
          }
          className="mx-4 mb-2 py-2 rounded-xl border border-border bg-surface items-center"
        >
          <Text className="text-xs font-black text-textPrimary">
            {isVi ? 'Tải bản đã lưu' : 'Load saved version'}
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* Top Header Bar */}
      <View className="px-4 py-3 bg-surface border-b border-border/80 flex-row items-center justify-between shadow-sm">
        <TouchableOpacity
          onPress={() => setShowExitModal(true)}
          className="flex-row items-center gap-1.5 py-1 px-2.5 -ml-2 rounded-xl active:bg-surfaceSubtle"
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
          <Text className="text-xs font-bold text-textPrimary">{rt('Thoát')}</Text>
        </TouchableOpacity>

        <View className="items-center flex-1 mx-2">
          <Text
            className="text-xs font-black text-textPrimary"
            numberOfLines={1}
          >
            {passage.title_vi || passage.title}
          </Text>
          <Text className="text-[10px] text-textTertiary font-semibold">
            {passage.cefr_level || 'B1'} • {rt('{{count}} câu hỏi', { count: questions.length })}
          </Text>
        </View>

        {/* Elapsed practice time */}
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={rt('Lưu nháp')}
          onPress={() => void handleManualSave()}
          hitSlop={6}
          className={`min-h-[36px] px-3 rounded-xl border flex-row items-center justify-center gap-1.5 mr-1.5 ${
            savedNotice
              ? 'border-primary/30 bg-primarySoft'
              : 'border-border/70 bg-surfaceSubtle'
          }`}
        >
          <Bookmark
            size={13}
            color={savedNotice ? colors.primary : colors.textSecondary}
            fill={savedNotice ? colors.primary : 'none'}
          />
          <Text
            className={`text-[11px] font-black ${
              savedNotice ? 'text-primary' : 'text-textSecondary'
            }`}
          >
            {savedNotice ? rt('Đã lưu') : rt('Lưu')}
          </Text>
        </TouchableOpacity>
        <View
          className={`flex-row items-center gap-1 px-2.5 py-1 rounded-xl border ${
            isTimeCritical
              ? 'bg-errorSoft border-error/30'
              : 'bg-primary/10 border-primary/25'
          }`}
        >
          <Clock
            size={12}
            color={isTimeCritical ? colors.error : colors.primary}
          />
          <Text
            className={`font-mono text-xs font-black ${
              isTimeCritical ? 'text-error' : 'text-primary'
            }`}
          >
            {formatReadingTime(elapsedTime)}
          </Text>
        </View>
      </View>

      {/* View Switcher: "Bài Đọc / Dữ Liệu" vs "Câu Hỏi & Đáp Án" */}
      <View className="flex-row p-2.5 bg-surface border-b border-border/60 gap-2">
        <TouchableOpacity
          onPress={() => setActiveView('passage')}
          activeOpacity={0.8}
          className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeView === 'passage'
              ? 'bg-primary shadow-sm'
              : 'bg-surfaceSubtle border border-border/60'
          }`}
        >
          <BookOpen
            size={14}
            color={
              activeView === 'passage' ? '#ffffff' : colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-black ${
              activeView === 'passage'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {rt('Bài Đọc & Dữ Liệu')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveView('questions')}
          activeOpacity={0.8}
          className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeView === 'questions'
              ? 'bg-primary shadow-sm'
              : 'bg-surfaceSubtle border border-border/60'
          }`}
        >
          <Layers
            size={14}
            color={
              activeView === 'questions'
                ? '#ffffff'
                : colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-black ${
              activeView === 'questions'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {rt('Câu Hỏi ({{done}}/{{total}})', { done: answeredCount, total: questions.length })}
          </Text>
        </TouchableOpacity>
      </View>

      {/* ==================================================================== */}
      {/* 1. PASSAGE / DOCUMENT VIEW */}
      {/* ==================================================================== */}
      {activeView === 'passage' ? (
        <ScrollView
          className="flex-1 p-4"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-16"
        >
          <View className="flex-row items-center justify-end gap-1.5 mb-3">
            <Text className="text-[10px] font-bold text-textTertiary mr-1">{rt('Cỡ chữ')}</Text>
            {([
              ['A−', -2],
              ['A', 0],
              ['A+', 2],
            ] as const).map(([label, delta]) => (
              <TouchableOpacity
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`${rt('Cỡ chữ')} ${label}`}
                onPress={() => setFontDelta(delta)}
                className={`px-2.5 py-1 rounded-lg border ${
                  fontDelta === delta
                    ? 'bg-primary border-primary'
                    : 'bg-surface border-border/70'
                }`}
              >
                <Text
                  className={`text-xs font-black ${
                    fontDelta === delta ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {!!passage.media_id && (
            <PracticeAttachment
              id={passage.media_id}
              kind={passage.media_type}
              title={passage.title_vi || passage.title}
            />
          )}
          {/* Format 1: TOEIC Part 6 (Text Completion) */}
          {readingType === 'PART_6' && (
            <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
              <View className="flex-row items-center justify-between mb-3 pb-2 border-b border-border/50">
                <Text className="text-xs font-black text-textPrimary">
                  TOEIC Part 6: Text Completion
                </Text>
                <Text className="text-[10px] text-textTertiary font-semibold">
                  {rt('Chạm vào ô đục lỗ để làm bài')}
                </Text>
              </View>

              <ReadingRichText
                text={passage.content}
                style={{ fontSize: 14 + fontDelta, lineHeight: 28 + fontDelta * 1.6, fontWeight: '600', color: colors.textPrimary }}
                onWordPress={setLookupWord}
                blanks={(blankNumber) => {
                  const qIndex = findBlankQuestionIndex(questions, blankNumber)
                  const question = questions[qIndex]
                  const qid = question ? question._id || question.id || '' : ''
                  const chosen = userAnswers[qid]
                  const optionText = getQuestionOptions(question).find((o) => o.key === chosen)?.text
                  return {
                    number: blankNumber,
                    label: optionText || rt('Chọn đáp án'),
                    focused: qIndex === activeQuestionIndex,
                    answered: Boolean(chosen),
                  }
                }}
                onBlankPress={(blankNumber) => {
                  setActiveQuestionIndex(findBlankQuestionIndex(questions, blankNumber))
                  setActiveView('questions')
                }}
              />
            </View>
          )}

          {/* Format 2: TOEIC Part 7 (Authentic Document) */}
          {readingType === 'PART_7' && (
            <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
              <View className="border-b border-border/50 pb-3 mb-3">
                <Text className="text-sm font-black text-textPrimary leading-5 mb-0.5">
                  {passage.title}
                </Text>
                {passage.source ? (
                  <Text className="text-[11px] text-textTertiary font-medium">
                    {rt('Nguồn')}: {passage.source}
                  </Text>
                ) : null}
              </View>

              {multiDocument ? (
                <View className="gap-3">
                  {multiDocument.intro ? (
                    <ReadingRichText
                      text={multiDocument.intro}
                      style={{ fontSize: 15 + fontDelta, lineHeight: 24 + fontDelta, color: colors.textSecondary }}
                      onWordPress={setLookupWord}
                    />
                  ) : null}
                  {multiDocument.sections.map((section) => (
                    <View
                      key={section.label}
                      className="bg-surfaceSubtle rounded-2xl p-4 border border-border/70"
                    >
                      <View className="bg-primary px-2.5 py-0.5 rounded-lg self-start mb-2">
                        <Text className="text-[10px] font-black text-white">
                          {section.label}
                          {section.title ? ` — ${section.title}` : ''}
                        </Text>
                      </View>
                      <ReadingRichText
                        text={section.body}
                        style={{ fontSize: 15 + fontDelta, lineHeight: 24 + fontDelta, color: colors.textPrimary }}
                        onWordPress={setLookupWord}
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <ReadingRichText
                  text={passage.content}
                  style={{ fontSize: 15 + fontDelta, lineHeight: 24 + fontDelta, color: colors.textPrimary }}
                  onWordPress={setLookupWord}
                />
              )}
            </View>
          )}

          {/* Format 3: Real-World Task */}
          {readingType === 'REAL_WORLD_TASK' && (
            <View className="gap-3 mb-4">
              {/* Mission Brief Box */}
              <View className="bg-primary/5 rounded-3xl p-4 border border-primary/20 shadow-sm">
                <View className="flex-row items-center gap-1.5 mb-2">
                  <Target size={15} color={colors.primary} />
                  <Text className="text-xs font-black text-primary uppercase tracking-wider">
                    {rt('Nhiệm Vụ Của Bạn (Mission Brief)')}
                  </Text>
                </View>

                <View className="mb-3">
                  <ReadingRichText
                    text={
                      passage.passage_metadata?.scenario_description ||
                      passage.content
                    }
                    style={{
                      fontSize: 14 + fontDelta,
                      lineHeight: 22 + fontDelta,
                      fontWeight: '500',
                      color: colors.textSecondary,
                    }}
                    onWordPress={setLookupWord}
                  />
                </View>

                {/* Requirements Checklist */}
                {!!passage.passage_metadata?.requirements && (
                  <View className="pt-2.5 border-t border-primary/15 gap-1.5">
                    <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                      {rt('Tiêu chí cần đạt:')}
                    </Text>
                    {passage.passage_metadata.requirements.map((req, idx) => (
                      <View key={idx} className="flex-row items-center gap-2">
                        <CheckCircle2 size={13} color={colors.success} />
                        <Text className="text-xs font-bold text-textPrimary flex-1">
                          {req.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Data Cards (Flights, Hotels, Products, Prices...) */}
              {passage.passage_metadata?.data_cards ? (
                <View className="gap-2.5">
                  <Text className="text-xs font-black text-textPrimary uppercase tracking-wider px-1">
                    {rt('Bảng Thẻ Dữ Liệu Đối Chiếu')}
                  </Text>
                  {passage.passage_metadata.data_cards.map((card) => (
                    <View
                      key={card.id}
                      className="bg-surface rounded-2xl p-3.5 border border-border/80 shadow-xs"
                    >
                      <View className="flex-row items-center justify-between pb-2 mb-2 border-b border-border/40">
                        <Text className="text-xs font-black text-textPrimary">
                          {card.title}
                        </Text>
                        {!!card.subtitle && (
                          <Text className="text-xs font-black text-primary">
                            {card.subtitle}
                          </Text>
                        )}
                      </View>

                      <View className="gap-1.5">
                        {Object.entries(card.details).map(([key, val]) => (
                          <View
                            key={key}
                            className="flex-row justify-between items-start gap-2"
                          >
                            <Text className="text-xs text-textTertiary font-medium">
                              {key}:
                            </Text>
                            <View className="flex-1 items-end">
                              <ReadingRichText
                                text={String(val)}
                                style={{
                                  fontSize: 12 + fontDelta,
                                  lineHeight: 18 + fontDelta,
                                  fontWeight: '700',
                                  color: colors.textPrimary,
                                  textAlign: 'right',
                                }}
                                onWordPress={setLookupWord}
                              />
                            </View>
                          </View>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          )}

          {/* Format 4: Information Matching */}
          {readingType === 'INFO_MATCHING' && (
            <View className="gap-3 mb-4">
              {passage.passage_metadata?.info_paragraphs ? (
                passage.passage_metadata.info_paragraphs.map((p, index) => {
                  const isReferenced = currentQuestion?.paragraph_index === index
                  return (
                    <View
                      key={p.key}
                      className={`rounded-2xl p-4 border shadow-sm ${
                        isReferenced
                          ? 'bg-primarySoft border-primary/40'
                          : 'bg-surface border-border/80'
                      }`}
                    >
                      <View className="bg-primary px-2.5 py-0.5 rounded-lg self-start mb-2">
                        <Text className="text-xs font-black text-white">
                          {rt('Đoạn')} [{p.key}] — {p.title}
                        </Text>
                      </View>
                      <ReadingRichText
                        text={p.text}
                        style={{ fontSize: 15 + fontDelta, lineHeight: 24 + fontDelta, color: colors.textPrimary }}
                        onWordPress={setLookupWord}
                      />
                    </View>
                  )
                })
              ) : (
                <View className="bg-surface rounded-2xl p-4 border border-border/80">
                  <ReadingRichText
                    text={passage.content}
                    style={{ fontSize: 15 + fontDelta, lineHeight: 24 + fontDelta, color: colors.textPrimary }}
                    onWordPress={setLookupWord}
                  />
                </View>
              )}
            </View>
          )}

          {/* Switch to Questions Floating Action */}
          <TouchableOpacity
            onPress={() => setActiveView('questions')}
            activeOpacity={0.85}
            className="py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-md mt-2"
          >
            <Layers size={16} color="#ffffff" />
            <Text className="text-xs font-black text-primaryForeground">
              {isVi ? 'Chuyển sang trả lời câu hỏi' : 'Go to Questions'}
            </Text>
            <ChevronRight size={16} color="#ffffff" />
          </TouchableOpacity>
        </ScrollView>
      ) : (
        /* ==================================================================== */
        /* 2. QUESTIONS & ANSWERS VIEW */
        /* ==================================================================== */
        <ScrollView
          className="flex-1 p-4"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-16"
        >
          {/* Question Navigation Horizontal Pills */}
          <View className="mb-4 bg-surface p-3 rounded-2xl border border-border/80 shadow-sm">
            <Text className="text-xs font-black text-textPrimary mb-2">
              {rt('Danh sách câu hỏi')}
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ flexDirection: 'row', gap: 6 }}
            >
              {questions.map((q, idx) => {
                const qId = q._id || q.id || ''
                const isSelected = idx === activeQuestionIndex
                const isAnswered = Boolean(userAnswers[qId])

                return (
                  <TouchableOpacity
                    key={qId}
                    onPress={() => setActiveQuestionIndex(idx)}
                    className={`h-9 min-w-[36px] px-2 rounded-xl items-center justify-center border flex-row gap-1 ${
                      isSelected
                        ? 'bg-primary border-primary ring-2 ring-primary/20 shadow-xs'
                        : isAnswered
                          ? 'bg-successSoft border-success/40'
                          : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    <Text
                      className={`text-xs font-black ${
                        isSelected
                          ? 'text-white'
                          : isAnswered
                            ? 'text-success'
                            : 'text-textSecondary'
                      }`}
                    >
                      {idx + 1}
                    </Text>
                    {!!isAnswered && !isSelected ? (
                      <Check size={11} color={colors.success} />
                    ) : null}
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>

          {/* Current Question Card */}
          {currentQuestion ? (
            <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
              {/* Question Index & Skill Badge */}
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-[10px] font-black uppercase text-primary tracking-wider">
                  {rt('Câu {{current}} / {{total}}', { current: activeQuestionIndex + 1, total: questions.length })}
                </Text>
                <View className="bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                  <Text className="text-[10px] font-black text-primary">
                    {formatSkillLabel(currentQuestion.exercise_type)}
                  </Text>
                </View>
              </View>

              {/* Question Text */}
              <Text className="text-sm font-black text-textPrimary leading-5 mb-1">
                {currentQuestion.question_text_en}
              </Text>
              {currentQuestion.instruction_vi || currentQuestion.instruction_en ? <Text className="text-xs text-textSecondary mb-2">{currentQuestion.instruction_vi || currentQuestion.instruction_en}</Text> : null}
              {currentQuestion.line_start != null ? <Text className="text-xs text-textSecondary mb-2">{rt('Dòng')} {currentQuestion.line_start}{currentQuestion.line_end != null ? `–${currentQuestion.line_end}` : ''}</Text> : null}
              {currentQuestion.question_text_vi ? (
                <Text className="text-xs text-textSecondary italic leading-4 mb-2">
                  {currentQuestion.question_text_vi}
                </Text>
              ) : null}

              {/* Embedded Vocabulary Popover */}
              <GrammarVocabPopover
                vocabularies={currentQuestion.target_vocabularies}
              />

              {/* Options Selection */}
              <View className="gap-2.5 mt-4">
                {(
                  currentQuestion.options ||
                  currentQuestion.question_data?.options ||
                  []
                ).map((opt) => {
                  const isSelected = userAnswers[currentQId] === opt.key

                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => handleSelectOption(currentQId, opt.key)}
                      activeOpacity={0.8}
                      className={`flex-row items-center gap-3 p-3.5 rounded-2xl border ${
                        isSelected
                          ? 'bg-primary/10 border-primary shadow-xs'
                          : 'bg-surfaceSubtle border-border/70'
                      }`}
                    >
                      <View
                        className={`w-7 h-7 rounded-xl items-center justify-center border ${
                          isSelected
                            ? 'bg-primary border-primary'
                            : 'bg-surface border-border/80'
                        }`}
                      >
                        <Text
                          className={`text-xs font-black ${
                            isSelected ? 'text-white' : 'text-textPrimary'
                          }`}
                        >
                          {opt.key}
                        </Text>
                      </View>
                      <Text
                        className={`text-xs font-bold flex-1 leading-5 ${
                          isSelected
                            ? 'text-primary font-black'
                            : 'text-textPrimary'
                        }`}
                      >
                        {opt.text}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              {/* Question Navigation Prev / Next */}
              <View className="flex-row items-center justify-between mt-5 pt-3.5 border-t border-border/50">
                <TouchableOpacity
                  onPress={() =>
                    setActiveQuestionIndex((prev) => Math.max(0, prev - 1))
                  }
                  disabled={activeQuestionIndex === 0}
                  className={`flex-row items-center gap-1 py-2 px-3 rounded-xl bg-surfaceSubtle border border-border/60 ${
                    activeQuestionIndex === 0 ? 'opacity-30' : ''
                  }`}
                >
                  <ChevronLeft size={16} color={colors.textPrimary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {rt('Câu Trước')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setActiveView('passage')}
                  className="flex-row items-center gap-1 py-2 px-3 rounded-xl bg-primary/10 border border-primary/25"
                >
                  <BookOpen size={14} color={colors.primary} />
                  <Text className="text-xs font-black text-primary">
                    {rt('Xem Bài Đọc')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() =>
                    setActiveQuestionIndex((prev) =>
                      Math.min(questions.length - 1, prev + 1),
                    )
                  }
                  disabled={activeQuestionIndex === questions.length - 1}
                  className={`flex-row items-center gap-1 py-2 px-3 rounded-xl bg-surfaceSubtle border border-border/60 ${
                    activeQuestionIndex === questions.length - 1
                      ? 'opacity-30'
                      : ''
                  }`}
                >
                  <Text className="text-xs font-bold text-textPrimary">
                    {rt('Câu Sau')}
                  </Text>
                  <ChevronRight size={16} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </ScrollView>
      )}

      {/* Bottom Sticky Action Bar */}
      <View className="p-4 bg-surface border-t border-border/80 flex-row items-center justify-between">
        <View>
          <Text className="text-xs font-black text-textPrimary">
            {rt('Đã làm {{done}} / {{total}} câu', { done: answeredCount, total: questions.length })}
          </Text>
          <Text className="text-[10px] text-textTertiary font-semibold">
            {answeredCount === questions.length
              ? rt('Sẵn sàng nộp bài!')
              : rt('Còn {{count}} câu chưa chọn', { count: questions.length - answeredCount })}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleSubmitAttempt}
          disabled={isSubmitting || questions.length === 0 || !state.ready}
          activeOpacity={0.85}
          className={`px-6 py-3 rounded-2xl bg-primary flex-row items-center gap-2 shadow-sm ${
            isSubmitting ? 'opacity-60' : ''
          }`}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Check size={16} color="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground">
                {rt('Nộp Bài')}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Exit Modal */}
      <ReadingExitModal
        visible={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirmExit={() => {
          setShowExitModal(false)
          void leave()
        }}
      />
    </View>
  )
}
