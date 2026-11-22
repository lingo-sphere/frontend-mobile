// Modal kết quả luyện nghe Listening & Phân tích AI chấm điểm chi tiết trên Mobile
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
  Lightbulb,
  RotateCcw,
  Sparkles,
  ArrowRight,
  RotateCw,
  Check,
  BookOpen,
  AlertTriangle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { CircularScoreGauge } from './circular-score-gauge'
import type { ListeningAttempt } from '@/features/practice/types/listening-practice'

interface ListeningResultModalProps {
  visible: boolean
  attempt: ListeningAttempt | null
  exerciseTitle: string
  onClose: () => void
  onRetry: () => void
  onNext?: () => void
}

export function ListeningResultModal({
  visible,
  attempt,
  exerciseTitle,
  onClose,
  onRetry,
  onNext,
}: ListeningResultModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'review'>('overview')

  if (!attempt) return null

  const accuracy = Math.round(attempt.accuracy || 0)
  const isHigh = accuracy >= 80
  const isMedium = accuracy >= 50 && accuracy < 80

  const scoreBadgeBg = isHigh
    ? 'bg-emerald-500/10 border-emerald-500/30'
    : isMedium
      ? 'bg-amber-500/10 border-amber-500/30'
      : 'bg-rose-500/10 border-rose-500/30'

  const scoreTextColor = isHigh
    ? 'text-emerald-700'
    : isMedium
      ? 'text-amber-700'
      : 'text-rose-700'

  const formatSeconds = (sec: number) => {
    const s = Math.round(sec || 0)
    const m = Math.floor(s / 60)
    const rem = s % 60
    return `${m}:${rem.toString().padStart(2, '0')}`
  }

  const mistakesCount = attempt.segmentAnswers.filter(
    (s) => (s.accuracy !== undefined && s.accuracy < 80) || (s.blankResults && s.blankResults.some((b) => !b.isCorrect))
  ).length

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
            <Text className="text-base font-black text-textPrimary">Kết Quả Luyện Nghe</Text>
            <Text className="text-xs text-textTertiary" numberOfLines={1}>
              {exerciseTitle}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onClose}
            className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
          >
            <X size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Tab Selector */}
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
              Xem Lại Câu ({mistakesCount > 0 ? `${mistakesCount} lỗi` : 'Đầy đủ'})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content Body */}
        <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
          {activeTab === 'overview' ? (
            <View>
              {/* Score Hero Card */}
              <View className="bg-surface rounded-3xl p-6 border border-border/80 shadow-sm items-center mb-4">
                {/* Circular SVG Accuracy Gauge */}
                <View className="mb-3.5">
                  <CircularScoreGauge
                    score={`${accuracy}%`}
                    sublabel="CHÍNH XÁC"
                    percent={accuracy}
                    size={96}
                    strokeWidth={8}
                    strokeColor={
                      isHigh
                        ? theme.colors.success
                        : isMedium
                        ? theme.colors.warning
                        : theme.colors.error
                    }
                    trackColor="#e2e8f0"
                  />
                </View>

                <Text className="text-base font-black text-textPrimary text-center mb-1">
                  {isHigh
                    ? 'Xuất Sắc! Khả Năng Nghe Rất Tốt'
                    : isMedium
                      ? 'Khá Tốt! Cần Luyện Thêm Một Chút'
                      : 'Hãy Cố Gắng Luyện Tập Thêm!'}
                </Text>
                <Text className="text-xs text-textSecondary text-center">
                  Đã hoàn thành {attempt.segmentAnswers.length} phân đoạn luyện tập
                </Text>

                {/* 4 Quick Stat Cards */}
                <View className="flex-row flex-wrap gap-2 w-full mt-4 pt-4 border-t border-border/60">
                  <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">Thời gian</Text>
                      <Clock size={13} color={theme.colors.primary} />
                    </View>
                    <Text className="text-base font-black text-textPrimary mt-0.5">
                      {formatSeconds(attempt.totalTimeSeconds)}
                    </Text>
                  </View>

                  <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">Lỗi sai</Text>
                      <AlertTriangle size={13} color={mistakesCount > 0 ? theme.colors.error : theme.colors.success} />
                    </View>
                    <Text className={`text-base font-black mt-0.5 ${mistakesCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {mistakesCount} câu
                    </Text>
                  </View>

                  <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">Gợi ý đã dùng</Text>
                      <Lightbulb size={13} color={theme.colors.warning} />
                    </View>
                    <Text className="text-base font-black text-textPrimary mt-0.5">
                      {attempt.totalHintsUsed}
                    </Text>
                  </View>

                  <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-[10px] font-bold text-textTertiary uppercase">Nghe lại</Text>
                      <RotateCcw size={13} color={theme.colors.textSecondary} />
                    </View>
                    <Text className="text-base font-black text-textPrimary mt-0.5">
                      {attempt.totalReplays}
                    </Text>
                  </View>
                </View>
              </View>

              {/* AI Coaching & Weak Area Insights */}
              <View className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-3xl p-5 border border-indigo-500/20 shadow-sm mb-4">
                <View className="flex-row items-center gap-2 mb-2.5">
                  <View className="w-7 h-7 rounded-full bg-indigo-600 items-center justify-center">
                    <Sparkles size={15} color="#ffffff" />
                  </View>
                  <Text className="text-sm font-black text-indigo-950">Phân Tích AI & Gợi Ý Cải Thiện</Text>
                </View>

                <Text className="text-xs text-indigo-900 leading-5 mb-3 font-medium">
                  {attempt.aiAnalysis?.suggestions?.[0] ||
                    (isHigh
                      ? 'Bạn có phản xạ nhận diện âm thanh rất chuẩn xác, đặc biệt ở các câu dài và cụm từ phức tạp. Tiếp tục duy trì phong độ này ở các bài tốc độ 1.2x nhé!'
                      : 'Bạn đã nắm được nội dung chính nhưng còn bỏ sót một số âm đuôi (ending sounds) và trợ từ liên kết. Hãy chú ý nghe lặp lại các đoạn nuốt âm.')}
                </Text>

                <Text className="text-[11px] font-black text-indigo-950 uppercase tracking-wide mb-2">
                  Điểm cần lưu ý trong bài:
                </Text>
                <View className="flex-row flex-wrap gap-1.5">
                  {(attempt.aiAnalysis?.weakAreas || [
                    'Âm đuôi /s/, /z/, /ed/',
                    'Nối âm phụ âm - nguyên âm',
                    'Trợ từ ngữ pháp',
                    'Tốc độ bắt từ',
                  ]).map((tag, idx) => (
                    <View
                      key={idx}
                      className="bg-white/80 px-2.5 py-1 rounded-xl border border-indigo-200/60"
                    >
                      <Text className="text-[11px] font-bold text-indigo-900">{tag}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          ) : (
            /* Review Mode: Danh sách các phân đoạn đã làm */
            <View className="gap-3 pb-4">
              {attempt.segmentAnswers.map((item, index) => {
                const segAccuracy = item.accuracy !== undefined ? Math.round(item.accuracy) : 100
                const isCorrect = segAccuracy >= 80

                return (
                  <View
                    key={item.segmentId || index}
                    className={`bg-surface rounded-2xl p-4 border ${
                      isCorrect ? 'border-emerald-500/30' : 'border-rose-500/30'
                    } shadow-sm`}
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-1.5">
                        <View
                          className={`w-6 h-6 rounded-full items-center justify-center ${
                            isCorrect ? 'bg-emerald-500/15' : 'bg-rose-500/15'
                          }`}
                        >
                          {isCorrect ? (
                            <Check size={13} color={theme.colors.success} />
                          ) : (
                            <X size={13} color={theme.colors.error} />
                          )}
                        </View>
                        <Text className="text-xs font-black text-textPrimary">
                          Câu {index + 1}
                        </Text>
                      </View>
                      <View
                        className={`px-2 py-0.5 rounded-md ${
                          isCorrect ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-extrabold ${
                            isCorrect ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {segAccuracy}% đúng
                        </Text>
                      </View>
                    </View>

                    {/* Câu chuẩn */}
                    <View className="mb-2 bg-surfaceSubtle p-2.5 rounded-xl border border-border/60">
                      <Text className="text-[10px] font-black text-textTertiary uppercase mb-0.5">
                        Văn bản chuẩn:
                      </Text>
                      <Text className="text-xs font-bold text-textPrimary leading-4">
                        {item.correctText || 'N/A'}
                      </Text>
                      {item.textVi && (
                        <Text className="text-[11px] text-textSecondary italic mt-1 leading-4">
                          {item.textVi}
                        </Text>
                      )}
                    </View>

                    {/* Câu người dùng nhập */}
                    <View className="bg-amber-500/5 p-2.5 rounded-xl border border-amber-500/20">
                      <Text className="text-[10px] font-black text-amber-800 uppercase mb-0.5">
                        Bạn đã nghe & nhập:
                      </Text>
                      <Text className="text-xs font-semibold text-textPrimary leading-4">
                        {item.userInput || '(Chưa nhập nội dung)'}
                      </Text>
                    </View>
                  </View>
                )
              })}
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
            <RotateCw size={16} color={theme.colors.textPrimary} />
            <Text className="text-xs font-extrabold text-textPrimary">Luyện Lại</Text>
          </TouchableOpacity>

          {onNext ? (
            <TouchableOpacity
              onPress={onNext}
              className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
              activeOpacity={0.85}
            >
              <Text className="text-xs font-extrabold text-primaryForeground">Bài Kế Tiếp</Text>
              <ArrowRight size={16} color="#ffffff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onClose}
              className="flex-1 py-3.5 rounded-2xl bg-primary flex-row items-center justify-center gap-2 shadow-sm"
              activeOpacity={0.85}
            >
              <Text className="text-xs font-extrabold text-primaryForeground">Hoàn Thành</Text>
              <Check size={16} color="#ffffff" />
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  )
}

