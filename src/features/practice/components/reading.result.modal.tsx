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
import { useTranslation } from 'react-i18next'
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
  BarChart2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  FileText,
  BookText,
  Layers,
  ChevronRight,
  Folder,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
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
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const isPassed = (result?.score_percent || 0) >= 80
  const wrongCount = result?.wrong_count ?? result?.wrong_answers?.length ?? 0
  const defaultTab: TabType = wrongCount > 0 ? 'wrong_answers' : 'passage_review'
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab)

  // Expandable mistakes
  const [expandedWrongIndices, setExpandedWrongIndices] = useState<Record<number, boolean>>({})

  // Passage Review Tab state
  const [selectedReviewQuestionIndex, setSelectedReviewQuestionIndex] = useState(0)

  // AI Explanation Polling
  const [aiStatus, setAiStatus] = useState<
    'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  >(null)
  const [aiExplanation, setAiExplanation] = useState<AIReadingExplanation | null>(null)
  const [isPolling, setIsPolling] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollCountRef = useRef<number>(0)

  const startPolling = useCallback((attemptId: string) => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }

    pollCountRef.current = 0
    setIsPolling(true)

    const executePoll = async () => {
      try {
        pollCountRef.current += 1
        const res = await readingPracticeService.getAIExplanation(attemptId)
        setAiStatus(res.status)

        if (res.status === 'COMPLETED' && res.explanation) {
          setAiExplanation(res.explanation)
          setIsPolling(false)
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
        } else if (res.status === 'FAILED' || pollCountRef.current >= 12) {
          setIsPolling(false)
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
        }
      } catch (err) {
        console.warn('Lỗi khi polling AI Explanation:', err)
        if (pollCountRef.current >= 10) {
          setIsPolling(false)
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
        }
      }
    }

    executePoll()
    pollIntervalRef.current = setInterval(executePoll, 5000)
  }, [])

  useEffect(() => {
    if (visible && result?.attempt_id) {
      setAiStatus(result.ai_explanation_status || 'PENDING')
      setAiExplanation(null)
      setExpandedWrongIndices({ 0: true, 1: true, 2: true })
      setSelectedReviewQuestionIndex(0)
      setActiveTab(result.wrong_count > 0 ? 'wrong_answers' : 'passage_review')

      if (result.wrong_count > 0) {
        startPolling(result.attempt_id)
      } else {
        setAiStatus(null)
      }
    } else {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
      setIsPolling(false)
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
    }
  }, [visible, result?.attempt_id, result?.wrong_count, startPolling])

  if (!result) return null

  const wrongAnswers: WrongAnswerItem[] = result.wrong_answers || []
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
        badgeBg: 'bg-emerald-500/10',
        badgeBorder: 'border-emerald-500/30',
        text: 'text-emerald-700',
        heroTag: isVi ? 'Xuất sắc' : 'Excellent',
      }
    }
    if (result.score_percent >= 60) {
      return {
        badgeBg: 'bg-amber-500/10',
        badgeBorder: 'border-amber-500/30',
        text: 'text-amber-700',
        heroTag: isVi ? 'Khá tốt' : 'Good',
      }
    }
    return {
      badgeBg: 'bg-rose-500/10',
      badgeBorder: 'border-rose-500/30',
      text: 'text-rose-700',
      heroTag: isVi ? 'Cần cải thiện' : 'Needs work',
    }
  }

  const scoreTheme = getScoreColor()
  const contextLabel = isVi
    ? result.context?.name_vi || result.context?.name_en
    : result.context?.name_en || result.context?.name_vi
  const displayPassageTitle = isVi
    ? result.passage_title_vi || result.passage_title
    : result.passage_title || result.passage_title_vi

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        {/* Header Bar */}
        <View className="px-4 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-base font-black text-textPrimary">
                {isVi ? 'Kết Quả Luyện Đọc' : 'Reading Result'}
              </Text>
              {isPassed && (
                <View className="bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  <Text className="text-[10px] font-bold text-emerald-700">
                    {isVi ? 'Đạt chuẩn' : 'Passed'}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-xs text-textTertiary font-medium" numberOfLines={1}>
              {displayPassageTitle || (isVi ? 'Bài tập đọc hiểu' : 'Reading Exercise')}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
            activeOpacity={0.7}
          >
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 3 Segmented Tabs */}
        <View className="flex-row px-4 pt-2.5 pb-2 bg-surface border-b border-border/50 gap-2">
          {/* Tab 1: Câu sai & AI */}
          <TouchableOpacity
            onPress={() => setActiveTab('wrong_answers')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'wrong_answers' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <AlertTriangle
              size={13}
              color={activeTab === 'wrong_answers' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'wrong_answers' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Câu Sai & AI' : 'Mistakes & AI'}
            </Text>
            <View
              className={`px-1.5 py-0.2 rounded-full ${
                wrongCount > 0
                  ? activeTab === 'wrong_answers'
                    ? 'bg-rose-500'
                    : 'bg-rose-500/20'
                  : 'bg-border/60'
              }`}
            >
              <Text
                className={`text-[9px] font-bold ${
                  wrongCount > 0
                    ? activeTab === 'wrong_answers'
                      ? 'text-white'
                      : 'text-rose-700'
                    : 'text-textTertiary'
                }`}
              >
                {wrongCount}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 2: Đoạn văn & Câu hỏi */}
          <TouchableOpacity
            onPress={() => setActiveTab('passage_review')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'passage_review' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <BookOpen
              size={13}
              color={activeTab === 'passage_review' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'passage_review' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Đoạn Văn & Câu' : 'Passage & Qs'}
            </Text>
            <View className="bg-surface/80 px-1.5 py-0.2 rounded-full">
              <Text className="text-[9px] font-bold text-textTertiary">
                {result.total_questions}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 3: Kỹ năng đọc */}
          <TouchableOpacity
            onPress={() => setActiveTab('skill_breakdown')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'skill_breakdown' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <BarChart2
              size={13}
              color={activeTab === 'skill_breakdown' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'skill_breakdown' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Kỹ Năng Đọc' : 'Skills'}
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
                sublabel={isVi ? 'CHÍNH XÁC' : 'ACCURACY'}
                percent={result.score_percent}
                size={84}
                strokeWidth={7}
                strokeColor={
                  result.score_percent >= 80
                    ? theme.colors.success
                    : result.score_percent >= 50
                    ? theme.colors.warning
                    : theme.colors.error
                }
                trackColor="#e2e8f0"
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
                  {contextLabel && (
                    <View className="bg-primary/5 border border-primary/20 px-1.5 py-0.5 rounded-md flex-row items-center gap-1">
                      <Folder size={10} color={theme.colors.primary} />
                      <Text className="text-[10px] font-medium text-primary">
                        {contextLabel}
                      </Text>
                    </View>
                  )}
                  {passage?.word_count ? (
                    <Text className="text-[10px] text-textTertiary font-medium">
                      · {passage.word_count} {isVi ? 'từ' : 'words'}
                    </Text>
                  ) : null}
                </View>

                <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
                  {displayPassageTitle}
                </Text>
                {isVi && result.passage_title_vi && result.passage_title ? (
                  <Text className="text-xs text-textTertiary mt-0.5" numberOfLines={1}>
                    {result.passage_title}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* 4 Quick Stat Cards */}
            <View className="flex-row flex-wrap gap-2 mt-4 pt-3 border-t border-border/60">
              <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">
                    {isVi ? 'Số câu đúng' : 'Correct'}
                  </Text>
                  <CheckCircle2 size={13} color={theme.colors.success} />
                </View>
                <Text className="text-base font-black text-textPrimary mt-0.5">
                  {result.correct_count}/{result.total_questions}
                </Text>
              </View>

              <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">
                    {isVi ? 'Chưa đúng' : 'Incorrect'}
                  </Text>
                  <AlertTriangle size={13} color={wrongCount > 0 ? theme.colors.error : theme.colors.success} />
                </View>
                <Text className={`text-base font-black mt-0.5 ${wrongCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {isVi ? `${wrongCount} câu` : `${wrongCount} Qs`}
                </Text>
              </View>

              <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">
                    {isVi ? 'Thời gian' : 'Time'}
                  </Text>
                  <Clock size={13} color={theme.colors.primary} />
                </View>
                <Text className="text-base font-black text-textPrimary mt-0.5">
                  {formattedTime}
                </Text>
              </View>

              <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                <View className="flex-row items-center justify-between">
                  <Text className="text-[10px] font-bold text-textTertiary uppercase">
                    {isVi ? 'Tỷ lệ đạt' : 'Score'}
                  </Text>
                  <Trophy size={13} color={result.score_percent >= 80 ? theme.colors.success : theme.colors.warning} />
                </View>
                <Text className={`text-base font-black mt-0.5 ${result.score_percent >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {result.score_percent}%
                </Text>
              </View>
            </View>

            {/* Pedagogical Motivational Snippet */}
            <View className="mt-3.5 bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
              <Text className="text-xs text-textSecondary leading-5">
                <Text className="font-bold text-textPrimary">
                  {isPassed
                    ? isVi
                      ? '🎉 Đánh giá: '
                      : '🎉 Assessment: '
                    : isVi
                      ? '💡 Lời khuyên: '
                      : '💡 Tip: '}
                </Text>
                {isPassed
                  ? isVi
                    ? 'Kỹ năng đọc hiểu bài này rất xuất sắc! Tốc độ đọc và khả năng định vị thông tin then chốt rất chính xác.'
                    : 'Excellent reading comprehension! Your pacing and ability to locate key details were spot on.'
                  : result.score_percent >= 60
                    ? isVi
                      ? 'Bạn đã nắm được nội dung chính của bài đọc, chỉ nhầm lẫn ở một số câu bẫy chi tiết hoặc từ vựng ngữ cảnh. Hãy xem phân tích ở tab bên dưới.'
                      : 'You grasped the main ideas well, with a few slips on detail traps or contextual vocabulary. Review the breakdown below.'
                    : isVi
                      ? 'Bài đọc có nhiều cấu trúc và từ vựng mới làm gián đoạn việc suy luận. Hãy mở tab Đoạn văn để đọc kỹ lại ngữ cảnh.'
                      : 'Unfamiliar structures and vocabulary made inference harder. Open the Passage tab to reread the context carefully.'}
              </Text>
            </View>

            {result.submitted_after_deadline && (
              <View className="mt-2.5 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                <Text className="text-[11px] text-amber-800 leading-4">
                  {isVi
                    ? '⚠️ Phiên làm bài đã hết hạn thời gian quy định. Điểm số được tính dựa trên đáp án đã gửi lên máy chủ.'
                    : '⚠️ Time limit expired. Your score is calculated from answers submitted to the server.'}
                </Text>
              </View>
            )}
          </View>

          {/* TAB 1: MISTAKES & AI EXPLANATION */}
          {activeTab === 'wrong_answers' && (
            <View className="space-y-3 pb-6">
              {/* SRS Mistake Sync Alert Banner */}
              {wrongCount > 0 ? (
                <View className="bg-amber-500/10 rounded-2xl p-3.5 border border-amber-500/25 mb-2">
                  <View className="flex-row items-start gap-2">
                    <AlertCircle size={18} color={theme.colors.warning} className="mt-0.5" />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-amber-950">
                        {isVi
                          ? `Đã tự động lưu ${wrongCount} câu sai vào Sổ tay lỗi sai SRS`
                          : `Saved ${wrongCount} mistake(s) to your SRS Mistake Vault`}
                      </Text>
                      <Text className="text-[11px] text-amber-900 mt-0.5 font-medium leading-4">
                        {isVi
                          ? 'Hệ thống sẽ lên lịch ôn ngắt quãng giúp bạn ghi nhớ bẫy ngữ cảnh lâu dài.'
                          : 'Spaced repetition will schedule reviews so you master these traps long-term.'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="mt-2.5 py-2 px-3 rounded-xl bg-amber-500/20 border border-amber-500/30 flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.8}
                  >
                    <BookOpen size={13} color={theme.colors.warning} />
                    <Text className="text-xs font-black text-amber-950">
                      {isVi ? 'Mở Sổ Tay Lỗi Sai Ôn Tập' : 'Open Mistake Vault'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="bg-emerald-500/10 rounded-2xl p-5 border border-emerald-500/25 items-center text-center mb-2">
                  <CheckCircle2 size={36} color={theme.colors.success} className="mb-2" />
                  <Text className="text-sm font-black text-emerald-950 text-center">
                    {isVi
                      ? 'Xuất sắc! Bạn không làm sai câu nào 🎉'
                      : 'Perfect score! Zero mistakes 🎉'}
                  </Text>
                  <Text className="text-xs text-emerald-900 text-center mt-1 font-medium leading-4">
                    {isVi
                      ? 'Tất cả câu trả lời đều chuẩn xác. Hãy mở tab Đoạn văn để xem lại toàn bài hoặc chuyển sang bài tiếp theo.'
                      : 'Every answer is spot on. Open the Passage tab to review or move on to the next passage.'}
                  </Text>
                </View>
              )}

              {/* Wrong Answers List Accordion */}
              {wrongAnswers.length > 0 && (
                <View className="gap-2.5 mb-3">
                  <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                    {isVi
                      ? `Chi Tiết Các Câu Cần Lưu Ý (${wrongAnswers.length} câu)`
                      : `Questions to Review (${wrongAnswers.length})`}
                  </Text>
                  {wrongAnswers.map((wrong, idx) => {
                    const isExpanded = expandedWrongIndices[idx]
                    return (
                      <View
                        key={idx}
                        className={`bg-surface rounded-2xl border transition-all overflow-hidden ${
                          isExpanded ? 'border-rose-500/40 shadow-xs' : 'border-border/80'
                        }`}
                      >
                        <TouchableOpacity
                          onPress={() => toggleExpandWrong(idx)}
                          className="flex-row items-start justify-between p-3.5 bg-surface"
                          activeOpacity={0.7}
                        >
                          <View className="flex-1 pr-2">
                            <View className="flex-row items-center gap-1.5 mb-1">
                              <View className="bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                                <Text className="text-[10px] font-black text-rose-700">
                                  {isVi ? 'Câu' : 'Q'} {wrong.question_number}
                                </Text>
                              </View>
                              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                                [{wrong.exercise_type ? wrong.exercise_type.replace(/_/g, ' ') : 'DETAIL'}]
                              </Text>
                            </View>
                            <Text className="text-xs font-bold text-textPrimary leading-5">
                              {wrong.question_text}
                            </Text>
                          </View>
                          <View className="w-6 h-6 rounded-full bg-surfaceSubtle items-center justify-center">
                            {isExpanded ? (
                              <ChevronUp size={14} color={theme.colors.textSecondary} />
                            ) : (
                              <ChevronDown size={14} color={theme.colors.textSecondary} />
                            )}
                          </View>
                        </TouchableOpacity>

                        {isExpanded && (
                          <View className="border-t border-border/60 bg-surfaceSubtle/40 p-3.5 gap-2.5">
                            {/* Answer Comparison - Inline UI matching Web */}
                            <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                              <Text className="text-xs text-textSecondary font-medium">
                                {isVi ? 'Đáp án của bạn:' : 'Your answer:'}
                              </Text>
                              <View className="bg-rose-50 px-2 py-0.5 rounded">
                                <Text className="text-xs text-rose-600 font-medium line-through">
                                  {wrong.user_answer || (isVi ? '(Chưa chọn)' : '(Unanswered)')}
                                </Text>
                              </View>
                              <Text className="text-xs text-textTertiary">➔</Text>
                              <Text className="text-xs text-textSecondary font-medium">
                                {isVi ? 'Đáp án đúng:' : 'Correct:'}
                              </Text>
                              <View className="bg-emerald-50 px-2 py-0.5 rounded">
                                <Text className="text-xs text-emerald-800 font-bold">
                                  {wrong.correct_answer}
                                </Text>
                              </View>
                            </View>

                            {/* Pedagogical Explanation */}
                            {(wrong.explanation_vi || wrong.explanation) ? (
                              <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                                <View className="flex-row items-center gap-1">
                                  <Lightbulb size={13} color={theme.colors.warning} />
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {isVi ? 'Giải thích vì sao đúng:' : 'Why this is correct:'}
                                  </Text>
                                </View>
                                <Text className="text-xs text-textSecondary leading-5">
                                  {isVi
                                    ? wrong.explanation_vi || wrong.explanation
                                    : wrong.explanation || wrong.explanation_vi}
                                </Text>
                              </View>
                            ) : null}

                            {/* Study focus if provided */}
                            {wrong.study_focus ? (
                              <View className="bg-purple-500/5 p-2.5 rounded-xl border border-purple-500/20">
                                <Text className="text-[11px] text-purple-900 leading-4">
                                  <Text className="font-bold">
                                    {isVi ? 'Trọng tâm ôn luyện: ' : 'Study focus: '}
                                  </Text>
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

              {/* AI Tutor Explanation Diagnostic Card */}
              {wrongCount > 0 && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center justify-between pb-2 border-b border-border/50">
                    <View className="flex-row items-center gap-1.5">
                      <Sparkles size={16} color={theme.colors.primary} />
                      <Text className="text-xs font-black text-textPrimary">
                        {isVi ? 'AI Tutor Phân Tích Chuyên Sâu' : 'AI Tutor Deep Analysis'}
                      </Text>
                    </View>
                    {isPolling ? (
                      <View className="flex-row items-center gap-1 bg-primary/10 px-2 py-0.5 rounded-full">
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                        <Text className="text-[10px] font-bold text-primary">
                          {isVi ? 'Đang tạo...' : 'Generating...'}
                        </Text>
                      </View>
                    ) : aiStatus === 'COMPLETED' ? (
                      <View className="bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        <Text className="text-[10px] font-bold text-emerald-700">
                          {isVi ? 'Hoàn tất' : 'Done'}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {isPolling && (
                    <View className="py-4 items-center justify-center gap-2">
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                      <Text className="text-xs text-textSecondary font-medium">
                        {isVi
                          ? 'AI đang tổng hợp và phân tích các câu sai của bạn...'
                          : 'AI is analyzing your mistakes...'}
                      </Text>
                    </View>
                  )}

                  {aiExplanation?.summary && (
                    <View className="bg-purple-500/5 p-3 rounded-xl border border-purple-500/20">
                      <Text className="text-xs font-bold text-purple-900 mb-1">
                        {isVi ? 'Tổng quan:' : 'Summary:'}
                      </Text>
                      <Text className="text-xs text-purple-800 leading-5">
                        {aiExplanation.summary}
                      </Text>
                    </View>
                  )}

                  {aiExplanation?.overall_advice && (
                    <View className="bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/20">
                      <Text className="text-xs font-bold text-emerald-900 mb-1">
                        {isVi ? 'Lời khuyên khắc phục:' : 'Advice to improve:'}
                      </Text>
                      <Text className="text-xs text-emerald-800 leading-5">
                        {aiExplanation.overall_advice}
                      </Text>
                    </View>
                  )}

                  {aiStatus === 'FAILED' && !isPolling && (
                    <View className="flex-row items-center justify-between bg-rose-500/10 p-3 rounded-xl border border-rose-500/20">
                      <Text className="text-xs text-rose-800 font-medium flex-1">
                        {isVi
                          ? 'Chưa tải được phân tích AI. Bạn có thể thử lại.'
                          : 'Could not load AI analysis. Please try again.'}
                      </Text>
                      <TouchableOpacity
                        onPress={() => result.attempt_id && startPolling(result.attempt_id)}
                        className="bg-rose-500 px-3 py-1.5 rounded-lg"
                      >
                        <Text className="text-xs font-bold text-white">
                          {isVi ? 'Thử lại' : 'Retry'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          {/* TAB 2: PASSAGE & QUESTIONS REVIEW */}
          {activeTab === 'passage_review' && (
            <View className="space-y-4 pb-6">
              {/* Question Navigator Strip */}
              {questions.length > 0 && (
                <View className="bg-surface rounded-2xl p-3 border border-border/80 shadow-xs">
                  <Text className="text-[11px] font-bold text-textTertiary uppercase mb-2">
                    {isVi ? 'Chọn câu hỏi để xem chi tiết:' : 'Select a question to review:'}
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-1.5">
                    {questions.map((q, idx) => {
                      const isWrong = wrongAnswers.some(
                        (w) => w.question_number === (q.question_number || idx + 1)
                      )
                      const isSelected = idx === selectedReviewQuestionIndex
                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => setSelectedReviewQuestionIndex(idx)}
                          className={`w-9 h-9 rounded-xl items-center justify-center mr-1.5 border ${
                            isSelected
                              ? 'border-primary bg-primary'
                              : isWrong
                              ? 'bg-rose-500/10 border-rose-500/30'
                              : 'bg-emerald-500/10 border-emerald-500/30'
                          }`}
                          activeOpacity={0.7}
                        >
                          <Text
                            className={`text-xs font-black ${
                              isSelected
                                ? 'text-primaryForeground'
                                : isWrong
                                ? 'text-rose-700'
                                : 'text-emerald-700'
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
                  <BookText size={16} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-textPrimary">
                    {isVi ? 'Nội Dung Bài Đọc' : 'Passage Content'} ({passage?.title || result.passage_title})
                  </Text>
                </View>
                <Text className="text-xs text-textPrimary leading-6 whitespace-pre-line">
                  {passage?.content ||
                    (isVi
                      ? 'Nội dung bài đọc không khả dụng trong bản tóm tắt này.'
                      : 'Passage content is not available in this summary.')}
                </Text>
              </View>

              {/* Selected Question Detail Box */}
              {currentReviewQuestion && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center justify-between pb-2 border-b border-border/50">
                    <Text className="text-xs font-black text-primary uppercase">
                      {isVi ? 'Câu Hỏi' : 'Question'} {selectedReviewQuestionIndex + 1} / {questions.length}
                    </Text>
                    <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        {currentReviewQuestion.exercise_type ? currentReviewQuestion.exercise_type.replace(/_/g, ' ') : 'MULTIPLE CHOICE'}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-xs font-bold text-textPrimary leading-5">
                    {currentReviewQuestion.question_text_en || currentReviewQuestion.question_text_vi}
                  </Text>

                  {/* Options List */}
                  <View className="gap-1.5">
                    {(currentReviewQuestion.options || currentReviewQuestion.question_data?.options || []).map((opt) => {
                      const isCorrect =
                        opt.key ===
                        (currentReviewQuestion.correct_answer ||
                          currentReviewQuestion.question_data?.correct_answer)
                      return (
                        <View
                          key={opt.key}
                          className={`p-2.5 rounded-xl border flex-row items-center justify-between ${
                            isCorrect
                              ? 'bg-emerald-500/10 border-emerald-500/30'
                              : 'bg-surfaceSubtle/50 border-border/60'
                          }`}
                        >
                          <View className="flex-row items-center gap-2 flex-1 pr-2">
                            <Text
                              className={`text-xs font-black ${
                                isCorrect ? 'text-emerald-800' : 'text-textPrimary'
                              }`}
                            >
                              {opt.key}.
                            </Text>
                            <Text
                              className={`text-xs leading-4 ${
                                isCorrect ? 'text-emerald-900 font-bold' : 'text-textSecondary'
                              }`}
                            >
                              {opt.text}
                            </Text>
                          </View>
                          {isCorrect && (
                            <View className="bg-emerald-500/20 px-2 py-0.5 rounded-md">
                              <Text className="text-[10px] font-extrabold text-emerald-800">
                                {isVi ? '✓ Đáp án đúng' : '✓ Correct'}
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
                    <View className="bg-amber-500/5 p-3 rounded-xl border border-amber-500/15 gap-1">
                      <View className="flex-row items-center gap-1">
                        <Lightbulb size={12} color={theme.colors.warning} />
                        <Text className="text-[11px] font-black text-textPrimary">
                          {isVi ? 'Giải thích đáp án:' : 'Explanation:'}
                        </Text>
                      </View>
                      <Text className="text-xs text-textSecondary leading-5">
                        {isVi
                          ? currentReviewQuestion.explanation_vi ||
                            currentReviewQuestion.explanation ||
                            currentReviewQuestion.question_data?.explanation
                          : currentReviewQuestion.explanation ||
                            currentReviewQuestion.question_data?.explanation ||
                            currentReviewQuestion.explanation_vi}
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
                  {isVi ? 'Đo Lường 8 Vi Kỹ Năng Đọc Hiểu' : '8 Reading Subskills Breakdown'}
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">
                  {isVi
                    ? 'Phân tích độ chính xác theo từng dạng câu hỏi (Ý chính, Chi tiết, Từ vựng, Suy luận)'
                    : 'Accuracy by question type (Main Idea, Detail, Vocabulary, Inference)'}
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
                          {isVi
                            ? skill.label_vi || skill.label_en || skill.exercise_type
                            : skill.label_en || skill.label_vi || skill.exercise_type}
                        </Text>
                        <View className="flex-row items-center gap-2">
                          <Text className="text-xs font-black text-textPrimary">
                            {skill.correct}/{skill.total} ({percent}%)
                          </Text>
                          <View
                            className={`px-1.5 py-0.2 rounded-md ${
                              isHigh
                                ? 'bg-emerald-500/10'
                                : isMed
                                ? 'bg-amber-500/10'
                                : 'bg-rose-500/10'
                            }`}
                          >
                            <Text
                              className={`text-[9px] font-extrabold ${
                                isHigh
                                  ? 'text-emerald-700'
                                  : isMed
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {isHigh
                                ? isVi
                                  ? 'Xuất sắc'
                                  : 'Excellent'
                                : isMed
                                  ? isVi
                                    ? 'Tốt'
                                    : 'Good'
                                  : isVi
                                    ? 'Cần ôn'
                                    : 'Review'}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Progress Track */}
                      <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden">
                        <View
                          className={`h-full rounded-full ${
                            isHigh
                              ? 'bg-emerald-500'
                              : isMed
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </View>
                    </View>
                  )
                })
              ) : (
                <Text className="text-xs text-textTertiary italic py-4 text-center">
                  {isVi
                    ? 'Chưa có dữ liệu phân tích kỹ năng thành phần cho bài đọc này.'
                    : 'No subskill breakdown data available for this passage.'}
                </Text>
              )}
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
            <RotateCcw size={16} color={theme.colors.textPrimary} />
            <Text className="text-xs font-extrabold text-textPrimary">
              {isVi ? 'Luyện Lại' : 'Try Again'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            activeOpacity={0.85}
          >
            <Check size={16} color="#ffffff" />
            <Text className="text-xs font-extrabold text-primaryForeground">
              {isVi ? 'Về Danh Sách' : 'Back to List'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}
