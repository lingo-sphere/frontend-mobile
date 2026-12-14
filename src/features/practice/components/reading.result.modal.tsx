import { useReadingExplanation } from '../hooks/use.reading.explanation'
import { readingText as rt } from '@/features/practice/lib/reading.text'
/**
 * @file reading-result-modal.tsx
 * @description Modal tổng kết kết quả phiên luyện đọc hiểu (Reading Practice) chuẩn UI/UX Promax:
 *              - Executive Hero Card (Điểm phần trăm, CEFR, Dạng bài, Thời gian, Tỷ lệ đúng)
 *              - 3 Segmented Tabs:
 *                1. Câu sai & Phân tích AI (Mistakes & Polling AI Explanation)
 *                2. Đoạn văn & Toàn bộ câu hỏi (Passage & Interactive Question Navigator)
 *                3. Kỹ năng đọc (8 Subskills Breakdown Bars)
 *              - Liên kết Sổ tay lỗi sai (Spaced Repetition System - SRS)
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import * as Speech from 'expo-speech'
import { useTranslation } from 'react-i18next'
import { ReadingRichText } from '@/features/practice/components/reading.rich.text'
import { ReadingWordLookupSheet } from '@/features/practice/components/reading.word.lookup.sheet'
import {
  describeAnswerKey,
  formatReadingSkillLabel,
  parseMultiDocumentSections,
  resolveReviewQuestionResolution,
} from '@/features/practice/lib/reading.display'
import {
  X,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RotateCcw,
  BookOpen,
  Check,
  Lightbulb,
  Sparkles,
  BarChart2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  FileText,
  BookText,
  Layers,
  ChevronRight,
  Folder,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { readingPracticeService } from '@/features/practice/services/reading.practice.service'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import {
  formatReadingTime,
  type ReadingAttemptResultEnhanced,
  type SkillBreakdownItem,
  type WrongAnswerItem,
  type AIReadingExplanation,
  type ReadingPassage,
  type ReadingQuestion,
} from '@/features/practice/types/reading.practice'

interface ReadingResultModalProps {
  visible: boolean
  result: ReadingAttemptResultEnhanced | null
  passage?: ReadingPassage | null
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

type TabType = 'wrong_answers' | 'passage_review' | 'skill_breakdown'

export function ReadingResultModal({
  visible,
  result,
  passage,
  onClose,
  onRetry,
  onReviewMistakes,
}: ReadingResultModalProps) {
  const { status: aiStatus, explanation: aiExplanation, error: aiError, retry: handleRetryAi, canRetry: canRetryAi, polling: isPolling } = useReadingExplanation(result, visible)
  const { colors } = useTheme()
  const isPassed = (result?.score_percent || 0) >= 80
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [lookupWord, setLookupWord] = useState('')
  const [speakingKey, setSpeakingKey] = useState('')
  const speechRequest = useRef(0)

  useEffect(() => {
    if (!visible) {
      speechRequest.current++
      setSpeakingKey('')
      void Speech.stop().catch(() => undefined)
    }
    return () => {
      speechRequest.current++
      void Speech.stop().catch(() => undefined)
    }
  }, [visible])

  const speak = async (key: string, text: string) => {
    const request = ++speechRequest.current
    try {
      await Speech.stop()
      if (speakingKey === key) {
        setSpeakingKey('')
        return
      }
      if (request !== speechRequest.current || !text.trim()) return
      setSpeakingKey(key)
      Speech.speak(text, {
        language: 'en-US',
        onDone: () => {
          if (request === speechRequest.current) setSpeakingKey('')
        },
        onStopped: () => {
          if (request === speechRequest.current) setSpeakingKey('')
        },
        onError: () => {
          if (request === speechRequest.current) setSpeakingKey('')
        },
      })
    } catch {
      setSpeakingKey('')
    }
  }
  const wrongCount = result?.wrong_count ?? result?.wrong_answers?.length ?? 0
  const defaultTab: TabType = wrongCount > 0 ? 'wrong_answers' : 'passage_review'
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab)

  // Expandable mistakes (expand all wrong answers by default matching Web)
  const buildExpandedWrongMap = (items?: WrongAnswerItem[]) => {
    const map: Record<number, boolean> = {}
    ;(items || []).forEach((_, idx) => {
      map[idx] = true
    })
    return map
  }
  const [expandedWrongIndices, setExpandedWrongIndices] = useState<Record<number, boolean>>(() =>
    buildExpandedWrongMap(result?.wrong_answers),
  )

  // Passage Review Tab state
  const [selectedReviewQuestionIndex, setSelectedReviewQuestionIndex] = useState(0)

  useEffect(() => {
    if (!visible || !result) return
    setActiveTab((result.wrong_count ?? result.wrong_answers?.length ?? 0) > 0 ? 'wrong_answers' : 'passage_review')
    setExpandedWrongIndices(buildExpandedWrongMap(result.wrong_answers))
    setSelectedReviewQuestionIndex(0)
  }, [visible, result])

  if (!result) return null

  const wrongAnswers: WrongAnswerItem[] = (result.wrong_answers || []).map(wrong => ({
    ...wrong, ...aiExplanation?.explanations?.find(item => item.question_number === wrong.question_number),
  }))
  const questions: ReadingQuestion[] = passage?.questions || []
  const currentReviewQuestion = questions[selectedReviewQuestionIndex]

  const toggleExpandWrong = (idx: number) => {
    setExpandedWrongIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const handleOpenMistakesVault = () => {
    if (onReviewMistakes) {
      onReviewMistakes()
    } else {
      onClose()
      router.push('/practice/mistakes' as any)
    }
  }

  const formattedTime = formatReadingTime(result.time_spent_seconds || 0)

  const getScoreColor = () => {
    if (result.score_percent >= 80) {
      return {
        badgeBg: 'bg-successSoft',
        badgeBorder: 'border-success/30',
        text: 'text-success',
        heroTag: rt('Xuất sắc'),
      }
    }
    if (result.score_percent >= 60) {
      return {
        badgeBg: 'bg-warningSoft',
        badgeBorder: 'border-warning/30',
        text: 'text-warning',
        heroTag: rt('Khá tốt'),
      }
    }
    return {
      badgeBg: 'bg-errorSoft',
      badgeBorder: 'border-error/30',
      text: 'text-error',
      heroTag: rt('Cần cải thiện'),
    }
  }

  const scoreTheme = getScoreColor()

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent statusBarTranslucent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        <ReadingWordLookupSheet word={lookupWord} onClose={() => setLookupWord('')} />
        {/* Header Bar */}
        <View className="px-4 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-base font-black text-textPrimary">{rt('Kết Quả Luyện Đọc')}</Text>
              {isPassed && (
                <View className="bg-successSoft px-2 py-0.5 rounded-full border border-success/20">
                  <Text className="text-[10px] font-bold text-success">{rt('Đạt chuẩn')}</Text>
                </View>
              )}
            </View>
            <Text className="text-xs text-textTertiary font-medium" numberOfLines={1}>
              {result.passage_title_vi || result.passage_title || rt('Bài tập đọc hiểu')}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
            activeOpacity={0.7}
          >
            <X size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 3 Segmented Tabs */}
        <View className="flex-row px-3 pt-2.5 pb-2 bg-surface border-b border-border/50 gap-1.5">
          {/* Tab 1: Câu sai */}
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'wrong_answers' }}
            onPress={() => setActiveTab('wrong_answers')}
            className={`flex-1 min-h-[36px] py-2 px-1.5 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'wrong_answers' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <AlertTriangle
              size={12}
              color={activeTab === 'wrong_answers' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black shrink ${
                activeTab === 'wrong_answers' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {vi ? 'Câu sai' : 'Mistakes'}
            </Text>
            <View
              className={`px-1.5 py-0.5 rounded-full ${
                wrongCount > 0
                  ? activeTab === 'wrong_answers'
                    ? 'bg-error'
                    : 'bg-errorSoft'
                  : 'bg-border/60'
              }`}
            >
              <Text
                className={`text-[9.5px] font-bold ${
                  wrongCount > 0
                    ? activeTab === 'wrong_answers'
                      ? 'text-white'
                      : 'text-error'
                    : 'text-textTertiary'
                }`}
              >
                {wrongCount}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 2: Đoạn văn */}
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'passage_review' }}
            onPress={() => setActiveTab('passage_review')}
            className={`flex-1 min-h-[36px] py-2 px-1.5 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'passage_review' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <BookOpen
              size={12}
              color={activeTab === 'passage_review' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black shrink ${
                activeTab === 'passage_review' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {vi ? 'Đoạn văn' : 'Passage'}
            </Text>
            <View className="bg-surface/80 px-1.5 py-0.5 rounded-full">
              <Text className="text-[9.5px] font-bold text-textTertiary">
                {result.total_questions}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 3: Kỹ năng */}
          <TouchableOpacity
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'skill_breakdown' }}
            onPress={() => setActiveTab('skill_breakdown')}
            className={`flex-1 min-h-[36px] py-2 px-1.5 rounded-xl items-center flex-row justify-center gap-1 ${
              activeTab === 'skill_breakdown' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <BarChart2
              size={12}
              color={activeTab === 'skill_breakdown' ? '#ffffff' : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-black shrink ${
                activeTab === 'skill_breakdown' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {vi ? 'Kỹ năng' : 'Skills'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Scrollable Content */}
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {/* Executive Hero Card */}
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
            <View className="flex-row items-center gap-4">
              {/* Circular SVG Accuracy Gauge */}
              <CircularScoreGauge
                score={`${result.score_percent}%`}
                sublabel={rt('CHÍNH XÁC')}
                percent={result.score_percent}
                size={84}
                strokeWidth={7}
                strokeColor={
                  result.score_percent >= 80
                    ? colors.success
                    : result.score_percent >= 50
                    ? colors.warning
                    : colors.error
                }
              />

              {/* Title & Pills */}
              <View className="flex-1">
                <View className="flex-row flex-wrap items-center gap-1.5 mb-1">
                  <View className="bg-primary/10 px-2 py-0.5 rounded-md">
                    <Text className="text-[10px] font-bold text-primary uppercase">
                      {result.reading_type ? result.reading_type.replace(/_/g, ' ') : 'READING'}
                    </Text>
                  </View>
                  {result.cefr_level && (
                    <View className="bg-surfaceSubtle border border-border px-1.5 py-0.5 rounded-md">
                      <Text className="text-[10px] font-extrabold text-textSecondary">
                        CEFR {result.cefr_level}
                      </Text>
                    </View>
                  )}
                  {result.context?.name_vi && (
                    <View className="bg-primary/5 border border-primary/20 px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                      <Folder size={10} color={colors.primary} />
                      <Text className="text-[10px] font-medium text-primary">
                        {result.context.name_vi}
                      </Text>
                    </View>
                  )}
                  {passage?.word_count ? (
                    <Text className="text-[10px] text-textTertiary font-medium">
                      · {rt('{{count}} từ', { count: passage.word_count })}
                    </Text>
                  ) : null}
                </View>

                <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
                  {result.passage_title_vi || result.passage_title}
                </Text>
                {result.passage_title_vi && result.passage_title ? (
                  <Text className="text-xs text-textTertiary mt-0.5" numberOfLines={1}>
                    {result.passage_title}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* 3 Quick Stat Cards (Correct, Wrong, Time) */}
            <View className="flex-row gap-2 mt-4 pt-3 border-t border-border/60">
              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{rt('Số câu đúng')}</Text>
                  <CheckCircle2 size={13} color={colors.success} />
                </View>
                <Text className="text-base font-black text-textPrimary mt-0.5">
                  {result.correct_count}/{result.total_questions}
                </Text>
              </View>

              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{rt('Chưa đúng')}</Text>
                  <AlertTriangle size={13} color={wrongCount > 0 ? colors.error : colors.success} />
                </View>
                <Text className={`text-base font-black mt-0.5 ${wrongCount > 0 ? 'text-error' : 'text-success'}`}>
                  {rt('{{count}} câu', { count: wrongCount })}
                </Text>
              </View>

              <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">{rt('Thời gian')}</Text>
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
                  {isPassed ? `🎉 ${rt('Đánh giá')}: ` : `💡 ${rt('Lời khuyên')}: `}
                </Text>
                {isPassed
                  ? rt('Kỹ năng đọc hiểu bài này rất xuất sắc! Tốc độ đọc và khả năng định vị thông tin then chốt rất chính xác.')
                  : result.score_percent >= 60
                  ? rt('Bạn đã nắm được nội dung chính của bài đọc, chỉ nhầm lẫn ở một số câu bẫy chi tiết hoặc từ vựng ngữ cảnh. Hãy xem phân tích ở tab bên dưới.')
                  : rt('Bài đọc có nhiều cấu trúc và từ vựng mới làm gián đoạn việc suy luận. Hãy mở tab Đoạn văn để đọc kỹ lại ngữ cảnh.')}
              </Text>
            </View>

            {result.submitted_after_deadline && (
              <View className="mt-2.5 bg-warningSoft p-2.5 rounded-xl border border-warning/25">
                <Text className="text-[11px] text-warning leading-4">
                  {rt('⚠️ Phiên làm bài đã hết hạn thời gian quy định. Điểm số được tính dựa trên đáp án đã gửi lên máy chủ.')}
                </Text>
              </View>
            )}
          </View>

          {/* TAB 1: MISTAKES & AI EXPLANATION */}
          {activeTab === 'wrong_answers' && (
            <View className="gap-3 pb-6">
              {/* SRS Mistake Sync Alert Banner */}
              {wrongCount > 0 ? (
                <View className="bg-primarySoft rounded-2xl p-3.5 border border-primary/25 mb-2">
                  <View className="flex-row items-start gap-2">
                    <AlertCircle size={18} color={colors.primary} style={{ marginTop: 2 }} />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-textPrimary">
                        {rt('Đã tự động lưu {{count}} câu sai vào Sổ tay lỗi sai SRS', { count: wrongCount })}
                      </Text>
                      <Text className="text-[11px] text-textSecondary mt-0.5 font-medium leading-4">
                        {rt('Hệ thống sẽ lên lịch ôn ngắt quãng giúp bạn ghi nhớ bẫy ngữ cảnh lâu dài.')}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="mt-2.5 py-2.5 px-3 rounded-xl bg-primary flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.85}
                  >
                    <BookOpen size={13} color="#ffffff" />
                    <Text className="text-xs font-black text-primaryForeground">
                      {rt('Mở Sổ Tay Lỗi Sai Ôn Tập')}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="bg-successSoft rounded-2xl p-5 border border-success/25 items-center mb-2">
                  <CheckCircle2 size={36} color={colors.success} style={{ marginBottom: 8 }} />
                  <Text className="text-sm font-black text-textPrimary text-center">
                    {rt('Xuất sắc! Bạn không làm sai câu nào 🎉')}
                  </Text>
                  <Text className="text-xs text-textSecondary text-center mt-1 font-medium leading-4">
                    {rt('Tất cả câu trả lời đều chuẩn xác. Hãy mở tab Đoạn văn để xem lại toàn bài hoặc chuyển sang bài tiếp theo.')}
                  </Text>
                </View>
              )}

              {/* Wrong Answers List Accordion */}
              {wrongAnswers.length > 0 && (
                <View className="gap-2.5 mb-3">
                  <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                    {rt('Chi Tiết Các Câu Cần Lưu Ý ({{count}} câu)', { count: wrongAnswers.length })}
                  </Text>
                  {wrongAnswers.map((wrong, idx) => {
                    const isExpanded = expandedWrongIndices[idx]
                    return (
                      <View
                        key={idx}
                        className={`bg-surface rounded-2xl border overflow-hidden ${
                          isExpanded ? 'border-error/40 shadow-xs' : 'border-border/80'
                        }`}
                      >
                        <TouchableOpacity
                          onPress={() => toggleExpandWrong(idx)}
                          className="flex-row items-start justify-between p-3.5 bg-surface"
                          activeOpacity={0.7}
                        >
                          <View className="flex-1 pr-2">
                            <View className="flex-row items-center gap-1.5 mb-1">
                              <View className="bg-errorSoft px-2 py-0.5 rounded-md border border-error/20">
                                <Text className="text-[10px] font-black text-error">
                                  {rt('Câu')} {wrong.question_number}
                                </Text>
                              </View>
                              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                                [{formatReadingSkillLabel(wrong.exercise_type, vi)}]
                              </Text>
                            </View>
                            <ReadingRichText
                              text={wrong.question_text}
                              style={{ fontSize: 12, lineHeight: 20, fontWeight: '700', color: colors.textPrimary }}
                              onWordPress={setLookupWord}
                            />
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
                            {/* Answer Comparison - Inline UI matching Web */}
                            <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                              <Text className="text-xs text-textSecondary font-medium">{rt('Đáp án của bạn:')}</Text>
                              <View className="bg-errorSoft px-2 py-0.5 rounded">
                                <Text className="text-xs text-error font-medium line-through">
                                  {describeAnswerKey(
                                    questions.find((q, i) => (q.question_number || i + 1) === wrong.question_number),
                                    wrong.user_answer,
                                  ) || (vi ? '(Chưa chọn)' : '(No answer)')}
                                </Text>
                              </View>
                              <Text className="text-xs text-textTertiary">➔</Text>
                              <Text className="text-xs text-textSecondary font-medium">{rt('Đáp án đúng:')}</Text>
                              <View className="bg-successSoft px-2 py-0.5 rounded">
                                <Text className="text-xs text-success font-bold">
                                  {describeAnswerKey(
                                    questions.find((q, i) => (q.question_number || i + 1) === wrong.question_number),
                                    wrong.correct_answer,
                                  )}
                                </Text>
                              </View>
                              <TouchableOpacity
                                accessibilityLabel={vi ? 'Đọc to đáp án' : 'Read answer aloud'}
                                onPress={() =>
                                  void speak(
                                    `wrong-${wrong.question_number}`,
                                    `${wrong.question_text}. ${describeAnswerKey(
                                      questions.find((q, i) => (q.question_number || i + 1) === wrong.question_number),
                                      wrong.correct_answer,
                                    )}`,
                                  )
                                }
                                className="p-1"
                              >
                                <Volume2
                                  size={15}
                                  color={
                                    speakingKey === `wrong-${wrong.question_number}`
                                      ? colors.primary
                                      : colors.textSecondary
                                  }
                                />
                              </TouchableOpacity>
                            </View>

                            {/* Pedagogical Explanation */}
                            {(wrong.explanation_vi || wrong.explanation) ? (
                              <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                                <View className="flex-row items-center gap-1">
                                  <Lightbulb size={13} color={colors.warning} />
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {rt('Giải thích vì sao đúng:')}
                                  </Text>
                                </View>
                                <Text className="text-xs text-textSecondary leading-5">
                                  {wrong.explanation_vi || wrong.explanation}
                                </Text>
                              </View>
                            ) : null}

                            {(['why_wrong', 'why_correct', 'trap_identified', 'recommended_topic'] as const).map(key => wrong[key] ? <View key={key} className="bg-surface p-3 rounded-xl border border-border/60 gap-1"><Text className="font-bold text-textPrimary text-xs">{({ why_wrong: vi ? 'Vì sao sai' : 'Why it was wrong', why_correct: vi ? 'Vì sao đúng' : 'Why it is correct', trap_identified: vi ? 'Bẫy cần tránh' : 'Trap to avoid', recommended_topic: vi ? 'Chủ điểm nên ôn' : 'Recommended topic' })[key]}</Text><Text className="text-textSecondary text-xs">{wrong[key]}</Text></View> : null)}
                            {/* Study focus if provided */}
                            {wrong.study_focus ? (
                              <View className="bg-aiSoft p-2.5 rounded-xl border border-ai/20">
                                <Text className="text-[11px] text-textSecondary leading-4">
                                  <Text className="font-bold text-ai">{rt('Trọng tâm ôn luyện')}: </Text>
                                  {wrong.study_focus}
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

              {aiError ? <View className="gap-2"><Text accessibilityRole="alert" className="text-error">{aiError}</Text><TouchableOpacity onPress={() => void handleRetryAi()}><Text className="text-primary">{vi ? 'Thử lại' : 'Retry'}</Text></TouchableOpacity></View> : null}
              {/* AI Tutor Explanation Diagnostic Card */}
              {wrongCount > 0 && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center justify-between pb-2 border-b border-border/50">
                    <View className="flex-row items-center gap-1.5">
                      <Sparkles size={16} color={colors.primary} />
                      <Text className="text-xs font-black text-textPrimary">
                        {rt('AI Tutor Phân Tích Chuyên Sâu')}
                      </Text>
                    </View>
                    {isPolling ? (
                      <View className="flex-row items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-full">
                        <ActivityIndicator size="small" color={colors.primary} />
                        <Text className="text-[10px] font-bold text-primary">{rt('Đang tạo...')}</Text>
                      </View>
                    ) : aiStatus === 'COMPLETED' ? (
                      <View className="bg-successSoft px-2 py-0.5 rounded-full">
                        <Text className="text-[10px] font-bold text-success">{rt('Hoàn tất')}</Text>
                      </View>
                    ) : null}
                  </View>

                  {isPolling && (
                    <View className="py-4 items-center justify-center gap-2">
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text className="text-xs text-textSecondary font-medium">
                        {rt('AI đang tổng hợp và phân tích các câu sai của bạn...')}
                      </Text>
                    </View>
                  )}

                  {aiExplanation?.summary && (
                    <View className="bg-aiSoft p-3 rounded-xl border border-ai/20">
                      <Text className="text-xs font-bold text-ai mb-1">{rt('Tổng quan:')}</Text>
                      <Text className="text-xs text-textSecondary leading-5">
                        {aiExplanation.summary}
                      </Text>
                    </View>
                  )}

                  {aiExplanation?.overall_advice && (
                    <View className="bg-successSoft p-3 rounded-xl border border-success/20">
                      <Text className="text-xs font-bold text-success mb-1">
                        {rt('Lời khuyên khắc phục:')}
                      </Text>
                      <Text className="text-xs text-textSecondary leading-5">
                        {aiExplanation.overall_advice}
                      </Text>
                    </View>
                  )}

                  {aiStatus === 'FAILED' && !isPolling && canRetryAi && (
                    <View className="flex-row items-center justify-between bg-errorSoft p-3 rounded-xl border border-error/20 gap-2">
                      <Text className="text-xs text-error font-medium flex-1">
                        {rt('Chưa tải được phân tích AI. Bạn có thể thử lại.')}
                      </Text>
                      <TouchableOpacity
                        onPress={() => void handleRetryAi()}
                        className="bg-error px-3 py-1.5 rounded-lg"
                      >
                        <Text className="text-xs font-bold text-white">{rt('Thử lại')}</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {/* TAB 2: PASSAGE & QUESTIONS REVIEW */}
          {activeTab === 'passage_review' && (
            <View className="gap-4 pb-6">
              {/* Question Navigator Strip */}
              {questions.length > 0 && (
                <View className="bg-surface rounded-2xl p-3 border border-border/80 shadow-xs">
                  <Text className="text-[11px] font-bold text-textTertiary uppercase mb-2">
                    {rt('Chọn câu hỏi để xem chi tiết:')}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6 }}
                  >
                    {questions.map((q, idx) => {
                      const isWrong = !resolveReviewQuestionResolution(q, idx, result).isCorrect
                      const isSelected = idx === selectedReviewQuestionIndex
                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => setSelectedReviewQuestionIndex(idx)}
                          className={`w-9 h-9 rounded-xl items-center justify-center border ${
                            isSelected
                              ? 'border-primary bg-primary'
                              : isWrong
                              ? 'bg-errorSoft border-error/30'
                              : 'bg-successSoft border-success/30'
                          }`}
                          activeOpacity={0.7}
                        >
                          <Text
                            className={`text-xs font-black ${
                              isSelected
                                ? 'text-primaryForeground'
                                : isWrong
                                ? 'text-error'
                                : 'text-success'
                            }`}
                          >
                            {idx + 1}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Passage Content Box */}
              <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs">
                <View className="flex-row items-center gap-1.5 pb-2.5 mb-3 border-b border-border/50">
                  <BookText size={16} color={colors.primary} />
                  <Text className="text-xs font-black text-textPrimary flex-1">
                    {rt('Nội Dung Bài Đọc')} ({passage?.title || result.passage_title})
                  </Text>
                  <TouchableOpacity
                    accessibilityLabel={vi ? 'Đọc to bài đọc' : 'Read passage aloud'}
                    onPress={() => void speak('passage', passage?.content || '')}
                    className="p-1"
                  >
                    <Volume2
                      size={16}
                      color={speakingKey === 'passage' ? colors.primary : colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>
                {(() => {
                  const content = passage?.content || ''
                  const multi =
                    (passage?.reading_type || result.reading_type) === 'PART_7'
                      ? parseMultiDocumentSections(content)
                      : null
                  if (!content) {
                    return (
                      <Text className="text-xs text-textTertiary">
                        {rt('Nội dung bài đọc không khả dụng trong bản tóm tắt này.')}
                      </Text>
                    )
                  }
                  if (!multi) {
                    return (
                      <ReadingRichText
                        text={content}
                        style={{ fontSize: 12, lineHeight: 24, color: colors.textPrimary }}
                        onWordPress={setLookupWord}
                      />
                    )
                  }
                  return (
                    <View className="gap-3">
                      {multi.intro ? (
                        <ReadingRichText
                          text={multi.intro}
                          style={{ fontSize: 12, lineHeight: 22, color: colors.textSecondary }}
                          onWordPress={setLookupWord}
                        />
                      ) : null}
                      {multi.sections.map((section) => (
                        <View
                          key={section.label}
                          className="bg-surfaceSubtle rounded-2xl p-3.5 border border-border/70"
                        >
                          <View className="bg-primary px-2.5 py-0.5 rounded-lg self-start mb-2">
                            <Text className="text-[10px] font-black text-white">
                              {section.label}
                              {section.title ? ` — ${section.title}` : ''}
                            </Text>
                          </View>
                          <ReadingRichText
                            text={section.body}
                            style={{ fontSize: 12, lineHeight: 24, color: colors.textPrimary }}
                            onWordPress={setLookupWord}
                          />
                        </View>
                      ))}
                    </View>
                  )
                })()}
              </View>

              {/* Selected Question Detail Box */}
              {currentReviewQuestion && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center justify-between pb-2 border-b border-border/50">
                    <Text className="text-xs font-black text-primary uppercase">
                      {rt('Câu Hỏi {{current}} / {{total}}', { current: selectedReviewQuestionIndex + 1, total: questions.length })}
                    </Text>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {formatReadingSkillLabel(currentReviewQuestion.exercise_type, vi)}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-start gap-2">
                    <View className="flex-1">
                      <ReadingRichText
                        text={
                          (vi
                            ? currentReviewQuestion.question_text_vi || currentReviewQuestion.question_text_en
                            : currentReviewQuestion.question_text_en || currentReviewQuestion.question_text_vi) || ''
                        }
                        style={{ fontSize: 12, lineHeight: 20, fontWeight: '700', color: colors.textPrimary }}
                        onWordPress={setLookupWord}
                      />
                    </View>
                    <TouchableOpacity
                      accessibilityLabel={vi ? 'Đọc to câu hỏi' : 'Read question aloud'}
                      onPress={() =>
                        void speak(
                          `question-${selectedReviewQuestionIndex}`,
                          [
                            currentReviewQuestion.question_text_en || currentReviewQuestion.question_text_vi || '',
                            ...(currentReviewQuestion.options || currentReviewQuestion.question_data?.options || []).map(
                              (opt) => `${opt.key}. ${opt.text}`,
                            ),
                          ].join('. '),
                        )
                      }
                      className="p-1"
                    >
                      <Volume2
                        size={16}
                        color={
                          speakingKey === `question-${selectedReviewQuestionIndex}`
                            ? colors.primary
                            : colors.textSecondary
                        }
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Options List */}
                  <View className="gap-1.5">
                    {(currentReviewQuestion.options || currentReviewQuestion.question_data?.options || []).map((opt) => {
                      const resolution = resolveReviewQuestionResolution(
                        currentReviewQuestion,
                        selectedReviewQuestionIndex,
                        result,
                      )
                      const isCorrect = opt.key === resolution.correctAnswer
                      const isUserChoice = opt.key === resolution.userAnswer
                      return (
                        <View
                          key={opt.key}
                          className={`p-2.5 rounded-xl border flex-row items-center justify-between ${
                            isCorrect
                              ? 'bg-successSoft border-success/30'
                              : isUserChoice
                              ? 'bg-errorSoft border-error/30'
                              : 'bg-surfaceSubtle/50 border-border/60'
                          }`}
                        >
                          <View className="flex-row items-center gap-2 flex-1 pr-2">
                            <Text
                              className={`text-xs font-black ${
                                isCorrect ? 'text-success' : 'text-textPrimary'
                              }`}
                            >
                              {opt.key}.
                            </Text>
                            <Text
                              className={`text-xs leading-4 ${
                                isCorrect ? 'text-textPrimary font-bold' : 'text-textSecondary'
                              }`}
                            >
                              {opt.text}
                            </Text>
                          </View>
                          {isCorrect && (
                            <View className="bg-success/15 px-2 py-0.5 rounded-md">
                              <Text className="text-[10px] font-extrabold text-success">
                                ✓ {vi ? 'Đáp án đúng' : 'Correct answer'}
                              </Text>
                            </View>
                          )}
                          {!isCorrect && isUserChoice && (
                            <View className="bg-error/15 px-2 py-0.5 rounded-md">
                              <Text className="text-[10px] font-extrabold text-error">
                                ✗ {vi ? 'Bạn đã chọn' : 'Your answer'}
                              </Text>
                            </View>
                          )}
                        </View>
                      )
                    })}
                  </View>

                  {/* Explanation if present */}
                  {(currentReviewQuestion.explanation_vi ||
                    currentReviewQuestion.explanation ||
                    currentReviewQuestion.question_data?.explanation) && (
                    <View className="bg-warningSoft p-3 rounded-xl border border-warning/20 gap-1">
                      <View className="flex-row items-center gap-1">
                        <Lightbulb size={12} color={colors.warning} />
                        <Text className="text-[11px] font-black text-textPrimary">
                          {rt('Giải thích đáp án:')}
                        </Text>
                      </View>
                      <Text className="text-xs text-textSecondary leading-5">
                        {currentReviewQuestion.explanation_vi ||
                          currentReviewQuestion.explanation ||
                          currentReviewQuestion.question_data?.explanation}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {/* TAB 3: SKILL BREAKDOWN */}
          {activeTab === 'skill_breakdown' && (
            <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3.5 pb-6">
              <View className="pb-2 border-b border-border/50">
                <Text className="text-xs font-black text-textPrimary">
                  {rt('Đo Lường 8 Vi Kỹ Năng Đọc Hiểu')}
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">
                  {rt('Phân tích độ chính xác theo từng dạng câu hỏi (Ý chính, Chi tiết, Từ vựng, Suy luận)')}
                </Text>
              </View>

              {result.skill_breakdown && result.skill_breakdown.length > 0 ? (
                result.skill_breakdown.map((skill, idx) => {
                  const percent = Math.round(skill.percent || 0)
                  const isHigh = percent >= 80
                  const isMed = percent >= 60
                  return (
                    <View key={skill.exercise_type || idx} className="gap-1.5">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-bold text-textPrimary">
                          {formatReadingSkillLabel(skill.exercise_type, vi) ||
                            skill.label_vi ||
                            skill.label_en}
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xs font-black text-textPrimary">
                            {skill.correct}/{skill.total} ({percent}%)
                          </Text>
                          <View
                            className={`px-1.5 py-0.5 rounded-md ${
                              isHigh
                                ? 'bg-successSoft'
                                : isMed
                                ? 'bg-warningSoft'
                                : 'bg-errorSoft'
                            }`}
                          >
                            <Text
                              className={`text-[9px] font-extrabold ${
                                isHigh
                                  ? 'text-success'
                                  : isMed
                                  ? 'text-warning'
                                  : 'text-error'
                              }`}
                            >
                              {isHigh ? rt('Xuất sắc') : isMed ? rt('Tốt') : rt('Cần ôn')}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Progress Track */}
                      <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden">
                        <View
                          className={`h-full rounded-full ${
                            isHigh
                              ? 'bg-success'
                              : isMed
                              ? 'bg-warning'
                              : 'bg-error'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </View>
                    </View>
                  )
                })
              ) : (
                <Text className="text-xs text-textTertiary italic py-4 text-center">
                  {rt('Chưa có dữ liệu phân tích kỹ năng thành phần cho bài đọc này.')}
                </Text>
              )}

              {result.weakest_skill ? (
                <View className="flex-row items-center gap-2.5 rounded-2xl border border-warning/30 bg-warningSoft p-3.5 mt-1">
                  <AlertTriangle size={16} color={colors.warning} />
                  <Text className="flex-1 text-xs text-textPrimary leading-5">
                    {vi ? 'Kỹ năng cần cải thiện thêm: ' : 'Skill to focus on next: '}
                    <Text className="font-black text-warning">
                      {vi
                        ? result.weakest_skill_vi || formatReadingSkillLabel(result.weakest_skill, true)
                        : formatReadingSkillLabel(result.weakest_skill, false)}
                    </Text>
                  </Text>
                </View>
              ) : null}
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
            <Text className="text-xs font-extrabold text-textPrimary">{rt('Luyện Lại')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            activeOpacity={0.85}
          >
            <Check size={16} color="#ffffff" />
            <Text className="text-xs font-extrabold text-primaryForeground">
              {rt('Về Danh Sách')}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}
