/**
 * @file grammar-result-modal.tsx
 * @description Modal tổng kết kết quả phiên luyện tập ngữ pháp chuẩn UI/UX Promax:
 *              - Executive Hero Card (Điểm phần trăm, CEFR, Tỷ lệ đúng, Thời gian làm)
 *              - SRS Mistake Sync Alert Banner (Đồng bộ Sổ tay lỗi sai tự động)
 *              - 3 Segmented Tabs:
 *                1. Câu sai & Giải thích (Mistakes & Explanations Accordion)
 *                2. Toàn bộ câu hỏi (All Questions với bộ lọc Tất cả / Sai / Đúng)
 *                3. Củng cố & Lộ trình (SRS Roadmap & Tra cứu lý thuyết)
 */

import React, { useState, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  X,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  BookOpen,
  Check,
  Lightbulb,
  Sparkles,
  AlertTriangle,
  FileText,
  Layers,
  ChevronDown,
  ChevronUp,
  Bookmark,
  ExternalLink,
  ChevronRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import type {
  GrammarQuestionItem,
  GrammarSessionResult,
  GrammarSessionResultDetail,
} from '@/features/practice/types/grammar.practice'

interface GrammarResultModalProps {
  visible: boolean
  result: GrammarSessionResult | null
  questions?: GrammarQuestionItem[]
  topicTitle: string
  topicTitleEn?: string
  cefrLevel?: string
  theorySlug?: string | null
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

function formatAnswerDisplay(
  rawAnswer: string | undefined,
  question?: GrammarQuestionItem,
): string {
  const trimmed = (rawAnswer || '').trim()
  if (!trimmed) return ''
  if (
    question?.question_type === 'MULTIPLE_CHOICE' &&
    question.options?.length
  ) {
    const normalized = trimmed.toLowerCase()
    const matched = question.options.find(
      (opt) =>
        opt.key.trim().toLowerCase() === normalized ||
        opt.text.trim().toLowerCase() === normalized,
    )
    if (matched) return `${matched.key}. ${matched.text}`
  }
  return trimmed
}

function cleanExplanation(raw?: string): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return ''
  return trimmed
    .replace(
      /^(?:Đáp án đúng|Correct answer)\s*:\s*[^.\n—–-]+[.\n—–-]?\s*/i,
      '',
    )
    .trim()
}

type TabType = 'mistakes' | 'all_questions' | 'review_srs'
type QuestionFilter = 'ALL' | 'WRONG' | 'CORRECT'

export function GrammarResultModal({
  visible,
  result,
  questions,
  topicTitle,
  topicTitleEn,
  cefrLevel,
  theorySlug,
  onClose,
  onRetry,
  onReviewMistakes,
}: GrammarResultModalProps) {
  const details = result?.details ?? []
  const isPassed = (result?.accuracy_rate || 0) >= 80
  const wrongCount = (result?.incorrect_count || 0) + (result?.skipped_count || 0)
  const defaultTab: TabType = wrongCount > 0 ? 'mistakes' : 'all_questions'
  const { t, i18n } = useTranslation()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab)

  // Filter for all_questions tab
  const [activeFilter, setActiveFilter] = useState<QuestionFilter>('ALL')

  // Expanded questions map for accordion
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {}
    details
      .filter((d) => !d.is_correct)
      .slice(0, 3)
      .forEach((d) => {
        initial[d.question_index] = true
      })
    return initial
  })

  useEffect(() => {
    if (!visible || !result) return
    const nextWrong = (result.incorrect_count || 0) + (result.skipped_count || 0)
    setActiveTab(nextWrong > 0 ? 'mistakes' : 'all_questions')
    setActiveFilter('ALL')
    const initial: Record<number, boolean> = {}
    ;(result.details || [])
      .filter((d) => !d.is_correct)
      .slice(0, 3)
      .forEach((d) => {
        initial[d.question_index] = true
      })
    setExpandedIndices(initial)
  }, [visible, result])

  const mistakesList = useMemo(
    () => details.filter((d) => !d.is_correct),
    [details]
  )

  const filteredQuestions = useMemo(() => {
    if (activeFilter === 'WRONG') return details.filter((d) => !d.is_correct)
    if (activeFilter === 'CORRECT') return details.filter((d) => d.is_correct)
    return details
  }, [details, activeFilter])

  // Phải return sau toàn bộ hooks để không vi phạm Rules of Hooks khi result đổi từ null -> object.
  if (!result) return null

  const toggleExpand = (idx: number) => {
    setExpandedIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const findQuestion = (detail: GrammarSessionResultDetail) =>
    questions?.find(
      (q) =>
        (detail.question_id && q.question_id === detail.question_id) ||
        q.question_index === detail.question_index,
    )

  const allFilteredExpanded =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((d) => Boolean(expandedIndices[d.question_index]))

  const expandAll = () => {
    const all: Record<number, boolean> = {}
    details.forEach((d) => {
      all[d.question_index] = true
    })
    setExpandedIndices(all)
  }

  const collapseAll = () => {
    setExpandedIndices({})
  }

  const formattedTime = (() => {
    const s = Math.round(result.total_time_seconds || 0)
    const m = Math.floor(s / 60)
    const rem = s % 60
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`
  })()

  const handleOpenMistakesVault = () => {
    if (onReviewMistakes) {
      onReviewMistakes()
    } else {
      onClose()
      router.push('/practice/mistakes' as any)
    }
  }

  const resultWithSlug = result as GrammarSessionResult & {
    theory_slug?: string | null
    slug?: string | null
  }
  const resolvedTheorySlug =
    theorySlug || resultWithSlug.theory_slug || resultWithSlug.slug || null

  const handleOpenGrammarTheory = () => {
    onClose()
    if (resolvedTheorySlug) {
      router.push({
        pathname: '/practice/grammar-theory',
        params: { slug: resolvedTheorySlug },
      } as any)
    } else {
      router.push('/practice/grammar' as any)
    }
  }

  const scoreColor = isPassed
    ? {
        badgeBg: 'bg-successSoft',
        badgeBorder: 'border-success/30',
        text: 'text-success',
        tag: t('grammarPractice.statusPass'),
      }
    : result.accuracy_rate >= 60
    ? {
        badgeBg: 'bg-warningSoft',
        badgeBorder: 'border-warning/30',
        text: 'text-warning',
        tag: t('grammarPractice.statusGood'),
      }
    : {
        badgeBg: 'bg-errorSoft',
        badgeBorder: 'border-error/30',
        text: 'text-error',
        tag: t('grammarPractice.statusReview'),
      }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent statusBarTranslucent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        {/* Top Header */}
        <View className="px-4 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-base font-black text-textPrimary">{t('grammarPractice.resultTitle')}</Text>
              {isPassed && (
                <View className="bg-successSoft px-2 py-0.5 rounded-full border border-success/25">
                  <Text className="text-[10px] font-bold text-success">{t('grammarPractice.statusPass')}</Text>
                </View>
              )}
            </View>
            <Text className="text-xs text-textTertiary font-medium" numberOfLines={1}>
              {topicTitle}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={isVi ? 'Đóng' : 'Close'}
            className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
            activeOpacity={0.7}
          >
            <X size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 3 Segmented Tabs */}
        <View className="flex-row px-4 pt-2.5 pb-2 bg-surface border-b border-border/50 gap-2">
          {/* Tab 1: Câu sai */}
          <TouchableOpacity
            onPress={() => setActiveTab('mistakes')}
            className={`flex-1 py-2 px-2 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'mistakes' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <AlertTriangle
              size={13}
              color={activeTab === 'mistakes' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black ${
                activeTab === 'mistakes' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Câu sai' : 'Mistakes'}
            </Text>
            <View
              className={`px-1.5 py-0.5 rounded-full ${
                wrongCount > 0
                  ? activeTab === 'mistakes'
                    ? 'bg-error'
                    : 'bg-errorSoft'
                  : 'bg-border/60'
              }`}
            >
              <Text
                className={`text-[9px] font-bold ${
                  wrongCount > 0
                    ? activeTab === 'mistakes'
                      ? 'text-white'
                      : 'text-error'
                    : 'text-textTertiary'
                }`}
              >
                {wrongCount}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 2: Tất cả */}
          <TouchableOpacity
            onPress={() => setActiveTab('all_questions')}
            className={`flex-1 py-2 px-2 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'all_questions' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <FileText
              size={13}
              color={activeTab === 'all_questions' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black ${
                activeTab === 'all_questions' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Tất cả' : 'All'}
            </Text>
            <View className="bg-surface/80 px-1.5 py-0.5 rounded-full">
              <Text className="text-[9px] font-bold text-textTertiary">
                {result.total_questions}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 3: Lịch ôn */}
          <TouchableOpacity
            onPress={() => setActiveTab('review_srs')}
            className={`flex-1 py-2 px-2 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'review_srs' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <Layers
              size={13}
              color={activeTab === 'review_srs' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black ${
                activeTab === 'review_srs' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Lịch ôn' : 'SRS'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Main Scroll Content */}
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Executive Hero Card */}
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
            <View className="flex-row items-center gap-4">
              {/* Circular SVG Accuracy Gauge */}
              <CircularScoreGauge
                score={`${result.accuracy_rate}%`}
                sublabel={t('grammarPractice.accuracySublabel')}
                percent={result.accuracy_rate}
                size={84}
                strokeWidth={7}
                strokeColor={
                  result.accuracy_rate >= 80
                    ? colors.success
                    : result.accuracy_rate >= 60
                    ? colors.warning
                    : colors.error
                }
              />

              {/* Title & Level info */}
              <View className="flex-1">
                <View className="flex-row flex-wrap items-center gap-1.5 mb-1">
                  <View className="bg-primary/10 px-2 py-0.5 rounded-md">
                    <Text className="text-[10px] font-bold text-primary uppercase">
                      {t('grammarPractice.practiceLabel')}
                    </Text>
                  </View>
                  {(cefrLevel || result.cefr_level) && (
                    <View className="bg-surfaceSubtle border border-border px-1.5 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-textSecondary">
                        CEFR {cefrLevel || result.cefr_level}
                      </Text>
                    </View>
                  )}
                  {result.total_questions ? (
                    <Text className="text-[10px] text-textTertiary font-medium">
                      · {t('grammarPractice.questionsCount', { count: result.total_questions })}
                    </Text>
                  ) : null}
                </View>

                <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
                  {topicTitle || result.topic_name_vi}
                </Text>
                {(topicTitleEn || result.topic_name_en) && (
                  <Text className="text-xs text-textTertiary mt-0.5" numberOfLines={1}>
                    {topicTitleEn || result.topic_name_en}
                  </Text>
                )}
              </View>
            </View>

            {/* 3 Quick Stat Cards: Correct, Wrong, Time */}
            <View className="flex-row gap-2 mt-4 pt-3 border-t border-border/60">
              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{t('grammarPractice.correctCountLabel')}</Text>
                  <CheckCircle2 size={13} color={colors.success} />
                </View>
                <Text className="text-base font-black text-textPrimary mt-0.5">
                  {result.correct_count}/{result.total_questions}
                </Text>
              </View>

              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{t('grammarPractice.wrongCountLabel')}</Text>
                  <AlertTriangle size={13} color={wrongCount > 0 ? colors.error : colors.success} />
                </View>
                <Text className={`text-base font-black mt-0.5 ${wrongCount > 0 ? 'text-error' : 'text-success'}`}>
                  {wrongCount} {t('grammarPractice.questionsUnit')}
                </Text>
              </View>

              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{t('grammarPractice.timeLabel')}</Text>
                  <Clock size={13} color={colors.primary} />
                </View>
                <Text className="text-base font-black text-textPrimary mt-0.5">
                  {formattedTime}
                </Text>
              </View>
            </View>

            {/* Pedagogical Motivational Snippet */}
            <View className="mt-3.5 bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
              <Text className="text-xs text-textSecondary leading-5">
                <Text className="font-bold text-textPrimary">
                  {isPassed ? t('grammarPractice.feedbackPassPrefix') : t('grammarPractice.feedbackTipPrefix')}
                </Text>
                {isPassed
                  ? t('grammarPractice.feedbackPassBody')
                  : result.accuracy_rate >= 60
                  ? t('grammarPractice.feedbackGoodBody')
                  : t('grammarPractice.feedbackReviewBody')}
              </Text>
            </View>
          </View>

          {/* TAB 1: MISTAKES & EXPLANATIONS */}
          {activeTab === 'mistakes' && (
            <View className="gap-3 pb-6">
              {/* SRS Mistake Sync Alert Banner */}
              {wrongCount > 0 ? (
                <View className="bg-warningSoft rounded-2xl p-3.5 border border-warning/30 mb-2">
                  <View className="flex-row items-start gap-2">
                    <AlertCircle size={18} color={colors.warning} style={{ marginTop: 2 }} />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-textPrimary">
                        {t('grammarPractice.autoSavedTitle', { count: wrongCount })}
                      </Text>
                      <Text className="text-[11px] text-textSecondary mt-0.5 font-medium leading-4">
                        {t('grammarPractice.autoSavedDesc')}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="mt-2.5 py-2 px-3 rounded-xl bg-warning/15 border border-warning/30 flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.8}
                  >
                    <BookOpen size={13} color={colors.warning} />
                    <Text className="text-xs font-black text-warning">
                      {t('grammarPractice.openMistakesBtn')}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="bg-successSoft rounded-2xl p-5 border border-success/30 items-center mb-2">
                  <CheckCircle2 size={36} color={colors.success} style={{ marginBottom: 8 }} />
                  <Text className="text-sm font-black text-textPrimary text-center">
                    {t('grammarPractice.perfectTitle')}
                  </Text>
                  <Text className="text-xs text-textSecondary text-center mt-1 font-medium leading-4">
                    {t('grammarPractice.perfectDesc')}
                  </Text>
                </View>
              )}

              {/* Mistakes Accordion List */}
              {mistakesList.length > 0 && (
                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                      {t('grammarPractice.wrongDetailsTitle', { count: mistakesList.length })}
                    </Text>
                  </View>

                  {mistakesList.map((detail) => {
                    const isExpanded = expandedIndices[detail.question_index]
                    const matchedQuestion = findQuestion(detail)
                    const formattedUserAnswer = formatAnswerDisplay(
                      detail.user_answer,
                      matchedQuestion,
                    )
                    const formattedCorrectAnswer = formatAnswerDisplay(
                      detail.correct_answer,
                      matchedQuestion,
                    )
                    const explanationText = cleanExplanation(
                      detail.explanation_vi || detail.explanation,
                    )
                    return (
                      <View
                        key={detail.question_id || detail.question_index}
                        className={`bg-surface rounded-2xl border overflow-hidden ${
                          isExpanded ? 'border-error/40 shadow-sm' : 'border-border/80'
                        }`}
                      >
                        <TouchableOpacity
                          onPress={() => toggleExpand(detail.question_index)}
                          className="flex-row items-start justify-between p-3.5 bg-surface"
                          activeOpacity={0.7}
                        >
                          <View className="flex-1 pr-2">
                            <View className="flex-row items-center gap-1.5 mb-1">
                              <View className="bg-errorSoft px-2 py-0.5 rounded-md border border-error/25">
                                <Text className="text-[10px] font-black text-error">
                                  {isVi ? `Câu ${detail.question_index + 1}` : `Q${detail.question_index + 1}`}
                                </Text>
                              </View>
                              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                                [{detail.exercise_type || detail.question_type || 'GRAMMAR'}]
                              </Text>
                            </View>
                            <Text className="text-xs font-bold text-textPrimary leading-5">
                              {detail.question_text_en ||
                                detail.question_text ||
                                (isVi
                                  ? `Câu hỏi số ${detail.question_index + 1}`
                                  : `Question ${detail.question_index + 1}`)}
                            </Text>
                          </View>
                          <View className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center">
                            {isExpanded ? (
                              <ChevronUp size={14} color={colors.textSecondary} />
                            ) : (
                              <ChevronDown size={14} color={colors.textSecondary} />
                            )}
                          </View>
                        </TouchableOpacity>

                        {isExpanded && (
                          <View className="border-t border-border/60 bg-surfaceSubtle/40 p-3.5 gap-2.5">
                            {/* Answers Comparison - Inline UI matching Web */}
                            <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                              <Text className="text-xs text-textSecondary font-medium">{t('grammarPractice.yourAnswer')}</Text>
                              <View className="bg-errorSoft px-1.5 py-0.5 rounded">
                                <Text className="text-xs text-error font-medium line-through">
                                  {formattedUserAnswer || t('grammarPractice.skipped')}
                                </Text>
                              </View>
                              <Text className="text-xs text-textTertiary">➔</Text>
                              <Text className="text-xs text-textSecondary font-medium">{t('grammarPractice.correctAnswer')}</Text>
                              <View className="bg-successSoft px-1.5 py-0.5 rounded">
                                <Text className="text-xs text-success font-bold">
                                  {formattedCorrectAnswer}
                                </Text>
                              </View>
                            </View>

                            {/* Explanation */}
                            {Boolean(explanationText) ? (
                              <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                                <View className="flex-row items-center gap-1">
                                  <Lightbulb size={13} color={colors.warning} />
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {t('grammarPractice.grammarExplanation')}
                                  </Text>
                                </View>
                                <Text className="text-xs text-textSecondary leading-5">
                                  {explanationText}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                        )}
                      </View>
                    )
                  })}
                </View>
              )}
            </View>
          )}

          {/* TAB 2: ALL QUESTIONS WITH FILTERS */}
          {activeTab === 'all_questions' && (
            <View className="gap-3 pb-6">
              {/* Filter Chips + Expand/Collapse All */}
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row gap-1.5">
                  <TouchableOpacity
                    onPress={() => setActiveFilter('ALL')}
                    className={`px-2.5 py-1 rounded-lg ${
                      activeFilter === 'ALL'
                        ? 'bg-primary'
                        : 'bg-surface border border-border'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        activeFilter === 'ALL' ? 'text-primaryForeground' : 'text-textSecondary'
                      }`}
                    >
                      {t('grammarPractice.filterAll', { count: result.total_questions })}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveFilter('WRONG')}
                    className={`px-2.5 py-1 rounded-lg ${
                      activeFilter === 'WRONG'
                        ? 'bg-error'
                        : 'bg-surface border border-border'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        activeFilter === 'WRONG' ? 'text-white' : 'text-error'
                      }`}
                    >
                      {t('grammarPractice.filterWrong', { count: wrongCount })}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveFilter('CORRECT')}
                    className={`px-2.5 py-1 rounded-lg ${
                      activeFilter === 'CORRECT'
                        ? 'bg-success'
                        : 'bg-surface border border-border'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        activeFilter === 'CORRECT' ? 'text-white' : 'text-success'
                      }`}
                    >
                      {t('grammarPractice.filterCorrect', { count: result.correct_count })}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={allFilteredExpanded ? collapseAll : expandAll}
                  className="px-2 py-1 rounded-lg bg-surfaceSubtle border border-border"
                >
                  <Text className="text-[10px] font-bold text-textSecondary">
                    {allFilteredExpanded
                      ? isVi
                        ? 'Thu gọn tất cả'
                        : 'Collapse all'
                      : t('grammarPractice.expandAll')}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* List of Filtered Questions */}
              <View className="gap-2.5">
                {filteredQuestions.map((detail) => {
                  const isExpanded = expandedIndices[detail.question_index]
                  const matchedQuestion = findQuestion(detail)
                  const formattedUserAnswer = formatAnswerDisplay(
                    detail.user_answer,
                    matchedQuestion,
                  )
                  const formattedCorrectAnswer = formatAnswerDisplay(
                    detail.correct_answer,
                    matchedQuestion,
                  )
                  const explanationText = cleanExplanation(
                    detail.explanation_vi || detail.explanation,
                  )
                  return (
                    <View
                      key={detail.question_id || detail.question_index}
                      className={`bg-surface rounded-2xl border overflow-hidden ${
                        detail.is_correct ? 'border-success/30' : 'border-error/30'
                      }`}
                    >
                      <TouchableOpacity
                        onPress={() => toggleExpand(detail.question_index)}
                        className="flex-row items-start justify-between p-3.5 bg-surface"
                        activeOpacity={0.7}
                      >
                        <View className="flex-1 pr-2">
                          <View className="flex-row items-center gap-1.5 mb-1">
                            <View
                              className={`px-2 py-0.5 rounded-md ${
                                detail.is_correct ? 'bg-successSoft' : 'bg-errorSoft'
                              }`}
                            >
                              <Text
                                className={`text-[10px] font-black ${
                                  detail.is_correct ? 'text-success' : 'text-error'
                                }`}
                              >
                                {isVi
                                  ? `Câu ${detail.question_index + 1}`
                                  : `Q${detail.question_index + 1}`}{' '}
                                ({detail.is_correct ? t('grammarPractice.correctTag') : t('grammarPractice.wrongTag')})
                              </Text>
                            </View>
                            <Text className="text-[10px] font-bold text-textTertiary uppercase">
                              [{detail.exercise_type || detail.question_type || 'GRAMMAR'}]
                            </Text>
                          </View>
                          <Text className="text-xs font-bold text-textPrimary leading-5">
                            {detail.question_text_en ||
                              detail.question_text ||
                              (isVi
                                ? `Câu hỏi số ${detail.question_index + 1}`
                                : `Question ${detail.question_index + 1}`)}
                          </Text>
                        </View>
                        <View className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center">
                          {isExpanded ? (
                            <ChevronUp size={14} color={colors.textSecondary} />
                          ) : (
                            <ChevronDown size={14} color={colors.textSecondary} />
                          )}
                        </View>
                      </TouchableOpacity>

                      {isExpanded && (
                        <View className="border-t border-border/60 bg-surfaceSubtle/40 p-3.5 gap-2.5">
                          {/* Answer summary - Inline UI */}
                          <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                            <Text className="text-xs text-textSecondary font-medium">{t('grammarPractice.yourAnswer')}</Text>
                            <View className={`px-1.5 py-0.5 rounded ${detail.is_correct ? 'bg-successSoft' : 'bg-errorSoft'}`}>
                              <Text
                                className={`text-xs font-medium ${
                                  detail.is_correct ? 'text-success' : 'text-error line-through'
                                }`}
                              >
                                {formattedUserAnswer || t('grammarPractice.skipped')}
                              </Text>
                            </View>
                            {!detail.is_correct && Boolean(formattedCorrectAnswer) ? (
                              <>
                                <Text className="text-xs text-textTertiary">➔</Text>
                                <Text className="text-xs text-textSecondary font-medium">{t('grammarPractice.correctAnswer')}</Text>
                                <View className="bg-successSoft px-1.5 py-0.5 rounded">
                                  <Text className="text-xs font-bold text-success">
                                    {formattedCorrectAnswer}
                                  </Text>
                                </View>
                              </>
                            ) : null}
                          </View>

                          {/* Explanation */}
                          {Boolean(explanationText) ? (
                            <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                              <View className="flex-row items-center gap-1">
                                <Lightbulb size={13} color={colors.warning} />
                                <Text className="text-[11px] font-black text-textPrimary">
                                  {t('grammarPractice.detailedExplanation')}
                                </Text>
                              </View>
                              <Text className="text-xs text-textSecondary leading-5">
                                {explanationText}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      )}
                    </View>
                  )
                })}
              </View>
            </View>
          )}

          {/* TAB 3: REVIEW & SRS ROADMAP */}
          {activeTab === 'review_srs' && (
            <View className="gap-3 pb-6">
              {/* Pedagogical SRS Card */}
              <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm gap-3">
                <View className="flex-row items-center gap-2 pb-2 border-b border-border/50">
                  <Bookmark size={16} color={colors.primary} />
                  <Text className="text-xs font-black text-textPrimary">
                    {t('grammarPractice.srsTitle')}
                  </Text>
                </View>

                <Text className="text-xs text-textSecondary leading-5">
                  {isVi ? (
                    <>
                      Theo đường cong quên lãng Ebbinghaus, việc ôn lại các lỗi sai sau 1 ngày, 3 ngày và 7 ngày giúp tăng khả năng ghi nhớ cấu trúc ngữ pháp lên đến{' '}
                      <Text className="font-bold text-primary">85%</Text>.
                    </>
                  ) : (
                    <>
                      Based on the Ebbinghaus forgetting curve, reviewing mistakes after 1 day, 3 days, and 7 days boosts grammar retention up to{' '}
                      <Text className="font-bold text-primary">85%</Text>.
                    </>
                  )}
                </Text>

                <View className="bg-surfaceSubtle p-3 rounded-xl border border-border/60 gap-2">
                  <View className="flex-row items-center gap-2">
                    <View className="w-2 h-2 rounded-full bg-success" />
                    <Text className="text-xs text-textPrimary font-bold">
                      {t('grammarPractice.activeRecallLabel')}
                    </Text>
                    <Text className="text-xs text-textSecondary flex-1">
                      {t('grammarPractice.activeRecallDesc')}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <View className="w-2 h-2 rounded-full bg-warning" />
                    <Text className="text-xs text-textPrimary font-bold">
                      {t('grammarPractice.mistakeVaultLabel')}
                    </Text>
                    <Text className="text-xs text-textSecondary flex-1">
                      {t('grammarPractice.mistakeVaultDesc')}
                    </Text>
                  </View>
                </View>

                {/* Navigation CTA Buttons */}
                <View className="gap-2 pt-1">
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="p-3 rounded-xl bg-warningSoft border border-warning/30 flex-row items-center justify-between"
                    activeOpacity={0.8}
                  >
                    <View className="flex-row items-center gap-2">
                      <BookOpen size={16} color={colors.warning} />
                      <Text className="text-xs font-black text-warning">
                        {t('grammarPractice.openYourMistakes')}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={colors.warning} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleOpenGrammarTheory}
                    className="p-3 rounded-xl bg-primary/10 border border-primary/20 flex-row items-center justify-between"
                    activeOpacity={0.8}
                  >
                    <View className="flex-row items-center gap-2">
                      <FileText size={16} color={colors.primary} />
                      <Text className="text-xs font-black text-primary">
                        {t('grammarPractice.openGrammarTheory')}
                      </Text>
                    </View>
                    <ExternalLink size={14} color={colors.primary} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom Actions Bar */}
        <View className="p-4 bg-surface border-t border-border/80 flex-row gap-3">
          <TouchableOpacity
            onPress={onRetry}
            className="flex-1 py-3.5 rounded-2xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-2"
            activeOpacity={0.8}
          >
            <RotateCcw size={16} color={colors.textPrimary} />
            <Text className="text-xs font-extrabold text-textPrimary">{t('grammarPractice.retryBtn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            activeOpacity={0.85}
          >
            <Check size={16} color="#ffffff" />
            <Text className="text-xs font-extrabold text-primaryForeground">
              {t('grammarPractice.backToList')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}
