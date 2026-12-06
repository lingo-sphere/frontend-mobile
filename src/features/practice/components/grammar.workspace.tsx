/**
 * @file grammar-workspace.tsx
 * @description Không gian làm bài tập ngữ pháp tương tác (Grammar Practice Session Workspace) trên Mobile
 * - Hỗ trợ 3 dạng bài: Trắc nghiệm (MULTIPLE_CHOICE), Điền khuyết (FILL_BLANK), Sắp xếp câu (ORDERING)
 * - Tra cứu từ vựng nhúng liên kết (VocabQuickPopover)
 * - Đồng hồ bấm giờ thực & Modal xác nhận tạm dừng
 * - Chấm điểm thời gian thực Realtime từng câu & Tự động lưu lỗi sai
 */

import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import {
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ArrowRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useGrammarSession } from '../hooks/use.grammar.session'
import { Action, Notice, Loading } from '@/features/practice/components/practice.ui'
import type {
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar.practice'
import { GrammarVocabPopover } from '@/features/practice/components/grammar.vocab.popover'
import { GrammarExitModal } from '@/features/practice/components/grammar.exit.modal'

interface GrammarWorkspaceProps {
  session: GrammarSession
  userId?: string
  onClose: () => void
  onFinish: (result: GrammarSessionResult) => void
  onRetry?: () => void
}

export function GrammarWorkspace({
  session,
  userId,
  onClose,
  onFinish,
}: GrammarWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const state = useGrammarSession(session, userId)
  const currentIndex = state.index,
    currentAnswer = state.currentAnswer
  const setCurrentAnswer = state.change
  const currentQuestion = session.questions[currentIndex]
  const totalQuestions = session.total_questions
  const isChecking = state.checking,
    isSubmitting = state.submitting
  const checkedState = {
    isChecked: Boolean(state.checked),
    isCorrect: state.checked?.is_correct || false,
    explanationVi: state.checked?.explanation_vi || state.checked?.explanation,
  }
  const reorderSelectedWords = currentAnswer ? currentAnswer.split(' ') : []
  const [showExitModal, setShowExitModal] = useState(false)
  const [exitError, setExitError] = useState('')
  const completed = useRef(false)
  const setPaused = state.setPaused
  useEffect(() => {
    setPaused(showExitModal)
  }, [showExitModal, setPaused])
  useEffect(() => {
    if (state.result && !completed.current) {
      completed.current = true
      onFinish(state.result)
    }
  }, [state.result, onFinish])
  const formattedTime = `${Math.floor(state.seconds / 60)
    .toString()
    .padStart(2, '0')}:${(state.seconds % 60).toString().padStart(2, '0')}`
  const handleSelectWord = (word: string) =>
    state.change([...reorderSelectedWords, word].join(' '))
  const handleRemoveWord = (index: number) =>
    state.change(reorderSelectedWords.filter((_, i) => i !== index).join(' '))
  const handleResetReorder = () => state.change('')
  const handleCheckAnswer = () => {
    void state.check()
  }
  const handleNextOrFinish = () => {
    if (currentIndex < totalQuestions - 1) state.next()
    else void state.submit()
  }
  const leave = async () => {
    try {
      await state.exit()
      onClose()
    } catch {
      setExitError(
        isVi
          ? 'Chưa lưu được tiến độ. Hãy thử lại hoặc tiếp tục làm bài.'
          : 'Could not save progress. Please try again or continue practicing.',
      )
      setShowExitModal(false)
    }
  }
  if (!state.ready) return <Loading />
  if (!currentQuestion)
    return (
      <Notice
        error={
          isVi
            ? 'Phiên không có câu hỏi hợp lệ.'
            : 'This session has no valid questions.'
        }
      />
    )

  const progressPercent = Math.round(
    ((currentIndex + 1) / totalQuestions) * 100,
  )

  return (
    <View className="flex-1 bg-surfaceSubtle">
      {state.error || state.saveError || exitError ? (
        <Notice
          error={state.error || state.saveError || exitError}
          onRetry={() => {
            if (state.pending) void state.submit()
            else void state.save().catch(() => {})
          }}
        />
      ) : null}
      {/* Workspace Top Header */}
      <View className="px-4 py-3 bg-surface border-b border-border/80 flex-row items-center justify-between shadow-sm">
        <View className="flex-row items-center gap-2 flex-1 mr-2">
          <View className="px-2 py-0.5 rounded-lg bg-primary">
            <Text className="text-[10px] font-black text-white">
              {session.cefr_level}
            </Text>
          </View>
          <Text
            className="text-xs font-black text-textPrimary flex-1"
            numberOfLines={1}
          >
            {isVi
              ? session.topic_name_vi || session.topic_name_en
              : session.topic_name_en || session.topic_name_vi}
          </Text>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
            <Clock size={12} color={theme.colors.textSecondary} />
            <Text className="font-mono text-xs font-bold text-textPrimary">
              {formattedTime}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowExitModal(true)}
            className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
          >
            <X size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Progress Bar */}
      <View className="h-1.5 w-full bg-surfaceSubtle border-b border-border/40">
        <View
          className="h-full bg-primary"
          style={{ width: `${progressPercent}%` }}
        />
      </View>

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Question Counter Card */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-black uppercase tracking-wider text-primary">
              {isVi ? 'Câu' : 'Question'} {currentIndex + 1} / {totalQuestions}
            </Text>
            <Text className="text-[10px] font-bold text-textTertiary">
              {currentQuestion.question_type === 'MULTIPLE_CHOICE' &&
                (isVi ? 'Trắc nghiệm 4 đáp án' : 'Multiple choice')}
              {currentQuestion.question_type === 'FILL_BLANK' &&
                (isVi ? 'Điền vào chỗ trống' : 'Fill in the blank')}
              {currentQuestion.question_type === 'ORDERING' &&
                (isVi ? 'Ghép từ thành câu' : 'Sentence ordering')}
            </Text>
          </View>

          {/* Question Text English & Vietnamese */}
          <Text className="text-base font-black text-textPrimary leading-6 mb-1">
            {currentQuestion.question_text_en}
          </Text>
          {currentQuestion.question_text_vi ? (
            <Text className="text-xs text-textSecondary italic leading-5 mb-2">
              {currentQuestion.question_text_vi}
            </Text>
          ) : null}

          {/* Quick Vocab Popover for embedded words */}
          <GrammarVocabPopover
            vocabularies={currentQuestion.target_vocabularies}
          />

          {/* ============================================================ */}
          {/* INTERACTION TYPES */}
          {/* ============================================================ */}

          {/* 1. MULTIPLE CHOICE */}
          {currentQuestion.question_type === 'MULTIPLE_CHOICE' &&
            currentQuestion.options && (
              <View className="gap-2.5 mt-4">
                {currentQuestion.options.map((opt) => {
                  const isSelected =
                    currentAnswer.toUpperCase() === opt.key.toUpperCase()

                  let optCardBg = 'bg-surfaceSubtle border-border/80'
                  let keyBg = 'bg-surface border-border/80 text-textPrimary'
                  let textColor = 'text-textPrimary'

                  if (isSelected) {
                    if (checkedState.isChecked) {
                      if (checkedState.isCorrect) {
                        optCardBg = 'bg-emerald-500/10 border-emerald-500/40'
                        keyBg = 'bg-emerald-600 text-white'
                        textColor = 'text-emerald-950 font-black'
                      } else {
                        optCardBg = 'bg-rose-500/10 border-rose-500/40'
                        keyBg = 'bg-rose-600 text-white'
                        textColor = 'text-rose-950 font-black'
                      }
                    } else {
                      optCardBg = 'bg-primary/10 border-primary'
                      keyBg = 'bg-primary text-white'
                      textColor = 'text-primary font-black'
                    }
                  }

                  return (
                    <TouchableOpacity
                      key={opt.key}
                      onPress={() => {
                        if (!checkedState.isChecked) {
                          setCurrentAnswer(opt.key)
                        }
                      }}
                      disabled={
                        checkedState.isChecked ||
                        isChecking ||
                        isSubmitting ||
                        state.pending
                      }
                      activeOpacity={0.8}
                      className={`flex-row items-center gap-3 p-3.5 rounded-2xl border ${optCardBg}`}
                    >
                      <View
                        className={`w-7 h-7 rounded-xl items-center justify-center border ${keyBg}`}
                      >
                        <Text
                          className={`text-xs font-black ${isSelected ? 'text-white' : 'text-textPrimary'}`}
                        >
                          {opt.key}
                        </Text>
                      </View>
                      <Text
                        className={`text-xs font-bold leading-5 flex-1 ${textColor}`}
                      >
                        {opt.text}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            )}

          {/* 2. FILL IN THE BLANK */}
          {currentQuestion.question_type === 'FILL_BLANK' && (
            <View className="mt-4 gap-2">
              <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                {isVi ? 'Nhập câu trả lời chính xác:' : 'Enter the correct answer:'}
              </Text>
              <TextInput
                value={currentAnswer}
                onChangeText={(txt) => {
                  if (!checkedState.isChecked) {
                    setCurrentAnswer(txt)
                  }
                }}
                editable={
                  !checkedState.isChecked &&
                  !isChecking &&
                  !isSubmitting &&
                  !state.pending
                }
                placeholder={
                  isVi
                    ? 'Nhập từ hoặc cụm từ chia thì...'
                    : 'Type a word or conjugated phrase...'
                }
                placeholderTextColor={theme.colors.textTertiary}
                className="bg-surfaceSubtle border border-border rounded-2xl px-4 py-3.5 text-xs font-bold text-textPrimary leading-5"
              />
            </View>
          )}

          {/* 3. SENTENCE REORDERING */}
          {currentQuestion.question_type === 'ORDERING' &&
            currentQuestion.ordering_items && (
              <View className="mt-4 gap-3">
                {/* Drop Area / Sentence Constructed */}
                <View className="min-h-[70px] rounded-2xl border-2 border-dashed border-primary/30 bg-surfaceSubtle p-3 flex-row flex-wrap items-center gap-1.5">
                  {reorderSelectedWords.length === 0 ? (
                    <Text className="text-xs text-textTertiary font-medium">
                      {isVi
                        ? 'Chạm vào các khối từ bên dưới để ghép thành câu hoàn chỉnh...'
                        : 'Tap the word blocks below to build a complete sentence...'}
                    </Text>
                  ) : (
                    reorderSelectedWords.map((word, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => handleRemoveWord(idx)}
                        disabled={
                          checkedState.isChecked ||
                          isChecking ||
                          isSubmitting ||
                          state.pending
                        }
                        activeOpacity={0.75}
                        className="flex-row items-center gap-1 bg-primary px-3 py-1.5 rounded-xl shadow-sm"
                      >
                        <Text className="text-xs font-black text-white">
                          {word}
                        </Text>
                        <X size={12} color="#ffffff" className="opacity-80" />
                      </TouchableOpacity>
                    ))
                  )}
                </View>

                {/* Word Bank */}
                <View>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                      {isVi ? 'Ngân hàng từ:' : 'Word bank:'}
                    </Text>
                    {reorderSelectedWords.length > 0 &&
                      !checkedState.isChecked && (
                        <TouchableOpacity onPress={handleResetReorder}>
                          <Text className="text-[11px] font-bold text-primary">
                            {isVi ? 'Đặt lại' : 'Reset'}
                          </Text>
                        </TouchableOpacity>
                      )}
                  </View>

                  <View className="flex-row flex-wrap gap-2">
                    {currentQuestion.ordering_items.map((word, idx) => {
                      const timesUsed = reorderSelectedWords.filter(
                        (w) => w === word,
                      ).length
                      const timesInSource =
                        currentQuestion.ordering_items?.filter(
                          (w) => w === word,
                        ).length || 1
                      const isExhausted = timesUsed >= timesInSource

                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => handleSelectWord(word)}
                          disabled={isExhausted || checkedState.isChecked}
                          activeOpacity={0.8}
                          className={`px-3.5 py-2 rounded-xl border ${
                            isExhausted
                              ? 'bg-surfaceSubtle border-border/40 opacity-30'
                              : 'bg-surface border-border/80 shadow-sm'
                          }`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              isExhausted
                                ? 'text-textTertiary'
                                : 'text-textPrimary'
                            }`}
                          >
                            {word}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </View>
                </View>
              </View>
            )}
        </View>

        {/* Realtime Check Result Banner */}
        {!!checkedState.isChecked && (
          <View
            className={`p-4 rounded-3xl mb-4 border shadow-sm ${
              checkedState.isCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-rose-500/10 border-rose-500/30'
            }`}
          >
            <View className="flex-row items-start gap-2.5">
              {checkedState.isCorrect ? (
                <CheckCircle2
                  size={20}
                  color={theme.colors.success}
                  className="mt-0.5"
                />
              ) : (
                <XCircle
                  size={20}
                  color={theme.colors.error}
                  className="mt-0.5"
                />
              )}
              <View className="flex-1">
                <Text
                  className={`text-sm font-black ${
                    checkedState.isCorrect
                      ? 'text-emerald-800'
                      : 'text-rose-800'
                  }`}
                >
                  {checkedState.isCorrect
                    ? isVi
                      ? 'Chính Xác! Làm Rất Tốt!'
                      : 'Correct! Well Done!'
                    : isVi
                      ? 'Chưa Chính Xác!'
                      : 'Not Quite Right!'}
                </Text>
                {!checkedState.isCorrect && (
                  <Text className="text-[11px] text-textSecondary mt-0.5">
                    {isVi
                      ? 'Câu hỏi này đã được tự động lưu vào Sổ tay lỗi sai để bạn ôn tập.'
                      : 'This question was automatically saved to your Mistake Notebook for review.'}
                  </Text>
                )}
              </View>
            </View>

            {/* Instruction / Explanation */}
            {checkedState.explanationVi ? (
              <View className="mt-3 pt-2.5 border-t border-border/40 flex-row items-start gap-1.5">
                <Lightbulb
                  size={14}
                  color={theme.colors.warning}
                  className="mt-0.5"
                />
                <Text className="text-xs text-textPrimary leading-5 flex-1 font-medium">
                  {checkedState.explanationVi}
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View className="p-4 bg-surface border-t border-border/80 flex-row items-center justify-between">
        <Text className="text-xs font-bold text-textTertiary">
          {currentIndex + 1} / {totalQuestions} {isVi ? 'câu' : 'questions'}
        </Text>

        {!checkedState.isChecked ? (
          <TouchableOpacity
            onPress={handleCheckAnswer}
            disabled={!currentAnswer.trim() || isChecking}
            activeOpacity={0.85}
            className={`px-7 py-3 rounded-2xl bg-primary flex-row items-center gap-1.5 shadow-sm ${
              !currentAnswer.trim() || isChecking ? 'opacity-40' : ''
            }`}
          >
            {isChecking ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-xs font-black text-primaryForeground">
                {isVi ? 'Kiểm Tra' : 'Check'}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleNextOrFinish}
            disabled={isSubmitting}
            activeOpacity={0.85}
            className="px-6 py-3 rounded-2xl bg-primary flex-row items-center gap-1.5 shadow-sm"
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Text className="text-xs font-black text-primaryForeground">
                  {currentIndex < totalQuestions - 1
                    ? isVi
                      ? 'Câu Tiếp Theo'
                      : 'Next Question'
                    : isVi
                      ? 'Xem Kết Quả'
                      : 'View Results'}
                </Text>
                <ArrowRight size={15} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {!checkedState.isChecked && !state.pending && (
        <View className="px-4 pb-3 bg-surface">
          <Action
            secondary
            label={
              currentIndex < totalQuestions - 1
                ? isVi
                  ? 'Bỏ qua câu này'
                  : 'Skip this question'
                : isVi
                  ? 'Nộp bài với các đáp án hiện tại'
                  : 'Submit current answers'
            }
            disabled={isChecking || isSubmitting}
            onPress={handleNextOrFinish}
          />
        </View>
      )}
      {/* Exit Confirmation Modal */}
      <GrammarExitModal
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
