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

import React, { useState, useMemo } from 'react'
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
import { theme } from '@/styles/theme'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import type {
  GrammarSessionResult,
  GrammarSessionResultDetail,
} from '@/features/practice/types/grammar.practice'

interface GrammarResultModalProps {
  visible: boolean
  result: GrammarSessionResult | null
  topicTitle: string
  topicTitleEn?: string
  cefrLevel?: string
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

type TabType = 'mistakes' | 'all_questions' | 'review_srs'
type QuestionFilter = 'ALL' | 'WRONG' | 'CORRECT'

export function GrammarResultModal({
  visible,
  result,
  topicTitle,
  topicTitleEn,
  cefrLevel,
  onClose,
  onRetry,
  onReviewMistakes,
}: GrammarResultModalProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  if (!result) return null

  const isPassed = (result.accuracy_rate || 0) >= 80
  const wrongCount = (result.incorrect_count || 0) + (result.skipped_count || 0)
  const defaultTab: TabType = wrongCount > 0 ? 'mistakes' : 'all_questions'
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab)

  // Filter for all_questions tab
  const [activeFilter, setActiveFilter] = useState<QuestionFilter>('ALL')

  // Expanded questions map for accordion
  const [expandedIndices, setExpandedIndices] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {}
    ;(result.details || [])
      .filter((d) => !d.is_correct)
      .slice(0, 3)
      .forEach((d) => {
        initial[d.question_index] = true
      })
    return initial
  })

  const toggleExpand = (idx: number) => {
    setExpandedIndices((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }))
  }

  const expandAll = () => {
    const all: Record<number, boolean> = {}
    ;(result.details || []).forEach((d) => {
      all[d.question_index] = true
    })
    setExpandedIndices(all)
  }

  const collapseAll = () => {
    setExpandedIndices({})
  }

  const mistakesList = useMemo(
    () => (result.details || []).filter((d) => !d.is_correct),
    [result.details]
  )

  const filteredQuestions = useMemo(() => {
    const list = result.details || []
    if (activeFilter === 'WRONG') return list.filter((d) => !d.is_correct)
    if (activeFilter === 'CORRECT') return list.filter((d) => d.is_correct)
    return list
  }, [result.details, activeFilter])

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

  const scoreColor = isPassed
    ? {
        badgeBg: 'bg-emerald-500/10',
        badgeBorder: 'border-emerald-500/30',
        text: 'text-emerald-700',
        tag: isVi ? 'Đạt chuẩn' : 'Passed',
      }
    : result.accuracy_rate >= 60
    ? {
        badgeBg: 'bg-amber-500/10',
        badgeBorder: 'border-amber-500/30',
        text: 'text-amber-700',
        tag: isVi ? 'Khá tốt' : 'Good',
      }
    : {
        badgeBg: 'bg-rose-500/10',
        badgeBorder: 'border-rose-500/30',
        text: 'text-rose-700',
        tag: isVi ? 'Cần ôn tập' : 'Needs Review',
      }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        {/* Top Header */}
        <View className="px-4 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-base font-black text-textPrimary">
                {isVi ? 'Kết Quả Luyện Ngữ Pháp' : 'Grammar Practice Results'}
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
              {isVi ? topicTitle : topicTitleEn || topicTitle}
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
          {/* Tab 1: Câu sai & Giải thích */}
          <TouchableOpacity
            onPress={() => setActiveTab('mistakes')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'mistakes' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <AlertTriangle
              size={13}
              color={activeTab === 'mistakes' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'mistakes' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Câu Sai & Giải Thích' : 'Mistakes & Notes'}
            </Text>
            <View
              className={`px-1.5 py-0.2 rounded-full ${
                wrongCount > 0
                  ? activeTab === 'mistakes'
                    ? 'bg-rose-500'
                    : 'bg-rose-500/20'
                  : 'bg-border/60'
              }`}
            >
              <Text
                className={`text-[9px] font-bold ${
                  wrongCount > 0
                    ? activeTab === 'mistakes'
                      ? 'text-white'
                      : 'text-rose-700'
                    : 'text-textTertiary'
                }`}
              >
                {wrongCount}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 2: Toàn bộ câu hỏi */}
          <TouchableOpacity
            onPress={() => setActiveTab('all_questions')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'all_questions' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <FileText
              size={13}
              color={activeTab === 'all_questions' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'all_questions' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Tất Cả Câu' : 'All Questions'}
            </Text>
            <View className="bg-surface/80 px-1.5 py-0.2 rounded-full">
              <Text className="text-[9px] font-bold text-textTertiary">
                {result.total_questions}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Tab 3: Củng cố & Lộ trình */}
          <TouchableOpacity
            onPress={() => setActiveTab('review_srs')}
            className={`flex-1 py-2 px-1 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'review_srs' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <Layers
              size={13}
              color={activeTab === 'review_srs' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-black ${
                activeTab === 'review_srs' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'Củng Cố SRS' : 'SRS Review'}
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
                sublabel={isVi ? 'CHÍNH XÁC' : 'ACCURACY'}
                percent={result.accuracy_rate}
                size={84}
                strokeWidth={7}
                strokeColor={
                  result.accuracy_rate >= 80
                    ? theme.colors.success
                    : result.accuracy_rate >= 60
                    ? theme.colors.warning
                    : theme.colors.error
                }
                trackColor="#e2e8f0"
              />

              {/* Title & Level info */}
              <View className="flex-1">
                <View className="flex-row flex-wrap items-center gap-1.5 mb-1">
                  <View className="bg-primary/10 px-2 py-0.5 rounded-md">
                    <Text className="text-[10px] font-bold text-primary uppercase">
                      {isVi ? 'Luyện Tập Ngữ Pháp' : 'Grammar Practice'}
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
                      · {result.total_questions} {isVi ? 'câu trắc nghiệm' : 'questions'}
                    </Text>
                  ) : null}
                </View>

                <Text className="text-sm font-black text-textPrimary leading-5" numberOfLines={2}>
                  {isVi ? topicTitle || result.topic_name_vi : topicTitleEn || result.topic_name_en || topicTitle}
                </Text>
                {(topicTitleEn || result.topic_name_en) && isVi && (
                  <Text className="text-xs text-textTertiary mt-0.5" numberOfLines={1}>
                    {topicTitleEn || result.topic_name_en}
                  </Text>
                )}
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
                  {wrongCount} {isVi ? 'câu' : wrongCount === 1 ? 'item' : 'items'}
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
                    {isVi ? 'Độ chính xác' : 'Accuracy'}
                  </Text>
                  <Trophy size={13} color={result.accuracy_rate >= 80 ? theme.colors.success : theme.colors.warning} />
                </View>
                <Text className={`text-base font-black mt-0.5 ${result.accuracy_rate >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {result.accuracy_rate}%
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
                      : '🎉 Feedback: '
                    : isVi
                      ? '💡 Lời khuyên: '
                      : '💡 Tip: '}
                </Text>
                {isPassed
                  ? isVi
                    ? 'Bạn đã nắm rất vững cấu trúc và cách áp dụng chủ điểm ngữ pháp này! Hãy duy trì phong độ và tiếp tục thử thách các chủ điểm nâng cao.'
                    : 'You have a strong grasp of this grammar topic! Keep up the momentum and challenge yourself with more advanced topics.'
                  : result.accuracy_rate >= 60
                  ? isVi
                    ? 'Kết quả khá tốt! Bạn chỉ nhầm lẫn ở một số câu bẫy đặc biệt hoặc ngoại lệ. Hãy xem lại giải thích câu sai ở tab bên dưới.'
                    : 'Good progress! You only missed a few tricky exceptions. Review the mistake explanations in the tab below.'
                  : isVi
                    ? 'Chủ điểm này còn một số cấu trúc bạn chưa nắm chắc. Hãy dành thời gian xem kỹ giải thích và luyện tập lại để nâng cao độ chính xác.'
                    : 'Some structures in this topic need more practice. Review the explanations carefully and try again to boost your accuracy.'}
              </Text>
            </View>
          </View>

          {/* TAB 1: MISTAKES & EXPLANATIONS */}
          {activeTab === 'mistakes' && (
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
                          : `Automatically saved ${wrongCount} ${wrongCount === 1 ? 'mistake' : 'mistakes'} to your SRS Mistake Notebook`}
                      </Text>
                      <Text className="text-[11px] text-amber-900 mt-0.5 font-medium leading-4">
                        {isVi
                          ? 'Các câu này được lên lịch ôn tập ngắt quãng (Spaced Repetition) để giúp bạn ghi nhớ cấu trúc lâu dài.'
                          : 'These items are scheduled with Spaced Repetition to help you retain the grammar structures long-term.'}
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
                      {isVi ? 'Mở Sổ Tay Lỗi Sai Ôn Tập' : 'Open Mistake Notebook'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="bg-emerald-500/10 rounded-2xl p-5 border border-emerald-500/25 items-center text-center mb-2">
                  <CheckCircle2 size={36} color={theme.colors.success} className="mb-2" />
                  <Text className="text-sm font-black text-emerald-950 text-center">
                    {isVi
                      ? 'Tuyệt vời! Không có câu sai nào trong bài này 🎉'
                      : 'Awesome! No mistakes in this session 🎉'}
                  </Text>
                  <Text className="text-xs text-emerald-900 text-center mt-1 font-medium leading-4">
                    {isVi
                      ? 'Bạn đã nắm vững toàn bộ kiến thức trọng điểm của chủ đề này!'
                      : 'You have mastered all the key points of this topic!'}
                  </Text>
                </View>
              )}

              {/* Mistakes Accordion List */}
              {mistakesList.length > 0 && (
                <View className="gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                      {isVi
                        ? `Chi Tiết Các Câu Sai (${mistakesList.length} câu)`
                        : `Mistake Details (${mistakesList.length})`}
                    </Text>
                  </View>

                  {mistakesList.map((detail) => {
                    const isExpanded = expandedIndices[detail.question_index]
                    return (
                      <View
                        key={detail.question_id || detail.question_index}
                        className={`bg-surface rounded-2xl border transition-all overflow-hidden ${
                          isExpanded ? 'border-rose-500/40 shadow-xs' : 'border-border/80'
                        }`}
                      >
                        <TouchableOpacity
                          onPress={() => toggleExpand(detail.question_index)}
                          className="flex-row items-start justify-between p-3.5 bg-surface"
                          activeOpacity={0.7}
                        >
                          <View className="flex-1 pr-2">
                            <View className="flex-row items-center gap-1.5 mb-1">
                              <View className="bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                                <Text className="text-[10px] font-black text-rose-700">
                                  {isVi ? 'Câu' : 'Q'} {detail.question_index + 1}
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
                              <ChevronUp size={14} color={theme.colors.textSecondary} />
                            ) : (
                              <ChevronDown size={14} color={theme.colors.textSecondary} />
                            )}
                          </View>
                        </TouchableOpacity>

                        {isExpanded && (
                          <View className="border-t border-border/60 bg-surfaceSubtle/40 p-3.5 gap-2.5">
                            {/* Answers Comparison - Inline UI matching Web */}
                            <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                              <Text className="text-xs text-textSecondary font-medium">
                                {isVi ? 'Đáp án của bạn:' : 'Your answer:'}
                              </Text>
                              <View className="bg-rose-50 px-1.5 py-0.5 rounded">
                                <Text className="text-xs text-rose-600 font-medium line-through">
                                  {detail.user_answer || (isVi ? '(Bỏ qua)' : '(Skipped)')}
                                </Text>
                              </View>
                              <Text className="text-xs text-textTertiary">➔</Text>
                              <Text className="text-xs text-textSecondary font-medium">
                                {isVi ? 'Đáp án đúng:' : 'Correct answer:'}
                              </Text>
                              <View className="bg-emerald-50 px-1.5 py-0.5 rounded">
                                <Text className="text-xs text-emerald-800 font-bold">
                                  {detail.correct_answer}
                                </Text>
                              </View>
                            </View>

                            {/* Explanation */}
                            {(detail.explanation_vi || detail.explanation) ? (
                              <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                                <View className="flex-row items-center gap-1">
                                  <Lightbulb size={13} color={theme.colors.warning} />
                                  <Text className="text-[11px] font-black text-textPrimary">
                                    {isVi ? 'Giải thích ngữ pháp:' : 'Grammar explanation:'}
                                  </Text>
                                </View>
                                <Text className="text-xs text-textSecondary leading-5">
                                  {detail.explanation_vi || detail.explanation}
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
            <View className="space-y-3 pb-6">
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
                      {isVi ? 'Tất cả' : 'All'} ({result.total_questions})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveFilter('WRONG')}
                    className={`px-2.5 py-1 rounded-lg ${
                      activeFilter === 'WRONG'
                        ? 'bg-rose-500'
                        : 'bg-surface border border-border'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        activeFilter === 'WRONG' ? 'text-white' : 'text-rose-600'
                      }`}
                    >
                      {isVi ? 'Làm sai' : 'Wrong'} ({wrongCount})
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => setActiveFilter('CORRECT')}
                    className={`px-2.5 py-1 rounded-lg ${
                      activeFilter === 'CORRECT'
                        ? 'bg-emerald-600'
                        : 'bg-surface border border-border'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        activeFilter === 'CORRECT' ? 'text-white' : 'text-emerald-700'
                      }`}
                    >
                      {isVi ? 'Làm đúng' : 'Correct'} ({result.correct_count})
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  onPress={expandAll}
                  className="px-2 py-1 rounded-lg bg-surfaceSubtle border border-border"
                >
                  <Text className="text-[10px] font-bold text-textSecondary">
                    {isVi ? 'Mở hết' : 'Expand all'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* List of Filtered Questions */}
              <View className="gap-2.5">
                {filteredQuestions.map((detail) => {
                  const isExpanded = expandedIndices[detail.question_index]
                  return (
                    <View
                      key={detail.question_id || detail.question_index}
                      className={`bg-surface rounded-2xl border transition-all overflow-hidden ${
                        detail.is_correct ? 'border-emerald-500/25' : 'border-rose-500/25'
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
                                detail.is_correct ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                              }`}
                            >
                              <Text
                                className={`text-[10px] font-black ${
                                  detail.is_correct ? 'text-emerald-700' : 'text-rose-700'
                                }`}
                              >
                                {isVi ? 'Câu' : 'Q'} {detail.question_index + 1} (
                                {detail.is_correct
                                  ? isVi
                                    ? '✓ Đúng'
                                    : '✓ Correct'
                                  : isVi
                                    ? '✗ Sai'
                                    : '✗ Wrong'}
                                )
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
                            <ChevronUp size={14} color={theme.colors.textSecondary} />
                          ) : (
                            <ChevronDown size={14} color={theme.colors.textSecondary} />
                          )}
                        </View>
                      </TouchableOpacity>

                      {isExpanded && (
                        <View className="border-t border-border/60 bg-surfaceSubtle/40 p-3.5 gap-2.5">
                          {/* Answer summary - Inline UI */}
                          <View className="flex-row flex-wrap items-center gap-1.5 pt-0.5">
                            <Text className="text-xs text-textSecondary font-medium">
                              {isVi ? 'Đáp án của bạn:' : 'Your answer:'}
                            </Text>
                            <View className={`px-1.5 py-0.5 rounded ${detail.is_correct ? 'bg-emerald-50' : 'bg-rose-50'}`}>
                              <Text
                                className={`text-xs font-medium ${
                                  detail.is_correct ? 'text-emerald-800' : 'text-rose-600 line-through'
                                }`}
                              >
                                {detail.user_answer || (isVi ? '(Bỏ qua)' : '(Skipped)')}
                              </Text>
                            </View>
                            {!detail.is_correct && detail.correct_answer ? (
                              <>
                                <Text className="text-xs text-textTertiary">➔</Text>
                                <Text className="text-xs text-textSecondary font-medium">
                                  {isVi ? 'Đáp án đúng:' : 'Correct answer:'}
                                </Text>
                                <View className="bg-emerald-50 px-1.5 py-0.5 rounded">
                                  <Text className="text-xs font-bold text-emerald-800">
                                    {detail.correct_answer}
                                  </Text>
                                </View>
                              </>
                            ) : null}
                          </View>

                          {/* Explanation */}
                          {(detail.explanation_vi || detail.explanation) ? (
                            <View className="bg-surface p-3 rounded-xl border border-border/60 gap-1">
                              <View className="flex-row items-center gap-1">
                                <Lightbulb size={13} color={theme.colors.warning} />
                                <Text className="text-[11px] font-black text-textPrimary">
                                  {isVi ? 'Giải thích chi tiết:' : 'Detailed explanation:'}
                                </Text>
                              </View>
                              <Text className="text-xs text-textSecondary leading-5">
                                {detail.explanation_vi || detail.explanation}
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
            <View className="space-y-3 pb-6">
              {/* Pedagogical SRS Card */}
              <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs gap-3">
                <View className="flex-row items-center gap-2 pb-2 border-b border-border/50">
                  <Bookmark size={16} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-textPrimary">
                    {isVi ? 'Củng Cố Kiến Thức Lâu Dài (SRS)' : 'Long-Term Retention (SRS)'}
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
                      Based on the Ebbinghaus forgetting curve, reviewing mistakes after 1, 3, and 7 days improves grammar retention by up to{' '}
                      <Text className="font-bold text-primary">85%</Text>.
                    </>
                  )}
                </Text>

                <View className="bg-surfaceSubtle p-3 rounded-xl border border-border/60 gap-2">
                  <View className="flex-row items-center gap-2">
                    <View className="w-2 h-2 rounded-full bg-emerald-500" />
                    <Text className="text-xs text-textPrimary font-bold">
                      {isVi ? 'Ghi nhớ tích cực:' : 'Active recall:'}
                    </Text>
                    <Text className="text-xs text-textSecondary flex-1">
                      {isVi
                        ? 'Luyện lại chủ đề ngay sau khi đọc giải thích.'
                        : 'Retry this topic right after reading the explanations.'}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <View className="w-2 h-2 rounded-full bg-amber-500" />
                    <Text className="text-xs text-textPrimary font-bold">
                      {isVi ? 'Sổ tay lỗi sai:' : 'Mistake Notebook:'}
                    </Text>
                    <Text className="text-xs text-textSecondary flex-1">
                      {isVi
                        ? 'Hệ thống tự động kích hoạt thẻ flashcard và câu hỏi trắc nghiệm đảo.'
                        : 'Automatically generates flashcards and shuffled review quizzes.'}
                    </Text>
                  </View>
                </View>

                {/* Navigation CTA Buttons */}
                <View className="gap-2 pt-1">
                  <TouchableOpacity
                    onPress={handleOpenMistakesVault}
                    className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 flex-row items-center justify-between"
                    activeOpacity={0.8}
                  >
                    <View className="flex-row items-center gap-2">
                      <BookOpen size={16} color={theme.colors.warning} />
                      <Text className="text-xs font-black text-amber-950">
                        {isVi ? 'Mở Sổ Tay Lỗi Sai Của Bạn' : 'Open Your Mistake Notebook'}
                      </Text>
                    </View>
                    <ChevronRight size={16} color={theme.colors.warning} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
                      onClose()
                      router.push('/practice/grammar-theory' as any)
                    }}
                    className="p-3 rounded-xl bg-primary/10 border border-primary/20 flex-row items-center justify-between"
                    activeOpacity={0.8}
                  >
                    <View className="flex-row items-center gap-2">
                      <FileText size={16} color={theme.colors.primary} />
                      <Text className="text-xs font-black text-primary">
                        {isVi ? 'Tra Cứu Sổ Tay Lý Thuyết Ngữ Pháp' : 'Browse Grammar Theory Handbook'}
                      </Text>
                    </View>
                    <ExternalLink size={14} color={theme.colors.primary} />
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
