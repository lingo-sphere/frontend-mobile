/**
 * @file reading-result-modal.tsx
 * @description Modal tổng kết kết quả phiên luyện đọc hiểu (Reading Practice)
 *              Hiển thị phân tích 8 vi kỹ năng, danh sách câu sai, AI Explanation polling
 *              và liên kết Sổ tay lỗi sai (Mistake Vault) trên Mobile.
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  X,
  Trophy,
  Target,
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { readingPracticeService } from '../services/reading-practice.service'
import {
  formatReadingTime,
  type ReadingAttemptResultEnhanced,
  type SkillBreakdownItem,
  type WrongAnswerItem,
  type AIReadingExplanation,
} from '../types/reading-practice'

interface ReadingResultModalProps {
  visible: boolean
  result: ReadingAttemptResultEnhanced | null
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

export function ReadingResultModal({
  visible,
  result,
  onClose,
  onRetry,
  onReviewMistakes,
}: ReadingResultModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'review'>('overview')
  const [expandedQuestions, setExpandedQuestions] = useState<Record<number, boolean>>({})

  // AI Explanation State
  const [aiStatus, setAiStatus] = useState<
    'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | null
  >(null)
  const [aiExplanation, setAiExplanation] = useState<AIReadingExplanation | null>(null)
  const [isPolling, setIsPolling] = useState(false)
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollCountRef = useRef<number>(0)

  // Start polling AI Explanation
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
          // Stop after 12 retries (approx 60s)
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

    // First call immediately
    executePoll()
    pollIntervalRef.current = setInterval(executePoll, 5000)
  }, [])

  useEffect(() => {
    if (visible && result?.attempt_id) {
      // Initialize state
      setAiStatus(result.ai_explanation_status || 'PENDING')
      setAiExplanation(null)
      setExpandedQuestions({})

      // If user had wrong answers, trigger AI Explanation polling
      if (result.wrong_count > 0) {
        startPolling(result.attempt_id)
      } else {
        setAiStatus(null)
      }
    } else {
      // Reset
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

  const isPassed = (result.score_percent || 0) >= 70
  const wrongAnswers = result.wrong_answers || []
  const skillBreakdown = result.skill_breakdown || []

  // Combine wrong answers with AI explanation details if available
  const getAiDetailsForQuestion = (qNum: number): WrongAnswerItem | undefined => {
    return aiExplanation?.explanations?.find((e) => e.question_number === qNum)
  }

  const toggleExpand = (qNum: number) => {
    setExpandedQuestions((prev) => ({
      ...prev,
      [qNum]: !prev[qNum],
    }))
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
        <View className="px-5 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-base font-black text-textPrimary">Kết Quả Luyện Đọc</Text>
            <Text className="text-xs text-textTertiary font-medium" numberOfLines={1}>
              {result.passage_title_vi || result.passage_title || 'Bài tập đọc hiểu'}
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

        {/* Tab Switcher: Tổng quan & Kỹ năng vs Câu sai & Phân tích AI */}
        <View className="flex-row px-4 pt-3 pb-2 bg-surface border-b border-border/50 gap-2">
          <TouchableOpacity
            onPress={() => setActiveTab('overview')}
            className={`flex-1 py-2.5 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'overview' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <Trophy
              size={15}
              color={activeTab === 'overview' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-xs font-black ${
                activeTab === 'overview' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Điểm & Kỹ Năng
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('review')}
            className={`flex-1 py-2.5 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'review' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
            activeOpacity={0.8}
          >
            <Sparkles
              size={15}
              color={activeTab === 'review' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-xs font-black ${
                activeTab === 'review' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Câu Sai & AI ({result.wrong_count})
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1 px-4 py-4"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-12"
        >
          {activeTab === 'overview' ? (
            <View className="gap-4">
              {/* Score Hero Card */}
              <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm items-center">
                <View
                  className={`w-20 h-20 rounded-full items-center justify-center mb-3 ${
                    isPassed ? 'bg-emerald-500/15' : 'bg-rose-500/15'
                  }`}
                >
                  <Trophy
                    size={38}
                    color={isPassed ? theme.colors.success : theme.colors.error}
                  />
                </View>

                <Text className="text-3xl font-black text-textPrimary tracking-tight">
                  {result.score_percent}%
                </Text>
                <Text className="text-xs font-extrabold text-textSecondary mt-0.5">
                  {isPassed ? 'Đạt kết quả xuất sắc! 🎉' : 'Cần rèn luyện thêm! 💡'}
                </Text>

                {/* 3 Metric Pills */}
                <View className="flex-row items-center justify-between w-full mt-5 pt-4 border-t border-border/60">
                  <View className="items-center flex-1">
                    <View className="flex-row items-center gap-1 text-textTertiary mb-0.5">
                      <Target size={12} color={theme.colors.textTertiary} />
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        Độ Chính Xác
                      </Text>
                    </View>
                    <Text className="text-base font-black text-primary">
                      {result.score_percent}%
                    </Text>
                  </View>

                  <View className="w-px h-8 bg-border/70" />

                  <View className="items-center flex-1">
                    <View className="flex-row items-center gap-1 text-textTertiary mb-0.5">
                      <CheckCircle2 size={12} color={theme.colors.success} />
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        Câu Đúng
                      </Text>
                    </View>
                    <Text className="text-base font-black text-emerald-600">
                      {result.correct_count}/{result.total_questions}
                    </Text>
                  </View>

                  <View className="w-px h-8 bg-border/70" />

                  <View className="items-center flex-1">
                    <View className="flex-row items-center gap-1 text-textTertiary mb-0.5">
                      <Clock size={12} color={theme.colors.textTertiary} />
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">
                        Thời Gian
                      </Text>
                    </View>
                    <Text className="text-base font-black text-textPrimary font-mono">
                      {formatReadingTime(result.time_spent_seconds || 0)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Weakest Skill Warning if available */}
              {(result.weakest_skill_vi || result.weakest_skill) && (
                <View className="flex-row items-center gap-2.5 bg-amber-500/10 border border-amber-500/25 rounded-2xl p-3.5">
                  <AlertTriangle size={18} color={theme.colors.warning} />
                  <View className="flex-1">
                    <Text className="text-xs font-black text-amber-950">
                      Kỹ năng cần tập trung cải thiện:
                    </Text>
                    <Text className="text-xs text-amber-900 font-bold mt-0.5">
                      {result.weakest_skill_vi || result.weakest_skill}
                    </Text>
                  </View>
                </View>
              )}

              {/* 8 Vi Kỹ Năng Đọc (Skill Breakdown) */}
              <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm">
                <View className="flex-row items-center gap-2 mb-3.5 pb-2.5 border-b border-border/60">
                  <BarChart2 size={16} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                    Phân Tích 8 Vi Kỹ Năng Đọc
                  </Text>
                </View>

                {skillBreakdown.length > 0 ? (
                  <View className="gap-3.5">
                    {skillBreakdown.map((skill) => (
                      <SkillProgressRow key={skill.exercise_type} skill={skill} />
                    ))}
                  </View>
                ) : (
                  <View className="py-4 items-center justify-center">
                    <Text className="text-xs text-textTertiary font-medium">
                      Bài đọc tổng hợp này đánh giá kỹ năng đọc hiểu trực tiếp.
                    </Text>
                  </View>
                )}
              </View>

              {/* Quick Mistake Notification */}
              {result.wrong_count > 0 ? (
                <View className="bg-amber-500/10 rounded-3xl p-4 border border-amber-500/25 shadow-sm">
                  <View className="flex-row items-start gap-2.5">
                    <AlertCircle size={20} color={theme.colors.warning} className="mt-0.5" />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-amber-950">
                        Đã tự động lưu {result.wrong_count} câu sai vào Sổ tay lỗi sai:
                      </Text>
                      <Text className="text-xs text-amber-900 leading-4 mt-1 font-medium">
                        Ôn tập định kỳ bằng thuật toán SRS giúp bạn nhận diện các bẫy đề thi và cải thiện tốc độ đọc hiểu.
                      </Text>
                    </View>
                  </View>

                  {onReviewMistakes ? (
                    <TouchableOpacity
                      onPress={onReviewMistakes}
                      className="mt-3 py-2.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/30 flex-row items-center justify-center gap-1.5"
                      activeOpacity={0.8}
                    >
                      <BookOpen size={14} color={theme.colors.warning} />
                      <Text className="text-xs font-black text-amber-950">
                        Mở Sổ Tay Lỗi Sai Ôn Tập
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : (
                <View className="bg-emerald-500/10 rounded-3xl p-4 border border-emerald-500/25 shadow-sm flex-row items-center gap-2.5">
                  <CheckCircle2 size={22} color={theme.colors.success} />
                  <View className="flex-1">
                    <Text className="text-xs font-black text-emerald-950">
                      Xuất sắc! Bạn không làm sai câu nào.
                    </Text>
                    <Text className="text-[11px] text-emerald-900 mt-0.5 font-medium">
                      Kỹ năng trích xuất thông tin và giải quyết câu hỏi của bạn rất chuẩn xác!
                    </Text>
                  </View>
                </View>
              )}
            </View>
          ) : (
            /* Review Wrong Answers & AI Explanations Tab */
            <View className="gap-3.5">
              {/* AI Explanation Polling / Status Card */}
              {result.wrong_count > 0 && (
                <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
                  <View className="flex-row items-center gap-2 mb-2">
                    <Sparkles size={16} color={theme.colors.primary} />
                    <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                      Trợ Lý AI Phân Tích Bẫy Đề & Lỗi Sai
                    </Text>
                  </View>

                  {isPolling || aiStatus === 'PENDING' || aiStatus === 'PROCESSING' ? (
                    <View className="py-4 items-center justify-center bg-primary/5 rounded-2xl border border-primary/20">
                      <ActivityIndicator size="small" color={theme.colors.primary} />
                      <Text className="text-xs font-bold text-primary mt-2">
                        {aiStatus === 'PROCESSING'
                          ? 'AI đang phân tích các câu bạn đã trả lời sai...'
                          : 'Đang chuẩn bị phân tích AI...'}
                      </Text>
                      <Text className="text-[10px] text-textTertiary mt-0.5 font-medium">
                        Tự động cập nhật kết quả trong giây lát
                      </Text>
                    </View>
                  ) : aiStatus === 'COMPLETED' && aiExplanation ? (
                    <View className="gap-2.5 mt-1">
                      {aiExplanation.summary ? (
                        <View className="bg-primary/5 p-3 rounded-2xl border border-primary/15">
                          <Text className="text-[11px] font-bold text-primary mb-1 uppercase tracking-wider">
                            Tổng Kết Lỗi Sai
                          </Text>
                          <Text className="text-xs text-textSecondary leading-4 font-medium">
                            {aiExplanation.summary}
                          </Text>
                        </View>
                      ) : null}

                      {aiExplanation.overall_advice ? (
                        <View className="bg-amber-500/5 p-3 rounded-2xl border border-amber-500/15 flex-row items-start gap-2">
                          <Lightbulb size={14} color={theme.colors.warning} className="mt-0.5" />
                          <View className="flex-1">
                            <Text className="text-[11px] font-bold text-amber-900 mb-0.5 uppercase tracking-wider">
                              Lời Khuyên Cải Thiện
                            </Text>
                            <Text className="text-xs text-amber-950 leading-4 font-medium">
                              {aiExplanation.overall_advice}
                            </Text>
                          </View>
                        </View>
                      ) : null}
                    </View>
                  ) : aiStatus === 'FAILED' ? (
                    <View className="bg-rose-500/5 p-3 rounded-2xl border border-rose-500/15 flex-row items-center justify-between">
                      <Text className="text-xs text-rose-700 font-medium flex-1 mr-2">
                        Chưa tải được phân tích AI chi tiết. Bạn có thể thử lại sau.
                      </Text>
                      <TouchableOpacity
                        onPress={() => startPolling(result.attempt_id)}
                        className="py-1 px-2.5 bg-rose-500/15 rounded-lg"
                      >
                        <Text className="text-xs font-bold text-rose-700">Thử lại</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              )}

              {/* List of Wrong Answers */}
              {wrongAnswers.length > 0 ? (
                <View className="gap-3">
                  <Text className="text-xs font-black text-textPrimary uppercase tracking-wider px-1">
                    Chi Tiết {wrongAnswers.length} Câu Cần Xem Lại
                  </Text>

                  {wrongAnswers.map((wrong) => {
                    const qNum = wrong.question_number
                    const isExpanded = Boolean(expandedQuestions[qNum])
                    const aiDetails = getAiDetailsForQuestion(qNum)

                    return (
                      <View
                        key={qNum}
                        className="bg-surface rounded-2xl p-4 border border-rose-500/25 shadow-sm"
                      >
                        {/* Question Header */}
                        <TouchableOpacity
                          onPress={() => toggleExpand(qNum)}
                          className="flex-row items-start justify-between gap-2"
                          activeOpacity={0.7}
                        >
                          <View className="flex-row items-start gap-2.5 flex-1">
                            <View className="w-6 h-6 rounded-full bg-rose-500/15 items-center justify-center shrink-0 mt-0.5">
                              <Text className="text-xs font-black text-rose-700">{qNum}</Text>
                            </View>

                            <View className="flex-1">
                              <View className="flex-row items-center gap-1.5 mb-1 flex-wrap">
                                <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border/60">
                                  <Text className="text-[10px] font-bold text-textTertiary">
                                    {wrong.exercise_type.replace(/_/g, ' ')}
                                  </Text>
                                </View>
                              </View>
                              <Text className="text-xs font-bold text-textPrimary leading-4">
                                {wrong.question_text}
                              </Text>
                            </View>
                          </View>

                          <View className="mt-1">
                            {isExpanded ? (
                              <ChevronUp size={16} color={theme.colors.textTertiary} />
                            ) : (
                              <ChevronDown size={16} color={theme.colors.textTertiary} />
                            )}
                          </View>
                        </TouchableOpacity>

                        {/* Collapsible Detail Section */}
                        {isExpanded ? (
                          <View className="mt-3 pt-3 border-t border-border/50 gap-2.5">
                            {/* User Answer vs Correct Answer */}
                            <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/40 gap-1.5">
                              <View className="flex-row items-start gap-1.5">
                                <XCircle size={14} color={theme.colors.error} className="mt-0.5" />
                                <Text className="text-xs text-rose-700 font-bold flex-1">
                                  Bạn đã chọn: {wrong.user_answer}
                                </Text>
                              </View>
                              <View className="flex-row items-start gap-1.5">
                                <CheckCircle2 size={14} color={theme.colors.success} className="mt-0.5" />
                                <Text className="text-xs text-emerald-700 font-bold flex-1">
                                  Đáp án đúng: {wrong.correct_answer}
                                </Text>
                              </View>
                            </View>

                            {/* Base Explanation */}
                            {(wrong.explanation_vi || wrong.explanation) ? (
                              <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/40">
                                <Text className="text-[11px] font-bold text-textPrimary mb-1">
                                  Giải thích:
                                </Text>
                                <Text className="text-xs text-textSecondary leading-4 font-medium">
                                  {wrong.explanation_vi || wrong.explanation}
                                </Text>
                              </View>
                            ) : null}

                            {/* AI Detailed Breakdown if loaded */}
                            {aiDetails && (
                              <View className="bg-primary/5 p-3 rounded-xl border border-primary/20 gap-2">
                                <View className="flex-row items-center gap-1.5 mb-0.5">
                                  <Sparkles size={13} color={theme.colors.primary} />
                                  <Text className="text-[11px] font-black text-primary uppercase">
                                    AI Bóc Tách Chi Tiết
                                  </Text>
                                </View>

                                {aiDetails.trap_identified ? (
                                  <View className="flex-row items-start gap-1.5">
                                    <Text className="text-xs text-amber-700 font-bold shrink-0">
                                      ⚠️ Bẫy đề:
                                    </Text>
                                    <Text className="text-xs text-amber-950 font-medium flex-1">
                                      {aiDetails.trap_identified}
                                    </Text>
                                  </View>
                                ) : null}

                                {aiDetails.why_wrong ? (
                                  <View className="flex-row items-start gap-1.5">
                                    <Text className="text-xs text-rose-700 font-bold shrink-0">
                                      ❌ Điểm sai:
                                    </Text>
                                    <Text className="text-xs text-rose-950 font-medium flex-1">
                                      {aiDetails.why_wrong}
                                    </Text>
                                  </View>
                                ) : null}

                                {aiDetails.why_correct ? (
                                  <View className="flex-row items-start gap-1.5">
                                    <Text className="text-xs text-emerald-700 font-bold shrink-0">
                                      ✅ Điểm đúng:
                                    </Text>
                                    <Text className="text-xs text-emerald-950 font-medium flex-1">
                                      {aiDetails.why_correct}
                                    </Text>
                                  </View>
                                ) : null}

                                {aiDetails.study_focus ? (
                                  <View className="flex-row items-start gap-1.5">
                                    <Text className="text-xs text-primary font-bold shrink-0">
                                      📚 Ôn tập:
                                    </Text>
                                    <Text className="text-xs text-textPrimary font-medium flex-1">
                                      {aiDetails.study_focus}
                                    </Text>
                                  </View>
                                ) : null}
                              </View>
                            )}
                          </View>
                        ) : null}
                      </View>
                    )
                  })}
                </View>
              ) : (
                <View className="items-center justify-center py-12">
                  <CheckCircle2 size={36} color={theme.colors.success} />
                  <Text className="text-sm font-bold text-textPrimary mt-2">
                    Không có câu trả lời sai!
                  </Text>
                  <Text className="text-xs text-textSecondary text-center mt-1">
                    Toàn bộ các câu hỏi đều được bạn hoàn thành chính xác.
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Bottom Actions */}
        <View className="p-4 bg-surface border-t border-border/80 flex-row gap-3 shadow-md">
          <TouchableOpacity
            onPress={onRetry}
            className="flex-1 py-3.5 rounded-2xl bg-surfaceSubtle border border-border flex-row items-center justify-center gap-2"
            activeOpacity={0.8}
          >
            <RotateCcw size={16} color={theme.colors.textPrimary} />
            <Text className="text-xs font-extrabold text-textPrimary">Luyện Lại</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onClose}
            className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
            activeOpacity={0.85}
          >
            <Check size={16} color="#ffffff" />
            <Text className="text-xs font-extrabold text-primaryForeground">
              Về Danh Sách
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}

/**
 * Single Skill Progress Row in Skill Breakdown
 */
function SkillProgressRow({ skill }: { skill: SkillBreakdownItem }) {
  const statusColors = {
    excellent: 'bg-emerald-500',
    good: 'bg-primary',
    needs_improvement: 'bg-rose-500',
  }

  const textColor = skill.percent >= 70 ? 'text-emerald-600' : 'text-rose-600'

  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-bold text-textPrimary flex-1 mr-2" numberOfLines={1}>
          {skill.label_vi || skill.label_en || skill.exercise_type}
        </Text>
        <Text className={`text-xs font-black ${textColor}`}>
          {skill.percent}% ({skill.correct}/{skill.total})
        </Text>
      </View>

      <View className="h-2 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/30">
        <View
          className={`h-full rounded-full ${statusColors[skill.status] || 'bg-primary'}`}
          style={{ width: `${Math.min(100, Math.max(0, skill.percent))}%` }}
        />
      </View>
    </View>
  )
}
