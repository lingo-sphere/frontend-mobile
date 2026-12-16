/**
 * @file grammar-workspace.tsx
 * @description Không gian làm bài tập ngữ pháp tương tác (Grammar Practice Session Workspace) trên Mobile
 * - Hỗ trợ 3 dạng bài: Trắc nghiệm (MULTIPLE_CHOICE), Điền khuyết (FILL_BLANK), Sắp xếp câu (ORDERING)
 * - Tra cứu từ vựng nhúng liên kết (VocabQuickPopover)
 * - Đồng hồ bấm giờ thực & Modal xác nhận tạm dừng
 * - Chấm điểm thời gian thực Realtime từng câu & Tự động lưu lỗi sai
 */

import { useState, useEffect, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  BackHandler,
} from 'react-native'
import { usePreventRemove } from 'expo-router'
import { Image } from 'expo-image'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  X,
  Clock,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ArrowRight,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import { useGrammarSession } from '../hooks/use.grammar.session'
import { Notice, Loading } from '@/features/practice/components/practice.ui'
import type {
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar.practice'
import { GrammarVocabPopover } from '@/features/practice/components/grammar.vocab.popover'
import { GrammarExitModal } from '@/features/practice/components/grammar.exit.modal'
import { tokenizeOrderingAnswer } from '@/features/practice/lib/grammar.ordering'

function GrammarQuestionMedia({
  mediaId,
  isVi,
}: {
  mediaId?: string
  isVi: boolean
}) {
  const { colors } = useTheme()
  const uri = mediaId ? resolveMediaUrl(mediaId) : ''
  const isAudio = Boolean(
    mediaId && /\.(mp3|wav|m4a|ogg|aac|webm)(\?|$)/i.test(mediaId),
  )
  const [imageFailed, setImageFailed] = useState(false)
  const player = useAudioPlayer(isAudio && uri ? { uri } : null, {
    updateInterval: 250,
  })
  const status = useAudioPlayerStatus(player)

  useEffect(() => {
    setImageFailed(false)
  }, [uri])

  useEffect(
    () => () => {
      player.pause()
    },
    [player],
  )

  if (!uri) return null

  if (isAudio) {
    return (
      <TouchableOpacity
        disabled={!status.isLoaded}
        onPress={() => (status.playing ? player.pause() : player.play())}
        activeOpacity={0.8}
        className="mt-2 mb-1 flex-row items-center justify-center gap-2 bg-primarySoft border border-primary/25 rounded-xl py-2.5 px-3"
      >
        <Volume2 size={15} color={colors.primary} />
        <Text className="text-xs font-bold text-primary">
          {!status.isLoaded
            ? isVi
              ? 'Đang tải audio...'
              : 'Loading audio...'
            : status.playing
              ? isVi
                ? 'Tạm dừng đoạn nghe'
                : 'Pause audio'
              : isVi
                ? 'Nghe audio câu hỏi'
                : 'Play question audio'}
        </Text>
      </TouchableOpacity>
    )
  }

  if (imageFailed) return null

  return (
    <View className="mt-2 mb-1 rounded-2xl overflow-hidden bg-surfaceSubtle border border-border/60">
      <Image
        source={{ uri }}
        contentFit="contain"
        style={{ width: '100%', height: 170 }}
        accessibilityLabel={isVi ? 'Hình minh họa câu hỏi' : 'Question media'}
        onError={() => setImageFailed(true)}
      />
    </View>
  )
}

interface GrammarWorkspaceProps {
  session: GrammarSession
  userId?: string
  onClose: () => void
  onFinish: (result: GrammarSessionResult) => void
  onRetry?: () => void
  /** Nhãn nút thoát khi phiên tạo từ lỗi Speaking/Writing. */
  exitLabel?: string
}

export function GrammarWorkspace({
  session,
  userId,
  onClose,
  onFinish,
  exitLabel,
}: GrammarWorkspaceProps) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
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
    correctAnswer: state.checked?.correct_answer || '',
    explanationVi: state.checked?.explanation_vi || state.checked?.explanation,
  }
  const reorderSelectedWords = useMemo(
    () => tokenizeOrderingAnswer(currentAnswer, currentQuestion?.ordering_items || []),
    [currentAnswer, currentQuestion?.ordering_items],
  )
  const [showExitModal, setShowExitModal] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const repeatExit = useRef<(() => void) | null>(null)
  const [exitError, setExitError] = useState('')
  const completed = useRef(false)
  const setPaused = state.setPaused
  usePreventRemove(!leaving && !state.result, ({ repeat }) => {
    repeatExit.current = repeat
    setShowExitModal(true)
  })
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (state.result || leaving) return false
      repeatExit.current = null
      setShowExitModal(true)
      return true
    })
    return () => sub.remove()
  }, [state.result, leaving])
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
      setLeaving(true)
      const repeat = repeatExit.current
      repeatExit.current = null
      if (repeat) repeat()
      else onClose()
    } catch {
      repeatExit.current = null
      setExitError(t('grammarPractice.saveProgressError'))
      setShowExitModal(false)
    }
  }
  if (!state.ready) return <Loading />
  if (!currentQuestion) return <Notice error={t('grammarPractice.invalidSession')} />

  const progressPercent = Math.round(
    ((currentIndex + 1) / totalQuestions) * 100,
  )
  const normalizedCorrectAnswer = checkedState.correctAnswer.trim().toLowerCase()
  const matchedCorrectOption =
    currentQuestion.question_type === 'MULTIPLE_CHOICE' &&
    currentQuestion.options &&
    Boolean(normalizedCorrectAnswer)
      ? currentQuestion.options.find(
          (opt) =>
            opt.key.trim().toLowerCase() === normalizedCorrectAnswer ||
            opt.text.trim().toLowerCase() === normalizedCorrectAnswer,
        )
      : undefined
  const displayCorrectAnswer = matchedCorrectOption
    ? `${matchedCorrectOption.key}. ${matchedCorrectOption.text}`
    : checkedState.correctAnswer
  const questionTypeLabel =
    currentQuestion.question_type === 'MULTIPLE_CHOICE'
      ? t('grammarPractice.typeMultipleChoice')
      : currentQuestion.question_type === 'FILL_BLANK'
        ? t('grammarPractice.typeFillBlank')
        : currentQuestion.question_type === 'SHORT_ANSWER'
          ? isVi
            ? 'Trả lời ngắn'
            : 'Short answer'
          : currentQuestion.question_type === 'ORDERING'
            ? t('grammarPractice.typeOrdering')
            : ''

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-surfaceSubtle"
    >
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
            {session.topic_name_vi || session.topic_name_en}
          </Text>
        </View>

        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
            <Clock size={12} color={colors.textSecondary} />
            <Text className="font-mono text-xs font-bold text-textPrimary">
              {formattedTime}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              repeatExit.current = null
              setShowExitModal(true)
            }}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isVi ? 'Thoát bài tập' : 'Exit exercise'}
            className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
          >
            <X size={18} color={colors.textSecondary} />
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

      <ScrollView
        className="flex-1 p-4"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Question Counter Card */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-black uppercase tracking-wider text-primary">
              {t('grammarPractice.questionCounter', { current: currentIndex + 1, total: totalQuestions })}
            </Text>
            <Text className="text-[10px] font-bold text-textTertiary">
              {questionTypeLabel}
            </Text>
          </View>

          {/* Optional Instruction (VI / EN) */}
          {Boolean(
            isVi
              ? currentQuestion.instruction_vi || currentQuestion.instruction_en
              : currentQuestion.instruction_en || currentQuestion.instruction_vi,
          ) ? (
            <View className="bg-primary/5 border border-primary/15 rounded-xl px-3 py-2 mb-2.5">
              <Text className="text-xs font-semibold text-primary leading-5">
                {isVi
                  ? currentQuestion.instruction_vi || currentQuestion.instruction_en
                  : currentQuestion.instruction_en || currentQuestion.instruction_vi}
              </Text>
            </View>
          ) : null}

          {/* Question Text English & Vietnamese */}
          <Text className="text-base font-black text-textPrimary leading-6 mb-1">
            {currentQuestion.question_text_en}
          </Text>
          {currentQuestion.question_text_vi ? (
            <Text className="text-xs text-textSecondary italic leading-5 mb-2">
              {currentQuestion.question_text_vi}
            </Text>
          ) : null}

          {/* Optional Question Media (Image / Audio) */}
          <GrammarQuestionMedia
            mediaId={currentQuestion.media_id}
            isVi={isVi}
          />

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
                  const isCorrectOption =
                    checkedState.isChecked &&
                    Boolean(normalizedCorrectAnswer) &&
                    (opt.key.trim().toLowerCase() === normalizedCorrectAnswer ||
                      opt.text.trim().toLowerCase() === normalizedCorrectAnswer)

                  let optCardBg = 'bg-surfaceSubtle border-border/80'
                  let keyBg = 'bg-surface border-border/80'
                  let keyTextColor = 'text-textPrimary'
                  let textColor = 'text-textPrimary'

                  if (checkedState.isChecked) {
                    if (isCorrectOption || (isSelected && checkedState.isCorrect)) {
                      optCardBg = 'bg-successSoft border-success/40'
                      keyBg = 'bg-success border-success'
                      keyTextColor = 'text-white'
                      textColor = 'text-success font-black'
                    } else if (isSelected && !checkedState.isCorrect) {
                      optCardBg = 'bg-errorSoft border-error/40'
                      keyBg = 'bg-error border-error'
                      keyTextColor = 'text-white'
                      textColor = 'text-error font-black'
                    }
                  } else if (isSelected) {
                    optCardBg = 'bg-primary/10 border-primary'
                    keyBg = 'bg-primary border-primary'
                    keyTextColor = 'text-white'
                    textColor = 'text-primary font-black'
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
                        <Text className={`text-xs font-black ${keyTextColor}`}>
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

          {/* 2. FILL IN THE BLANK / SHORT ANSWER */}
          {(currentQuestion.question_type === 'FILL_BLANK' ||
            currentQuestion.question_type === 'SHORT_ANSWER') && (
            <View className="mt-4 gap-2">
              <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                {t('grammarPractice.fillBlankPrompt')}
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
                placeholder={t('grammarPractice.fillBlankPlaceholder')}
                placeholderTextColor={colors.textTertiary}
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
                      {t('grammarPractice.orderingDropHint')}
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
                        <X size={12} color="#ffffff" style={{ opacity: 0.8 }} />
                      </TouchableOpacity>
                    ))
                  )}
                </View>

                {/* Word Bank */}
                <View>
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-[10px] font-black uppercase text-textTertiary tracking-wider">
                      {t('grammarPractice.wordBank')}
                    </Text>
                    {reorderSelectedWords.length > 0 &&
                      !checkedState.isChecked && (
                        <TouchableOpacity onPress={handleResetReorder}>
                          <Text className="text-[11px] font-bold text-primary">
                            {t('grammarPractice.reset')}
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
                ? 'bg-successSoft border-success/30'
                : 'bg-errorSoft border-error/30'
            }`}
          >
            <View className="flex-row items-start gap-2.5">
              {checkedState.isCorrect ? (
                <CheckCircle2
                  size={20}
                  color={colors.success}
                  style={{ marginTop: 2 }}
                />
              ) : (
                <XCircle
                  size={20}
                  color={colors.error}
                  style={{ marginTop: 2 }}
                />
              )}
              <View className="flex-1">
                <Text
                  className={`text-sm font-black ${
                    checkedState.isCorrect
                      ? 'text-success'
                      : 'text-error'
                  }`}
                >
                  {checkedState.isCorrect
                    ? t('grammarPractice.correctTitle')
                    : t('grammarPractice.incorrectTitle')}
                </Text>
                {!checkedState.isCorrect && (
                  <Text className="text-[11px] text-textSecondary mt-0.5">
                    {t('grammarPractice.savedToMistakesHint')}
                  </Text>
                )}
              </View>
            </View>

            {!checkedState.isCorrect && Boolean(displayCorrectAnswer) ? (
              <View className="mt-3 pt-2.5 border-t border-border/40 flex-row flex-wrap items-center gap-1.5">
                <Text className="text-xs font-bold text-textSecondary">
                  {isVi ? 'Đáp án đúng:' : 'Correct answer:'}
                </Text>
                <View className="bg-successSoft border border-success/30 px-2 py-0.5 rounded-lg">
                  <Text className="text-xs font-black text-success">
                    {displayCorrectAnswer}
                  </Text>
                </View>
              </View>
            ) : null}

            {/* Instruction / Explanation */}
            {checkedState.explanationVi ? (
              <View className="mt-3 pt-2.5 border-t border-border/40 flex-row items-start gap-1.5">
                <Lightbulb
                  size={14}
                  color={colors.warning}
                  style={{ marginTop: 2 }}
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
      <View className="px-4 py-3 bg-surface border-t border-border/80 flex-row items-center justify-between gap-3">
        {!checkedState.isChecked && !state.pending ? (
          <TouchableOpacity
            onPress={handleNextOrFinish}
            disabled={isChecking || isSubmitting}
            hitSlop={6}
            activeOpacity={0.7}
            accessibilityRole="button"
            className={`min-h-[44px] px-2 justify-center ${
              isChecking || isSubmitting ? 'opacity-40' : ''
            }`}
          >
            <Text className="text-xs font-bold text-textSecondary">
              {currentIndex < totalQuestions - 1
                ? isVi
                  ? 'Bỏ qua'
                  : 'Skip'
                : isVi
                  ? 'Nộp bài'
                  : 'Submit'}
            </Text>
          </TouchableOpacity>
        ) : (
          <Text
            className="text-xs font-bold text-textTertiary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {currentIndex + 1} / {totalQuestions} {t('grammarPractice.questionsUnit')}
          </Text>
        )}

        {state.pending ? (
          <TouchableOpacity
            onPress={() => void state.submit()}
            disabled={isSubmitting}
            activeOpacity={0.85}
            className={`min-h-[44px] px-6 py-2.5 rounded-2xl bg-primary flex-row items-center justify-center gap-1.5 shadow-sm ${
              isSubmitting ? 'opacity-40' : ''
            }`}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Text className="text-xs font-black text-primaryForeground">
                  {isVi ? 'Thử nộp lại' : 'Retry submit'}
                </Text>
                <ArrowRight size={15} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        ) : !checkedState.isChecked ? (
          <TouchableOpacity
            onPress={handleCheckAnswer}
            disabled={!currentAnswer.trim() || isChecking}
            activeOpacity={0.85}
            className={`min-h-[44px] px-7 py-2.5 rounded-2xl bg-primary flex-row items-center justify-center gap-1.5 shadow-sm ${
              !currentAnswer.trim() || isChecking ? 'opacity-40' : ''
            }`}
          >
            {isChecking ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-xs font-black text-primaryForeground">
                {t('grammarPractice.checkAnswer')}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleNextOrFinish}
            disabled={isSubmitting}
            activeOpacity={0.85}
            className="min-h-[44px] px-6 py-2.5 rounded-2xl bg-primary flex-row items-center justify-center gap-1.5 shadow-sm"
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Text className="text-xs font-black text-primaryForeground">
                  {currentIndex < totalQuestions - 1
                    ? t('grammarPractice.nextQuestion')
                    : t('grammarPractice.viewResults')}
                </Text>
                <ArrowRight size={15} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      {/* Exit Confirmation Modal */}
      <GrammarExitModal
        visible={showExitModal}
        exitLabel={exitLabel}
        onClose={() => {
          repeatExit.current = null
          setShowExitModal(false)
        }}
        onConfirmExit={() => {
          setShowExitModal(false)
          void leave()
        }}
      />
    </KeyboardAvoidingView>
  )
}
