/**
 * @file grammar-result-modal.tsx
 * @description Modal tổng kết kết quả phiên luyện tập ngữ pháp & liên kết Sổ tay lỗi sai trên Mobile
 */

import { useState } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { GrammarSessionResult } from '../types/grammar-practice'

interface GrammarResultModalProps {
  visible: boolean
  result: GrammarSessionResult | null
  topicTitle: string
  onClose: () => void
  onRetry: () => void
  onReviewMistakes?: () => void
}

export function GrammarResultModal({
  visible,
  result,
  topicTitle,
  onClose,
  onRetry,
  onReviewMistakes,
}: GrammarResultModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'review'>('overview')

  if (!result) return null

  const isPassed = (result.accuracy_rate || 0) >= 80
  const formattedTime = (() => {
    const s = Math.round(result.total_time_seconds || 0)
    const m = Math.floor(s / 60)
    const rem = s % 60
    return `${m.toString().padStart(2, '0')}:${rem.toString().padStart(2, '0')}`
  })()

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
            <Text className="text-base font-black text-textPrimary">Kết Quả Luyện Ngữ Pháp</Text>
            <Text className="text-xs text-textTertiary" numberOfLines={1}>
              {topicTitle}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
          >
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Tab Switcher: Tổng quan vs Chi tiết */}
        <View className="flex-row px-4 pt-3 pb-2 bg-surface border-b border-border/50 gap-2">
          <TouchableOpacity
            onPress={() => setActiveTab('overview')}
            className={`flex-1 py-2 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'overview' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
          >
            <Trophy size={15} color={activeTab === 'overview' ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              className={`text-xs font-black ${
                activeTab === 'overview' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Tổng Quan Điểm
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setActiveTab('review')}
            className={`flex-1 py-2 rounded-xl items-center flex-row justify-center gap-1.5 ${
              activeTab === 'review' ? 'bg-primary' : 'bg-surfaceSubtle'
            }`}
          >
            <BookOpen size={15} color={activeTab === 'review' ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              className={`text-xs font-black ${
                activeTab === 'review' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Xem Lại Câu ({result.incorrect_count > 0 ? `${result.incorrect_count} lỗi` : 'Đầy đủ'})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {activeTab === 'overview' ? (
            <View>
              {/* Hero Result Card */}
              <View className="bg-surface rounded-3xl p-6 border border-border/80 shadow-sm items-center mb-4">
                <View
                  className={`w-24 h-24 rounded-full border-4 items-center justify-center mb-3 ${
                    isPassed
                      ? 'bg-emerald-500/10 border-emerald-500/30'
                      : 'bg-primary/10 border-primary/30'
                  }`}
                >
                  <Text
                    className={`text-3xl font-black ${
                      isPassed ? 'text-emerald-700' : 'text-primary'
                    }`}
                  >
                    {result.accuracy_rate}%
                  </Text>
                  <Text className="text-[9px] font-bold text-textTertiary uppercase">
                    Độ chính xác
                  </Text>
                </View>

                <Text className="text-base font-black text-textPrimary text-center mb-1">
                  {isPassed ? 'Hoàn Thành Xuất Sắc!' : 'Đã Hoàn Thành Phiên Luyện Tập!'}
                </Text>
                <Text className="text-xs text-textSecondary text-center">
                  {topicTitle}
                </Text>

                {/* 3 Metric Pills */}
                <View className="flex-row items-center justify-between w-full mt-5 pt-5 border-t border-border/60">
                  <View className="items-center flex-1">
                    <Text className="text-lg font-black text-textPrimary">
                      {result.correct_count} / {result.total_questions}
                    </Text>
                    <Text className="text-[10px] font-bold text-textTertiary">Số câu đúng</Text>
                  </View>

                  <View className="w-[1px] h-7 bg-border" />

                  <View className="items-center flex-1">
                    <View className="flex-row items-center gap-1">
                      <Clock size={13} color={theme.colors.primary} />
                      <Text className="text-lg font-black text-textPrimary">{formattedTime}</Text>
                    </View>
                    <Text className="text-[10px] font-bold text-textTertiary">Thời gian làm</Text>
                  </View>

                  <View className="w-[1px] h-7 bg-border" />

                  <View className="items-center flex-1">
                    <Text
                      className={`text-lg font-black ${
                        result.incorrect_count > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {result.incorrect_count}
                    </Text>
                    <Text className="text-[10px] font-bold text-textTertiary">Câu sai</Text>
                  </View>
                </View>
              </View>

              {/* Mistake Vault Alert Banner */}
              {result.incorrect_count > 0 ? (
                <View className="bg-amber-500/10 rounded-3xl p-4 border border-amber-500/25 shadow-sm mb-4">
                  <View className="flex-row items-start gap-2.5">
                    <AlertCircle size={20} color={theme.colors.warning} className="mt-0.5" />
                    <View className="flex-1">
                      <Text className="text-xs font-black text-amber-950">
                        Đã tự động lưu {result.incorrect_count} câu sai vào Sổ tay lỗi sai:
                      </Text>
                      <Text className="text-xs text-amber-900 leading-4 mt-1 font-medium">
                        Bạn có thể ôn tập lại bất kỳ lúc nào với thuật toán lặp lại ngắt quãng (SRS) để ghi nhớ cấu trúc ngữ pháp bền vững.
                      </Text>
                    </View>
                  </View>

                  {onReviewMistakes ? (
                    <TouchableOpacity
                      onPress={onReviewMistakes}
                      className="mt-3 py-2.5 px-3 rounded-xl bg-amber-500/20 border border-amber-500/30 flex-row items-center justify-center gap-1.5"
                    >
                      <BookOpen size={14} color={theme.colors.warning} />
                      <Text className="text-xs font-black text-amber-950">
                        Mở Sổ Tay Lỗi Sai Ôn Tập
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : (
                <View className="bg-emerald-500/10 rounded-3xl p-4 border border-emerald-500/25 shadow-sm mb-4 flex-row items-center gap-2.5">
                  <CheckCircle2 size={22} color={theme.colors.success} />
                  <View className="flex-1">
                    <Text className="text-xs font-black text-emerald-950">
                      Tuyệt vời! Không có câu sai nào trong bài này.
                    </Text>
                    <Text className="text-[11px] text-emerald-900 mt-0.5 font-medium">
                      Bạn đã nắm vững toàn bộ kiến thức trọng điểm của chủ đề này!
                    </Text>
                  </View>
                </View>
              )}
            </View>
          ) : (
            /* Review Detailed Questions */
            <View className="gap-3 pb-4">
              {result.details && result.details.length > 0 ? (
                result.details.map((detail, idx) => (
                  <View
                    key={detail.question_id || idx}
                    className={`bg-surface rounded-2xl p-4 border ${
                      detail.is_correct ? 'border-emerald-500/30' : 'border-rose-500/30'
                    } shadow-sm`}
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-1.5">
                        <View
                          className={`w-6 h-6 rounded-full items-center justify-center ${
                            detail.is_correct ? 'bg-emerald-500/15' : 'bg-rose-500/15'
                          }`}
                        >
                          {detail.is_correct ? (
                            <CheckCircle2 size={13} color={theme.colors.success} />
                          ) : (
                            <XCircle size={13} color={theme.colors.error} />
                          )}
                        </View>
                        <Text className="text-xs font-black text-textPrimary">
                          Câu {detail.question_index + 1}
                        </Text>
                      </View>

                      <View
                        className={`px-2 py-0.5 rounded-md ${
                          detail.is_correct ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-extrabold ${
                            detail.is_correct ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {detail.is_correct ? 'Đúng' : 'Sai'}
                        </Text>
                      </View>
                    </View>

                    {/* Answer Comparison */}
                    <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 mb-2 gap-1">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-[10px] font-bold text-textTertiary uppercase">
                          Bạn đã chọn:
                        </Text>
                        <Text
                          className={`text-xs font-black ${
                            detail.is_correct ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {detail.user_answer || '(Bỏ qua)'}
                        </Text>
                      </View>

                      {!detail.is_correct && detail.correct_answer ? (
                        <View className="flex-row items-center justify-between pt-1 border-t border-border/40">
                          <Text className="text-[10px] font-bold text-emerald-800 uppercase">
                            Đáp án đúng:
                          </Text>
                          <Text className="text-xs font-black text-emerald-800">
                            {detail.correct_answer}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Explanation */}
                    {(detail.explanation_vi || detail.explanation) ? (
                      <View className="flex-row items-start gap-1.5 bg-amber-500/5 p-2 rounded-xl border border-amber-500/15">
                        <Lightbulb size={13} color={theme.colors.warning} className="mt-0.5" />
                        <Text className="text-[11px] text-textSecondary flex-1 leading-4 font-medium">
                          {detail.explanation_vi || detail.explanation}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ))
              ) : (
                <View className="items-center justify-center py-8">
                  <Text className="text-xs text-textSecondary font-semibold">
                    Không có danh sách câu hỏi chi tiết.
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Bottom Actions */}
        <View className="p-4 bg-surface border-t border-border/80 flex-row gap-3">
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

