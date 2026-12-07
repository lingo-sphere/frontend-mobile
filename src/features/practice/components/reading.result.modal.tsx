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

import React, { useState, useEffect, useRef, useCallback } from 'react'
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
  AlertCircle,
  RotateCcw,
  BookOpen,
  Check,
  Sparkles,
  BarChart2,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  BookText,
  Folder,
  Crown,
  CalendarClock,
  Target,
  FileText,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { readingPracticeService } from '@/features/practice/services/reading.practice.service'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import {
  formatReadingSkillLabel,
  formatReadingTypeLabel,
  getQuestionOptions,
  parseMultiDocumentSections,
  resolveReviewQuestionResolution,
} from '@/features/practice/lib/reading.display'
import {
  formatReadingTime,
  type ReadingAttemptResultEnhanced,
  type WrongAnswerItem,
  type AIReadingExplanation,
  type ReadingPassage,
  type ReadingQuestion,
} from '@/features/practice/types/reading.practice'

function formatMonthlyResetLabel(iso?: string | null, isVi = true): string {
  if (iso) {
    const dt = new Date(iso)
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    }
  }
  const now = new Date()
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return nextMonth.toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

interface ReadingResultModalProps {
  visible: boolean
  result: ReadingAttemptResultEnhanced | null
  passage?: ReadingPassage | null
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

type TabType = 'review' | 'skill_breakdown'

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
  const [activeTab, setActiveTab] = useState<TabType>('review')
  const [questionFilter, setQuestionFilter] = useState<'all' | 'wrong'>('all')
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({})
  const [selectedReviewQuestionIndex, setSelectedReviewQuestionIndex] = useState(0)
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null)
  const questionOffsetsRef = useRef<Record<number, number>>({})
  const questionsContainerYRef = useRef<number>(0)

  const [aiStatus, setAiStatus] = useState<
    'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  >(null)
  const [aiExplanation, setAiExplanation] = useState<AIReadingExplanation | null>(null)
  const [aiErrorMessage, setAiErrorMessage] = useState<string | null>(null)
  const [aiErrorCode, setAiErrorCode] = useState<string | null>(null)
  const [aiQuotaResetsAt, setAiQuotaResetsAt] = useState<string | null>(null)
  const [canRetryAi, setCanRetryAi] = useState(false)
  const [isRetryingAi, setIsRetryingAi] = useState(false)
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
        setAiErrorMessage(res.error_message || null)
        setAiErrorCode(res.error_code || null)
        setAiQuotaResetsAt(res.quota_resets_at || null)
        setCanRetryAi(res.can_retry === true)

        if (res.status === 'COMPLETED' && res.explanation) {
          setAiExplanation(res.explanation)
          setIsPolling(false)
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
        } else if (res.status === 'FAILED' || pollCountRef.current >= 15) {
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
    pollIntervalRef.current = setInterval(executePoll, 4500)
  }, [])

  const handleRetryAi = useCallback(async () => {
    if (!result?.attempt_id || isRetryingAi) return
    setIsRetryingAi(true)
    try {
      await readingPracticeService.retryAIExplanation(result.attempt_id)
      setAiErrorMessage(null)
      setAiErrorCode(null)
      setAiStatus('PENDING')
      startPolling(result.attempt_id)
    } catch {
      startPolling(result.attempt_id)
    } finally {
      setIsRetryingAi(false)
    }
  }, [result?.attempt_id, isRetryingAi, startPolling])

  useEffect(() => {
    if (visible && result?.attempt_id) {
      setAiStatus(result.ai_explanation_status || 'PENDING')
      setAiExplanation(null)
      setAiErrorMessage(null)
      setAiErrorCode(null)
      setAiQuotaResetsAt(null)
      setCanRetryAi(false)
      setQuestionFilter('all')

      const qs = passage?.questions || []
      const initialExpanded: Record<number, boolean> = {}
      if (qs.length > 0) {
        qs.forEach((q, idx) => {
          const res = resolveReviewQuestionResolution(q, idx, result)
          if (!res.isCorrect) initialExpanded[idx] = true
        })
      } else {
        ;(result.wrong_answers || []).forEach((_, idx) => {
          initialExpanded[idx] = true
        })
      }
      setExpandedQuestions(initialExpanded)
      setSelectedReviewQuestionIndex(0)
      setActiveTab('review')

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
  }, [visible, result, passage, startPolling])

  if (!result) return null

  const wrongAnswers: WrongAnswerItem[] = result.wrong_answers || []
  const questions: ReadingQuestion[] = passage?.questions || []
  const hasSkillBreakdown = Boolean(result.skill_breakdown && result.skill_breakdown.length > 0)
  const readingType = passage?.reading_type || result.reading_type || 'PART_7'
  const multiDocs = readingType === 'PART_7' && passage?.content ? parseMultiDocumentSections(passage.content) : null

  const toggleExpandQuestion = (idx: number) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const isQuotaExceeded =
    aiErrorCode === 'QUOTA_EXCEEDED' ||
    Boolean(
      aiErrorMessage &&
        /hết.*lượt|quota|nâng cấp vip|status code 403|\b403\b/i.test(aiErrorMessage),
    )

  const handleOpenUpgrade = () => {
    onClose()
    router.push('/upgrade' as any)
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

        {/* 2 Segmented Tabs */}
        {hasSkillBreakdown && (
          <View className="flex-row px-4 pt-2.5 pb-2 bg-surface border-b border-border/50 gap-2">
            <TouchableOpacity
              onPress={() => setActiveTab('review')}
              className={`flex-1 py-2 px-2 rounded-xl items-center flex-row justify-center gap-1.5 ${
                activeTab === 'review' ? 'bg-primary' : 'bg-surfaceSubtle'
              }`}
              activeOpacity={0.8}
            >
              <BookOpen
                size={13}
                color={activeTab === 'review' ? '#ffffff' : theme.colors.textSecondary}
              />
              <Text
                className={`text-[11px] font-black ${
                  activeTab === 'review' ? 'text-primaryForeground' : 'text-textSecondary'
                }`}
              >
                {isVi ? 'Đề Bài & Phân Tích' : 'Passage & Analysis'}
              </Text>
              <View className="bg-surface/85 px-1.5 py-0.2 rounded-full">
                <Text className="text-[9px] font-bold text-textTertiary">
                  {questions.length || result.total_questions}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('skill_breakdown')}
              className={`flex-1 py-2 px-2 rounded-xl items-center flex-row justify-center gap-1.5 ${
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
                {isVi ? 'Kỹ Năng Đọc' : 'Reading Skills'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Scrollable Content */}
        <ScrollView ref={scrollViewRef} className="flex-1 p-4" showsVerticalScrollIndicator={false}>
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
                      {formatReadingTypeLabel(readingType, isVi)}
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
                      ? 'Đánh giá: '
                      : 'Assessment: '
                    : isVi
                      ? 'Nhận xét: '
                      : 'Feedback: '}
                </Text>
                {isPassed
                  ? isVi
                    ? 'Kỹ năng đọc hiểu bài này rất xuất sắc! Tốc độ đọc và khả năng định vị thông tin then chốt rất chính xác.'
                    : 'Excellent reading comprehension! Your pacing and ability to locate key details were spot on.'
                  : result.score_percent >= 60
                    ? isVi
                      ? 'Bạn đã nắm được nội dung chính của bài đọc, chỉ nhầm lẫn ở một số câu bẫy chi tiết hoặc từ vựng ngữ cảnh. Hãy xem phân tích bên dưới.'
                      : 'You grasped the main ideas well, with a few slips on detail traps or contextual vocabulary. Review the breakdown below.'
                    : isVi
                      ? 'Bài đọc có nhiều cấu trúc và từ vựng mới làm gián đoạn việc suy luận. Hãy đối chiếu đoạn văn và phân tích chi tiết ngay bên dưới.'
                      : 'Unfamiliar structures and vocabulary made inference harder. Inspect the passage alongside the breakdown below.'}
              </Text>
            </View>

            {result.submitted_after_deadline && (
              <View className="mt-2.5 bg-surfaceSubtle p-2.5 rounded-xl border border-amber-500/30">
                <Text className="text-[11px] text-textSecondary leading-4">
                  {isVi
                    ? 'Phiên làm bài đã hết hạn thời gian quy định. Điểm số được tính dựa trên đáp án đã gửi lên máy chủ.'
                    : 'Time limit expired. Your score is calculated from answers submitted to the server.'}
                </Text>
              </View>
            )}
          </View>

          {/* UNIFIED TAB: PASSAGE, ALL QUESTIONS & AI ANALYSIS */}
          {activeTab === 'review' && (
            <View className="space-y-4 pb-6">
              {wrongCount > 0 && (
                <View className="bg-surface rounded-2xl p-3.5 border border-border/80">
                  <View className="flex-row items-start gap-2.5">
                    <AlertCircle size={17} color={theme.colors.warning} className="mt-0.5" />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-textPrimary">
                        {isVi
                          ? `Đã tự động lưu ${wrongCount} câu chưa đúng vào Sổ tay lỗi sai SRS`
                          : `Saved ${wrongCount} mistake(s) to your SRS Mistake Vault`}
                      </Text>
                      <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
                        {isVi
                          ? 'Hệ thống sẽ lên lịch ôn ngắt quãng giúp bạn ghi nhớ bẫy ngữ cảnh lâu dài.'
                          : 'Spaced repetition schedules reviews so you master these traps long-term.'}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="mt-2.5 py-2 px-3 rounded-xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-1.5"
                    activeOpacity={0.8}
                  >
                    <BookOpen size={13} color={theme.colors.primary} />
                    <Text className="text-xs font-black text-primary">
                      {isVi ? 'Mở Sổ Tay Lỗi Sai Ôn Tập' : 'Open Mistake Vault'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* AI Tutor Explanation Card */}
              {wrongCount > 0 && (aiStatus || isPolling || aiExplanation) && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center justify-between pb-2 border-b border-border/60">
                    <View className="flex-row items-center gap-1.5">
                      <Sparkles size={15} color={theme.colors.primary} />
                      <Text className="text-xs font-black text-textPrimary">
                        {isVi ? 'Phân Tích & Tổng Kết Bài Làm' : 'Performance & AI Analysis'}
                      </Text>
                    </View>
                    {isPolling ? (
                      <View className="flex-row items-center gap-1.5">
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                        <Text className="text-[10px] font-bold text-primary">
                          {isVi ? 'Đang phân tích...' : 'Analyzing...'}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {isPolling && !aiExplanation && (
                    <Text className="text-xs text-textSecondary leading-5">
                      {isVi
                        ? 'AI đang phân tích chi tiết từng câu sai và gợi ý khắc phục bẫy đề thi...'
                        : 'AI is generating detailed mistake explanations and trap insights...'}
                    </Text>
                  )}

                  {aiStatus === 'FAILED' && !isPolling && isQuotaExceeded && (
                    <View className="gap-2.5 rounded-xl border border-border bg-surfaceSubtle/70 p-3.5">
                      <View className="flex-row items-start gap-2.5">
                        <Crown size={16} color={theme.colors.warning} className="mt-0.5" />
                        <View className="flex-1 gap-1">
                          <Text className="text-xs font-black text-textPrimary">
                            {isVi ? 'Đã hết lượt AI gói Miễn phí' : 'Free AI Quota Reached'}
                          </Text>
                          <Text className="text-xs text-textSecondary leading-4">
                            {aiErrorMessage && !/status code 403/i.test(aiErrorMessage)
                              ? aiErrorMessage
                              : isVi
                                ? 'Bạn đã sử dụng hết lượt phân tích AI miễn phí trong tháng.'
                                : 'You have used your free AI analysis quota for this month.'}
                          </Text>
                        </View>
                      </View>

                      <View className="gap-1.5 rounded-lg border border-border/70 bg-surface p-2.5">
                        <View className="flex-row items-start gap-2">
                          <CalendarClock size={13} color={theme.colors.primary} className="mt-0.5" />
                          <Text className="flex-1 text-[11px] text-textSecondary leading-4">
                            {isVi
                              ? `1. Chờ đợt reset tiếp theo: làm mới vào ${formatMonthlyResetLabel(aiQuotaResetsAt, true)}.`
                              : `1. Wait for next reset: refreshes on ${formatMonthlyResetLabel(aiQuotaResetsAt, false)}.`}
                          </Text>
                        </View>
                        <View className="flex-row items-start gap-2">
                          <Sparkles size={13} color={theme.colors.warning} className="mt-0.5" />
                          <Text className="flex-1 text-[11px] text-textSecondary leading-4">
                            {isVi
                              ? '2. Đăng ký gói VIP: mở khóa phân tích AI không giới hạn.'
                              : '2. Upgrade to VIP: unlock unlimited AI explanations.'}
                          </Text>
                        </View>
                      </View>

                      <View className="flex-row gap-2">
                        <TouchableOpacity
                          onPress={handleOpenUpgrade}
                          className="flex-1 py-2 px-3 rounded-xl bg-primary flex-row items-center justify-center gap-1.5"
                          activeOpacity={0.85}
                        >
                          <Crown size={13} color="#ffffff" />
                          <Text className="text-xs font-extrabold text-primaryForeground">
                            {isVi ? 'Đăng ký gói VIP' : 'Upgrade to VIP'}
                          </Text>
                        </TouchableOpacity>
                        {canRetryAi && (
                          <TouchableOpacity
                            onPress={() => void handleRetryAi()}
                            disabled={isRetryingAi}
                            className="py-2 px-3 rounded-xl bg-surface border border-border items-center justify-center"
                            activeOpacity={0.8}
                          >
                            <Text className="text-xs font-bold text-textPrimary">
                              {isVi ? 'Thử lại' : 'Retry'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )}

                  {aiStatus === 'FAILED' && !isPolling && !isQuotaExceeded && (
                    <View className="flex-row items-center justify-between bg-surfaceSubtle p-3 rounded-xl border border-border">
                      <Text className="text-xs text-textSecondary font-medium flex-1 pr-2">
                        {aiErrorMessage ||
                          (isVi
                            ? 'AI chưa trả về giải thích đầy đủ. Bạn có thể thử lại.'
                            : 'AI did not return complete explanations. Please retry.')}
                      </Text>
                      <TouchableOpacity
                        onPress={() => void handleRetryAi()}
                        disabled={isRetryingAi}
                        className="bg-primary px-3 py-1.5 rounded-lg"
                      >
                        <Text className="text-xs font-bold text-primaryForeground">
                          {isRetryingAi ? (isVi ? 'Đang thử...' : 'Retrying...') : (isVi ? 'Thử lại' : 'Retry')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  {aiExplanation && (
                    <View className="rounded-xl border border-border/75 bg-surfaceSubtle/55 divide-y divide-border/70">
                      {aiExplanation.summary ? (
                        <View className="p-3 gap-1">
                          <Text className="text-[11px] font-black uppercase text-primary">
                            {isVi ? 'Tổng kết bài làm' : 'Performance Summary'}
                          </Text>
                          <Text className="text-xs text-textSecondary leading-5">
                            {aiExplanation.summary}
                          </Text>
                        </View>
                      ) : null}
                      {aiExplanation.overall_advice ? (
                        <View className="p-3 gap-1">
                          <Text className="text-[11px] font-black uppercase text-textPrimary">
                            {isVi ? 'Gợi ý cải thiện' : 'Improvement Advice'}
                          </Text>
                          <Text className="text-xs text-textSecondary leading-5">
                            {aiExplanation.overall_advice}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  )}
                </View>
              )}

              {/* Full Passage & Data Viewer */}
              {passage && (
                <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                  <View className="flex-row items-center gap-1.5 pb-2 border-b border-border/60">
                    <BookText size={16} color={theme.colors.primary} />
                    <Text className="flex-1 text-xs font-black text-textPrimary" numberOfLines={2}>
                      {isVi ? 'Nội Dung Bài Đọc & Dữ Liệu' : 'Passage & Data'}
                    </Text>
                  </View>

                  {readingType === 'INFO_MATCHING' && passage.passage_metadata?.info_paragraphs?.length ? (
                    <View className="gap-2.5">
                      {passage.passage_metadata.info_paragraphs.map((paragraph) => (
                        <View
                          key={paragraph.key}
                          className="rounded-xl border border-border/80 bg-surfaceSubtle/45 p-3 gap-1.5"
                        >
                          <View className="flex-row items-center gap-2">
                            <View className="bg-primary px-2 py-0.5 rounded-md">
                              <Text className="text-[10px] font-extrabold text-primaryForeground">
                                {isVi ? 'Đoạn' : 'Text'} [{paragraph.key}]
                              </Text>
                            </View>
                            {paragraph.title ? (
                              <Text className="flex-1 text-xs font-bold text-textPrimary">
                                {paragraph.title}
                              </Text>
                            ) : null}
                          </View>
                          <Text className="text-xs text-textPrimary leading-5">
                            {paragraph.text}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : readingType === 'REAL_WORLD_TASK' ? (
                    <View className="gap-2.5">
                      {(passage.passage_metadata?.scenario_description || passage.content) ? (
                        <View className="rounded-xl border border-border/80 bg-surfaceSubtle/55 p-3 gap-1.5">
                          <View className="flex-row items-center gap-1.5">
                            <Target size={13} color={theme.colors.primary} />
                            <Text className="text-[11px] font-black uppercase text-primary">
                              {isVi ? 'Nhiệm vụ của bạn' : 'Mission Brief'}
                            </Text>
                          </View>
                          <Text className="text-xs text-textPrimary leading-5">
                            {passage.passage_metadata?.scenario_description || passage.content}
                          </Text>
                        </View>
                      ) : null}
                      {passage.passage_metadata?.data_cards?.map((card) => (
                        <View
                          key={card.id}
                          className="rounded-xl border border-border/80 bg-surfaceSubtle/45 p-3 gap-1.5"
                        >
                          <Text className="text-xs font-extrabold text-textPrimary">
                            {card.title}
                          </Text>
                          {Object.entries(card.details || {}).map(([k, v]) => (
                            <Text key={k} className="text-xs text-textSecondary leading-4">
                              <Text className="font-bold text-textPrimary">{k}: </Text>
                              {String(v)}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </View>
                  ) : multiDocs ? (
                    <View className="gap-2.5">
                      {multiDocs.intro ? (
                        <Text className="text-xs text-textPrimary leading-5">
                          {multiDocs.intro}
                        </Text>
                      ) : null}
                      {multiDocs.sections.map((section, idx) => (
                        <View
                          key={`${section.label}-${idx}`}
                          className="rounded-xl border border-border/80 bg-surfaceSubtle/45 p-3 gap-1.5"
                        >
                          <View className="flex-row items-center gap-1.5">
                            <FileText size={12} color={theme.colors.primary} />
                            <Text className="text-[11px] font-black text-primary">
                              {section.label}{section.title ? ` — ${section.title}` : ''}
                            </Text>
                          </View>
                          <Text className="text-xs text-textPrimary leading-5">
                            {section.body}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : (
                    <Text className="text-xs text-textPrimary leading-6 whitespace-pre-line">
                      {passage.content ||
                        (isVi
                          ? 'Nội dung bài đọc không khả dụng.'
                          : 'Passage content unavailable.')}
                    </Text>
                  )}
                </View>
              )}

              {/* Filter & Question Strip */}
              <View className="bg-surface rounded-2xl p-3 border border-border/80 gap-2.5">
                {wrongCount > 0 && wrongCount < (questions.length || result.total_questions) ? (
                  <View className="flex-row gap-1.5">
                    <TouchableOpacity
                      onPress={() => setQuestionFilter('all')}
                      className={`px-3 py-1.5 rounded-lg ${
                        questionFilter === 'all' ? 'bg-primary' : 'bg-surfaceSubtle'
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold ${
                          questionFilter === 'all' ? 'text-primaryForeground' : 'text-textSecondary'
                        }`}
                      >
                        {isVi
                          ? `Tất cả (${questions.length || result.total_questions})`
                          : `All (${questions.length || result.total_questions})`}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setQuestionFilter('wrong')}
                      className={`px-3 py-1.5 rounded-lg ${
                        questionFilter === 'wrong' ? 'bg-rose-600' : 'bg-surfaceSubtle'
                      }`}
                    >
                      <Text
                        className={`text-[11px] font-bold ${
                          questionFilter === 'wrong' ? 'text-white' : 'text-rose-600'
                        }`}
                      >
                        {isVi ? `Chưa đúng (${wrongCount})` : `Incorrect (${wrongCount})`}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : wrongCount === 0 ? (
                  <View className="flex-row items-center gap-2">
                    <CheckCircle2 size={16} color={theme.colors.success} />
                    <Text className="text-xs font-extrabold text-emerald-700">
                      {isVi
                        ? `Xuất sắc! Đúng toàn bộ ${result.total_questions}/${result.total_questions} câu`
                        : `Perfect! ${result.total_questions}/${result.total_questions} correct`}
                    </Text>
                  </View>
                ) : null}

                {questions.length > 0 && (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-1.5">
                    {questions.map((q, idx) => {
                      const res = resolveReviewQuestionResolution(q, idx, result)
                      const isWrong = !res.isCorrect
                      const isSelected = idx === selectedReviewQuestionIndex
                      return (
                        <TouchableOpacity
                          key={q._id || idx}
                          onPress={() => {
                            if (questionFilter === 'wrong' && !isWrong) {
                              setQuestionFilter('all')
                            }
                            setSelectedReviewQuestionIndex(idx)
                            const offsetY =
                              questionsContainerYRef.current + (questionOffsetsRef.current[idx] || 0) - 12
                            scrollViewRef.current?.scrollTo({
                              y: Math.max(0, offsetY),
                              animated: true,
                            })
                          }}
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
                            {q.question_number || idx + 1}
                          </Text>
                        </TouchableOpacity>
                      )
                    })}
                  </ScrollView>
                )}
              </View>

              {/* All Questions & Inline Analysis */}
              <View
                onLayout={(e) => {
                  questionsContainerYRef.current = e.nativeEvent.layout.y
                }}
                className="gap-3"
              >
                {questions.length > 0 ? (
                  questions.map((question, idx) => {
                    const qNum = Number(question.question_number || idx + 1)
                    const resolution = resolveReviewQuestionResolution(question, idx, result)
                    if (questionFilter === 'wrong' && resolution.isCorrect) return null

                    const wrongEntry = wrongAnswers.find(
                      (w) => Number(w.question_number) === qNum,
                    )
                    const aiItem = aiExplanation?.explanations?.find(
                      (exp) => Number(exp.question_number) === qNum,
                    )
                    const primaryWhyCorrect =
                      aiItem?.why_correct ||
                      wrongEntry?.why_correct ||
                      (isVi
                        ? resolution.explanationVi || resolution.explanationEn
                        : resolution.explanationEn || resolution.explanationVi)
                    const whyWrongText = aiItem?.why_wrong || wrongEntry?.why_wrong
                    const trapText = aiItem?.trap_identified || wrongEntry?.trap_identified
                    const studyTopic = aiItem?.recommended_topic || wrongEntry?.recommended_topic
                    const studyFocusText = aiItem?.study_focus || wrongEntry?.study_focus
                    const hasDetail = Boolean(
                      primaryWhyCorrect || whyWrongText || trapText || studyFocusText || studyTopic,
                    )
                    const isExpanded = Boolean(expandedQuestions[idx])
                    const opts = getQuestionOptions(question)

                    return (
                      <View
                        key={question._id || question.id || idx}
                        onLayout={(e) => {
                          questionOffsetsRef.current[idx] = e.nativeEvent.layout.y
                        }}
                        className={`bg-surface rounded-2xl border overflow-hidden ${
                          idx === selectedReviewQuestionIndex
                            ? 'border-primary/60'
                            : 'border-border/80'
                        }`}
                      >
                        <View className="flex-row items-center justify-between px-4 py-2.5 border-b border-border/60 bg-surfaceSubtle/45">
                          <View className="flex-row items-center gap-1.5 flex-wrap flex-1 pr-2">
                            <View className="bg-surface px-2 py-0.5 rounded-md border border-border">
                              <Text className="text-[10px] font-black text-textPrimary">
                                {isVi ? 'Câu' : 'Q'} {qNum}
                              </Text>
                            </View>
                            {question.exercise_type ? (
                              <Text className="text-[10px] font-bold text-textSecondary">
                                {formatReadingSkillLabel(question.exercise_type, isVi)}
                              </Text>
                            ) : null}
                          </View>

                          <View className="flex-row items-center gap-1.5">
                            <View
                              className={`px-2 py-0.5 rounded-full ${
                                resolution.isCorrect ? 'bg-emerald-500/12' : 'bg-rose-500/12'
                              }`}
                            >
                              <Text
                                className={`text-[10px] font-extrabold ${
                                  resolution.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {resolution.isCorrect
                                  ? (isVi ? 'Đúng' : 'Correct')
                                  : (isVi ? 'Chưa đúng' : 'Incorrect')}
                              </Text>
                            </View>
                            {hasDetail && (
                              <TouchableOpacity
                                onPress={() => toggleExpandQuestion(idx)}
                                className="p-1"
                              >
                                {isExpanded ? (
                                  <ChevronUp size={15} color={theme.colors.textSecondary} />
                                ) : (
                                  <ChevronDown size={15} color={theme.colors.textSecondary} />
                                )}
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>

                        <View className="p-4 gap-3">
                          <Text className="text-xs font-bold text-textPrimary leading-5">
                            {question.question_text_en || question.question_text_vi}
                          </Text>

                          {opts.length > 0 ? (
                            <View className="gap-1.5">
                              {opts.map((opt) => {
                                const isCorrectOpt = opt.key === resolution.correctAnswer
                                const isUserOpt = opt.key === resolution.userAnswer
                                return (
                                  <View
                                    key={opt.key}
                                    className={`p-2.5 rounded-xl border flex-row items-center justify-between gap-2 ${
                                      isCorrectOpt
                                        ? 'bg-emerald-500/10 border-emerald-500/35'
                                        : isUserOpt
                                          ? 'bg-rose-500/10 border-rose-500/35'
                                          : 'bg-surfaceSubtle/50 border-border/60'
                                    }`}
                                  >
                                    <View className="flex-row items-start gap-1.5 flex-1">
                                      <Text className="text-xs font-black text-textPrimary">
                                        {opt.key}.
                                      </Text>
                                      <Text
                                        className={`text-xs leading-4 flex-1 ${
                                          isCorrectOpt
                                            ? 'text-emerald-700 font-bold'
                                            : isUserOpt
                                              ? 'text-rose-700 font-medium'
                                              : 'text-textSecondary'
                                        }`}
                                      >
                                        {opt.text}
                                      </Text>
                                    </View>
                                    {isCorrectOpt && (
                                      <View className="bg-emerald-600 px-1.5 py-0.5 rounded">
                                        <Text className="text-[9.5px] font-extrabold text-white">
                                          {isVi ? 'Đáp án đúng' : 'Correct'}
                                        </Text>
                                      </View>
                                    )}
                                    {!isCorrectOpt && isUserOpt && (
                                      <View className="bg-rose-600 px-1.5 py-0.5 rounded">
                                        <Text className="text-[9.5px] font-extrabold text-white">
                                          {isVi ? 'Bạn chọn' : 'Your pick'}
                                        </Text>
                                      </View>
                                    )}
                                  </View>
                                )
                              })}
                            </View>
                          ) : (
                            <View className="flex-row flex-wrap items-center gap-1.5">
                              <Text className="text-xs text-textSecondary font-medium">
                                {isVi ? 'Đáp án của bạn:' : 'Your answer:'}
                              </Text>
                              <Text className="text-xs text-rose-600 font-bold line-through">
                                {resolution.userAnswer || (isVi ? '(Chưa chọn)' : '(Unanswered)')}
                              </Text>
                              <Text className="text-xs text-textTertiary">→</Text>
                              <Text className="text-xs text-emerald-700 font-bold">
                                {resolution.correctAnswer}
                              </Text>
                            </View>
                          )}

                          {hasDetail && !isExpanded && (
                            <TouchableOpacity onPress={() => toggleExpandQuestion(idx)}>
                              <Text className="text-xs font-bold text-primary">
                                {isVi ? 'Xem giải thích chi tiết' : 'Show explanation'}
                              </Text>
                            </TouchableOpacity>
                          )}

                          {hasDetail && isExpanded && (
                            <View className="rounded-xl border border-border/75 bg-surfaceSubtle/60 divide-y divide-border/70">
                              {primaryWhyCorrect ? (
                                <View className="p-3 gap-1">
                                  <Text className="text-[11px] font-black text-primary">
                                    {isVi ? 'Giải thích chi tiết' : 'Detailed Explanation'}
                                  </Text>
                                  <Text className="text-xs text-textSecondary leading-5">
                                    {primaryWhyCorrect}
                                  </Text>
                                </View>
                              ) : null}

                              {(whyWrongText || trapText) ? (
                                <View className="p-3 gap-1.5">
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {isVi ? 'Vì sao chọn nhầm & Bẫy đề thi' : 'Why Wrong & Exam Trap'}
                                  </Text>
                                  {whyWrongText ? (
                                    <Text className="text-xs text-textSecondary leading-5">
                                      <Text className="font-bold text-textPrimary">
                                        {isVi ? 'Lựa chọn của bạn: ' : 'Your selection: '}
                                      </Text>
                                      {whyWrongText}
                                    </Text>
                                  ) : null}
                                  {trapText ? (
                                    <Text className="text-xs text-textSecondary leading-5">
                                      <Text className="font-bold text-textPrimary">
                                        {isVi ? 'Bẫy đề bài: ' : 'Exam trap: '}
                                      </Text>
                                      {trapText}
                                    </Text>
                                  ) : null}
                                </View>
                              ) : null}

                              {(studyFocusText || studyTopic) ? (
                                <View className="p-3 gap-1">
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {isVi ? 'Trọng tâm ôn luyện' : 'Study Focus'}
                                    {studyTopic ? ` · ${studyTopic}` : ''}
                                  </Text>
                                  {studyFocusText ? (
                                    <Text className="text-xs text-textSecondary leading-5">
                                      {studyFocusText}
                                    </Text>
                                  ) : null}
                                </View>
                              ) : null}
                            </View>
                          )}
                        </View>
                      </View>
                    )
                  })
                ) : (
                  wrongAnswers.map((wrong, idx) => {
                    const aiItem = aiExplanation?.explanations?.find(
                      (exp) => Number(exp.question_number) === Number(wrong.question_number),
                    )
                    const primaryWhyCorrect =
                      aiItem?.why_correct ||
                      wrong.why_correct ||
                      (isVi
                        ? wrong.explanation_vi || wrong.explanation
                        : wrong.explanation || wrong.explanation_vi)
                    const whyWrongText = aiItem?.why_wrong || wrong.why_wrong
                    const trapText = aiItem?.trap_identified || wrong.trap_identified
                    const studyTopic = aiItem?.recommended_topic || wrong.recommended_topic
                    const studyFocusText = aiItem?.study_focus || wrong.study_focus
                    return (
                      <View
                        key={idx}
                        className="bg-surface rounded-2xl border border-border/80 p-4 gap-2.5"
                      >
                        <Text className="text-xs font-extrabold text-textPrimary">
                          {isVi ? 'Câu' : 'Q'} {wrong.question_number}: {wrong.question_text}
                        </Text>
                        <Text className="text-xs text-textSecondary">
                          <Text className="text-rose-600 line-through">
                            {wrong.user_answer || (isVi ? '(Chưa chọn)' : '(Unanswered)')}
                          </Text>
                          {' → '}
                          <Text className="text-emerald-700 font-bold">
                            {wrong.correct_answer}
                          </Text>
                        </Text>
                        {(primaryWhyCorrect || whyWrongText || trapText || studyFocusText) && (
                          <View className="rounded-xl border border-border/75 bg-surfaceSubtle/60 p-3 gap-1.5">
                            {primaryWhyCorrect ? (
                              <Text className="text-xs text-textSecondary leading-5">
                                {primaryWhyCorrect}
                              </Text>
                            ) : null}
                            {whyWrongText ? (
                              <Text className="text-xs text-textSecondary leading-5">
                                <Text className="font-bold text-textPrimary">
                                  {isVi ? 'Lựa chọn của bạn: ' : 'Your selection: '}
                                </Text>
                                {whyWrongText}
                              </Text>
                            ) : null}
                            {trapText ? (
                              <Text className="text-xs text-textSecondary leading-5">
                                <Text className="font-bold text-textPrimary">
                                  {isVi ? 'Bẫy đề bài: ' : 'Exam trap: '}
                                </Text>
                                {trapText}
                              </Text>
                            ) : null}
                            {(studyFocusText || studyTopic) ? (
                              <Text className="text-xs text-textSecondary leading-5">
                                <Text className="font-bold text-textPrimary">
                                  {isVi ? 'Ôn luyện: ' : 'Focus: '}
                                </Text>
                                {studyTopic ? `${studyTopic} — ` : ''}
                                {studyFocusText || ''}
                              </Text>
                            ) : null}
                          </View>
                        )}
                      </View>
                    )
                  })
                )}
              </View>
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
