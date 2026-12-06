/**
 * @file reading-workspace.tsx
 * @description Không gian luyện đọc tương tác đa dạng trên Mobile:
 * - Hỗ trợ 4 định dạng bài đọc: TOEIC Part 6, TOEIC Part 7, Real-World Task và Information Matching
 * - Cơ chế chuyển đổi 1-chạm giữa "Bài Đọc / Dữ Liệu" và "Câu Hỏi & Đáp Án"
 * - Đồng hồ đếm ngược theo Presets (Quick, Standard, Intensive) & Tự động nộp khi hết giờ
 * - Phân loại 8 vi kỹ năng đọc & Tra cứu từ vựng nhúng liên kết
 */

import { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Clock,
  BookOpen,
  CheckCircle2,
  Target,
  Layers,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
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

interface ReadingWorkspaceProps {
  passage: ReadingPassage
  timeLimitSeconds: number
  session: ReadingSession
  onBack: () => void
  onFinish: (result: ReadingAttemptResultEnhanced) => void
}

export function ReadingWorkspace({
  passage,
  timeLimitSeconds,
  session,
  onBack,
  onFinish,
}: ReadingWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const questions: ReadingQuestion[] = passage.questions || []
  const readingType = passage.reading_type || 'PART_7'
  const passageTitle = isVi
    ? passage.title_vi || passage.title
    : passage.title || passage.title_vi

  // View state: 'passage' (Đọc tài liệu) | 'questions' (Trả lời câu hỏi)
  const [activeView, setActiveView] = useState<'passage' | 'questions'>(
    'passage',
  )
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0)
  const state = useReadingSession(passage, session)
  const { userAnswers, remaining: secondsRemaining, isSubmitting } = state
  const [showExitModal, setShowExitModal] = useState(false)
  const completed = useRef(false)
  useEffect(() => {
    if (state.attemptResult && !completed.current) {
      completed.current = true
      onFinish(state.attemptResult)
    }
  }, [state.attemptResult, onFinish])
  const handleSelectOption = state.select
  const handleSubmitAttempt = () => {
    void state.submit()
  }
  const [exitError, setExitError] = useState('')
  const leave = async () => {
    try {
      await state.exit()
      onBack()
    } catch {
      setExitError(
        isVi
          ? 'Chưa đồng bộ được tiến độ. Hãy thử lại trước khi thoát.'
          : 'Could not sync progress. Please try again before exiting.',
      )
    }
  }
  if (!state.ready) return <Loading />

  const answeredCount = Object.keys(userAnswers).length
  const currentQuestion: ReadingQuestion | undefined =
    questions[activeQuestionIndex]
  const currentQId = currentQuestion
    ? currentQuestion._id || currentQuestion.id || ''
    : ''
  const isTimeCritical = secondsRemaining <= 60

  // Format label for skill type
  const formatSkillLabel = (skillType?: string) => {
    switch (skillType) {
      case 'MAIN_IDEA':
        return isVi ? 'Ý chính của bài' : 'Main Idea'
      case 'SPECIFIC_DETAIL':
        return isVi ? 'Chi tiết cụ thể' : 'Specific Detail'
      case 'VOCABULARY_IN_CONTEXT':
        return isVi ? 'Từ vựng ngữ cảnh' : 'Vocabulary in Context'
      case 'INFERENCE':
        return isVi ? 'Suy luận logic' : 'Inference'
      case 'SENTENCE_INSERTION':
        return isVi ? 'Điền câu vào đoạn' : 'Sentence Insertion'
      case 'PARTS_OF_SPEECH':
        return isVi ? 'Từ loại & Ngữ pháp' : 'Parts of Speech'
      case 'VERB_TENSE':
        return isVi ? 'Chia thì động từ' : 'Verb Tense'
      case 'TASK_CONSTRAINTS':
        return isVi ? 'Tiêu chí ràng buộc' : 'Task Constraints'
      default:
        return isVi ? 'Đọc hiểu' : 'Reading Comprehension'
    }
  }

  return (
    <View className="flex-1 bg-surfaceSubtle">
      {state.error ? (
        <Notice error={state.error} onRetry={handleSubmitAttempt} />
      ) : null}
      {exitError ? (
        <Notice error={exitError} onRetry={() => void leave()} />
      ) : null}
      {state.saveError ? (
        <Notice error={state.saveError} onRetry={() => void state.save()} />
      ) : null}
      {/* Top Header Bar */}
      <View className="px-4 py-3 bg-surface border-b border-border/80 flex-row items-center justify-between shadow-sm">
        <TouchableOpacity
          onPress={() => setShowExitModal(true)}
          className="flex-row items-center gap-1.5 py-1 px-2.5 -ml-2 rounded-xl active:bg-surfaceSubtle"
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
          <Text className="text-xs font-bold text-textPrimary">
            {isVi ? 'Thoát' : 'Exit'}
          </Text>
        </TouchableOpacity>

        <View className="items-center flex-1 mx-2">
          <Text
            className="text-xs font-black text-textPrimary"
            numberOfLines={1}
          >
            {passageTitle}
          </Text>
          <Text className="text-[10px] text-textTertiary font-semibold">
            {passage.cefr_level || 'B1'} • {questions.length}{' '}
            {isVi ? 'câu hỏi' : 'questions'}
          </Text>
        </View>

        {/* Realtime Countdown Timer Pill */}
        <View
          className={`flex-row items-center gap-1 px-2.5 py-1 rounded-xl border ${
            isTimeCritical
              ? 'bg-rose-500/15 border-rose-500/30'
              : 'bg-primary/10 border-primary/25'
          }`}
        >
          <Clock
            size={12}
            color={isTimeCritical ? theme.colors.error : theme.colors.primary}
          />
          <Text
            className={`font-mono text-xs font-black ${
              isTimeCritical ? 'text-rose-700' : 'text-primary'
            }`}
          >
            {formatReadingTime(secondsRemaining)}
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
              activeView === 'passage' ? '#ffffff' : theme.colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-black ${
              activeView === 'passage'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {isVi ? 'Bài Đọc & Dữ Liệu' : 'Passage & Data'}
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
                : theme.colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-black ${
              activeView === 'questions'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {isVi ? 'Câu Hỏi' : 'Questions'} ({answeredCount}/{questions.length})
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
          {!!passage.media_id && (
            <PracticeAttachment
              id={passage.media_id}
              kind={passage.media_type}
              title={passageTitle || ''}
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
                  {isVi
                    ? 'Chạm vào ô đục lỗ để làm bài'
                    : 'Switch to Questions tab to answer blanks'}
                </Text>
              </View>

              <Text className="text-sm font-semibold text-textPrimary leading-7">
                {passage.content}
              </Text>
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
                    {isVi ? 'Nguồn' : 'Source'}: {passage.source}
                  </Text>
                ) : null}
              </View>

              <Text className="text-xs font-normal text-textPrimary leading-6">
                {passage.content}
              </Text>
            </View>
          )}

          {/* Format 3: Real-World Task */}
          {readingType === 'REAL_WORLD_TASK' && (
            <View className="gap-3 mb-4">
              {/* Mission Brief Box */}
              <View className="bg-primary/5 rounded-3xl p-4 border border-primary/20 shadow-sm">
                <View className="flex-row items-center gap-1.5 mb-2">
                  <Target size={15} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-primary uppercase tracking-wider">
                    {isVi ? 'Nhiệm Vụ Của Bạn (Mission Brief)' : 'Your Mission Brief'}
                  </Text>
                </View>

                <Text className="text-xs text-textSecondary font-medium leading-5 mb-3">
                  {passage.passage_metadata?.scenario_description ||
                    passage.content}
                </Text>

                {/* Requirements Checklist */}
                {!!passage.passage_metadata?.requirements && (
                  <View className="pt-2.5 border-t border-primary/15 gap-1.5">
                    <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                      {isVi ? 'Tiêu chí cần đạt:' : 'Requirements:'}
                    </Text>
                    {passage.passage_metadata.requirements.map((req, idx) => (
                      <View key={idx} className="flex-row items-center gap-2">
                        <CheckCircle2 size={13} color={theme.colors.success} />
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
                    {isVi ? 'Bảng Thẻ Dữ Liệu Đối Chiếu' : 'Reference Data Cards'}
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

                      <View className="gap-1">
                        {Object.entries(card.details).map(([key, val]) => (
                          <View
                            key={key}
                            className="flex-row justify-between text-xs"
                          >
                            <Text className="text-[11px] text-textTertiary font-medium">
                              {key}:
                            </Text>
                            <Text className="text-[11px] font-bold text-textPrimary">
                              {val}
                            </Text>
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
                passage.passage_metadata.info_paragraphs.map((p) => (
                  <View
                    key={p.key}
                    className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm"
                  >
                    <View className="bg-primary px-2.5 py-0.5 rounded-lg self-start mb-2">
                      <Text className="text-xs font-black text-white">
                        {isVi ? 'Đoạn' : 'Paragraph'} [{p.key}] — {p.title}
                      </Text>
                    </View>
                    <Text className="text-xs text-textSecondary leading-5">
                      {p.text}
                    </Text>
                  </View>
                ))
              ) : (
                <View className="bg-surface rounded-2xl p-4 border border-border/80">
                  <Text className="text-xs text-textPrimary leading-5">
                    {passage.content}
                  </Text>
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
              {isVi ? 'Chuyển Sang Trả Lời Câu Hỏi' : 'Go to Questions'} ({answeredCount}/{questions.length})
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
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-xs font-black text-textPrimary">
                {isVi ? 'Danh sách câu hỏi' : 'Question List'}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary">
                {answeredCount} / {questions.length}{' '}
                {isVi ? 'câu đã trả lời' : 'answered'}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="flex-row gap-1.5"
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
                          ? 'bg-emerald-500/15 border-emerald-500/40'
                          : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    <Text
                      className={`text-xs font-black ${
                        isSelected
                          ? 'text-white'
                          : isAnswered
                            ? 'text-emerald-800'
                            : 'text-textSecondary'
                      }`}
                    >
                      {idx + 1}
                    </Text>
                    {!!isAnswered && !isSelected ? (
                      <Check size={11} color={theme.colors.success} />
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
                  {isVi ? 'Câu' : 'Question'} {activeQuestionIndex + 1} / {questions.length}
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
              {isVi && currentQuestion.question_text_vi ? (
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
                  <ChevronLeft size={16} color={theme.colors.textPrimary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {isVi ? 'Câu Trước' : 'Previous'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => setActiveView('passage')}
                  className="flex-row items-center gap-1 py-2 px-3 rounded-xl bg-primary/10 border border-primary/25"
                >
                  <BookOpen size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-primary">
                    {isVi ? 'Xem Bài Đọc' : 'View Passage'}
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
                    {isVi ? 'Câu Sau' : 'Next'}
                  </Text>
                  <ChevronRight size={16} color={theme.colors.textPrimary} />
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
            {isVi
              ? `Đã làm ${answeredCount} / ${questions.length} câu`
              : `Answered ${answeredCount} / ${questions.length}`}
          </Text>
          <Text className="text-[10px] text-textTertiary font-semibold">
            {answeredCount === questions.length
              ? isVi
                ? 'Sẵn sàng nộp bài!'
                : 'Ready to submit!'
              : isVi
                ? `Còn ${questions.length - answeredCount} câu chưa chọn`
                : `${questions.length - answeredCount} unanswered`}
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
                {isVi ? 'Nộp Bài' : 'Submit'}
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
