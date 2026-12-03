import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { writingTimeOptions } from '@/features/practice/lib/writing.time.mode'
/**
 * @file writing-detail-modal.tsx
 * @description Modal xem chi tiết đề bài luyện viết (Preview Prompt, Email, Image, Rubric)
 *              và lựa chọn Presets thời gian trước khi vào Workspace trên Mobile.
 */

import { useState } from 'react'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  X,
  Clock,
  PenTool,
  Image as ImageIcon,
  Mail,
  Sparkles,
  HelpCircle,
  CheckCircle2,
  Play,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { WritingError } from '@/features/practice/components/writing.ui'
import { type WritingExercise, type TimeMode } from '@/features/practice/types/writing.practice'

interface WritingDetailModalProps {
  visible: boolean
  exercise: WritingExercise | null
  onClose: () => void
  onStart: (exercise: WritingExercise, timeLimitSeconds: number) => void
}

export function WritingDetailModal({
  visible,
  exercise,
  onClose,
  onStart,
}: WritingDetailModalProps) {
  const [selectedMode, setSelectedMode] = useState<TimeMode>('normal')

  const image = useWritingImage(
    exercise?.prompt_image_id || exercise?.media_id,
    visible,
  )
  if (!exercise) return null

  const timeConfigs = writingTimeOptions(
    exercise.exercise_type,
    exercise.estimated_minutes,
  )

  const selectedSeconds = timeConfigs[selectedMode] || timeConfigs.normal

  const imageUrl = image.data

  const incomingEmail = exercise.incoming_email

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <SafeAreaView className="flex-1 bg-surfaceSubtle">
        {/* Top Header */}
        <View className="px-5 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between shadow-xs">
          <View className="flex-1 pr-3">
            <Text
              className="text-base font-black text-textPrimary"
              numberOfLines={1}
            >
              {exercise.title_vi || exercise.title}
            </Text>
            <Text className="text-xs text-textTertiary font-medium">
              {exercise.exercise_type.replace(/_/g, ' ')} •{' '}
              {practiceDifficultyLabel(
                resolvePracticeDifficulty(
                  exercise.difficulty_level,
                  exercise.writing_level,
                  exercise.cefr_level,
                ),
                true,
              )}{' '}
              · {exercise.cefr_level || 'B1'}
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

        <ScrollView
          className="flex-1 px-4 py-4"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-10"
        >
          {/* Quick Metrics Bar */}
          <View className="flex-row items-center justify-between bg-surface rounded-2xl p-3.5 border border-border/80 mb-4 shadow-2xs">
            <View className="items-center flex-1">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Cấp độ
              </Text>
              <Text className="text-xs font-black text-orange-600 mt-0.5">
                {practiceDifficultyLabel(
                  resolvePracticeDifficulty(
                    exercise.difficulty_level,
                    exercise.writing_level,
                    exercise.cefr_level,
                  ),
                  true,
                )}{' '}
                · {exercise.cefr_level || 'B1'}
              </Text>
            </View>

            <View className="w-px h-6 bg-border/60" />

            <View className="items-center flex-1">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Số từ yêu cầu
              </Text>
              <Text className="text-xs font-black text-textPrimary mt-0.5">
                {exercise.min_words ?? 0} - {exercise.max_words || '∞'} từ
              </Text>
            </View>

            <View className="w-px h-6 bg-border/60" />

            <View className="items-center flex-1">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Thời gian chuẩn
              </Text>
              <Text className="text-xs font-black text-textPrimary mt-0.5">
                {Math.round(timeConfigs.normal / 60)} phút
              </Text>
            </View>
          </View>

          {!!image.isFetching && <ActivityIndicator />}
          {!!image.isError && (
            <WritingError
              message="Không tải được ảnh đề bài."
              onRetry={() => void image.refetch()}
            />
          )}
          {/* PART 1: IMAGE PREVIEW (IF AVAILABLE) */}
          {imageUrl ? (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
              <View className="flex-row items-center gap-1.5 mb-2.5">
                <ImageIcon size={14} color="#059669" />
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                  Hình ảnh đề bài
                </Text>
              </View>
              <View className="rounded-2xl overflow-hidden bg-black/5 aspect-4/3 items-center justify-center border border-border/50">
                <Image
                  source={{ uri: imageUrl }}
                  className="w-full h-full"
                  resizeMode="contain"
                />
              </View>
            </View>
          ) : null}

          {/* PART 2: INCOMING EMAIL BOX (IF AVAILABLE) */}
          {incomingEmail ? (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
              <View className="flex-row items-center gap-1.5 mb-2.5">
                <Mail size={14} color="#2563eb" />
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                  Email cần phản hồi
                </Text>
              </View>

              <View className="bg-blue-500/5 rounded-2xl p-3.5 border border-blue-500/20 gap-1.5">
                {incomingEmail.from ? (
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[11px] font-bold text-blue-950 w-12">
                      Từ:
                    </Text>
                    <Text className="text-xs font-medium text-textPrimary flex-1">
                      {incomingEmail.from}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.to ? (
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[11px] font-bold text-blue-950 w-12">
                      Đến:
                    </Text>
                    <Text className="text-xs font-medium text-textPrimary flex-1">
                      {incomingEmail.to}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.subject ? (
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[11px] font-bold text-blue-950 w-12">
                      Tiêu đề:
                    </Text>
                    <Text className="text-xs font-black text-blue-900 flex-1">
                      {incomingEmail.subject}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.body ? (
                  <View className="mt-2 pt-2 border-t border-blue-500/15">
                    <Text className="text-xs text-textSecondary leading-5 font-medium">
                      {incomingEmail.body}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          {/* PROMPT & CONTEXT SECTION */}
          <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
            <View className="flex-row items-center gap-1.5 mb-2">
              <PenTool size={14} color="#ea580c" />
              <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                Yêu Cầu Bài Viết
              </Text>
            </View>

            <Text className="text-sm font-bold text-textPrimary leading-5 mb-1.5">
              {exercise.prompt_vi || exercise.prompt_en || exercise.title}
            </Text>

            {!!exercise.prompt_en && exercise.prompt_vi ? (
              <Text className="text-xs text-textSecondary leading-4 italic mb-2">
                {exercise.prompt_en}
              </Text>
            ) : null}

            {/* Background context */}
            {exercise.background_context_vi || exercise.background_context ? (
              <View className="mt-2 p-3 bg-surfaceSubtle rounded-xl border border-border/60">
                <Text className="text-[11px] font-bold text-textPrimary mb-1">
                  Bối cảnh:
                </Text>
                <Text className="text-xs text-textSecondary leading-4">
                  {exercise.background_context_vi ||
                    exercise.background_context}
                </Text>
              </View>
            ) : null}
          </View>

          {/* TARGET KEYWORDS IF PART 1 OR KEYWORDS EXIST */}
          {!!exercise.keywords && exercise.keywords.length > 0 ? (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
              <View className="flex-row items-center gap-1.5 mb-2.5">
                <Sparkles size={14} color="#ea580c" />
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                  Từ Khóa Bắt Buộc Sử Dụng
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {exercise.keywords.map((kw, idx) => (
                  <View
                    key={idx}
                    className="bg-orange-500/10 px-3 py-1.5 rounded-xl border border-orange-500/30 flex-row items-center gap-1.5"
                  >
                    <CheckCircle2 size={13} color="#ea580c" />
                    <Text className="text-xs font-black text-orange-950">
                      {kw}
                    </Text>
                  </View>
                ))}
              </View>
              <Text className="text-[10px] text-textTertiary mt-2 font-medium">
                * Bạn cần lồng ghép chính xác các từ khóa này vào câu văn hoặc
                bài viết của mình.
              </Text>
            </View>
          ) : null}

          {/* DIRECTIONS & GUIDING QUESTIONS */}
          {((exercise.directions && exercise.directions.length > 0) ||
            (exercise.guiding_questions &&
              exercise.guiding_questions.length > 0)) && (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
              <View className="flex-row items-center gap-1.5 mb-2">
                <HelpCircle size={14} color={theme.colors.primary} />
                <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                  Hướng Dẫn Trả Lời
                </Text>
              </View>

              <View className="gap-2">
                {(exercise.directions_vi || exercise.directions || []).map(
                  (dir, idx) => (
                    <View key={idx} className="flex-row items-start gap-2">
                      <Text className="text-xs font-black text-primary">•</Text>
                      <Text className="text-xs text-textSecondary leading-4 flex-1">
                        {dir}
                      </Text>
                    </View>
                  ),
                )}

                {(
                  exercise.guiding_questions_vi ||
                  exercise.guiding_questions ||
                  []
                ).map((q, idx) => (
                  <View key={`q-${idx}`} className="flex-row items-start gap-2">
                    <Text className="text-xs font-black text-orange-600">
                      ?
                    </Text>
                    <Text className="text-xs text-textSecondary leading-4 flex-1">
                      {q}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* TIME MODE SELECTOR */}
          <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 shadow-xs">
            <View className="flex-row items-center gap-1.5 mb-3">
              <Clock size={14} color="#ea580c" />
              <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
                Chọn Chế Độ Thời Gian
              </Text>
            </View>

            <View className="gap-2.5">
              {/* Fast mode */}
              <TouchableOpacity
                onPress={() => setSelectedMode('fast')}
                className={`p-3 rounded-2xl border flex-row items-center justify-between ${
                  selectedMode === 'fast'
                    ? 'bg-orange-500/10 border-orange-500'
                    : 'bg-surfaceSubtle border-border/60'
                }`}
                activeOpacity={0.8}
              >
                <View>
                  <Text
                    className={`text-xs font-black ${
                      selectedMode === 'fast'
                        ? 'text-orange-950'
                        : 'text-textPrimary'
                    }`}
                  >
                    Nhanh ({Math.round(timeConfigs.fast / 60)} phút)
                  </Text>
                  <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                    Luyện tốc độ phản xạ & xử lý áp lực
                  </Text>
                </View>
                <View
                  className={`w-4 h-4 rounded-full border items-center justify-center ${
                    selectedMode === 'fast'
                      ? 'border-orange-600 bg-orange-600'
                      : 'border-border'
                  }`}
                >
                  {selectedMode === 'fast' ? (
                    <View className="w-1.5 h-1.5 rounded-full bg-white" />
                  ) : null}
                </View>
              </TouchableOpacity>

              {/* Normal mode */}
              <TouchableOpacity
                onPress={() => setSelectedMode('normal')}
                className={`p-3 rounded-2xl border flex-row items-center justify-between ${
                  selectedMode === 'normal'
                    ? 'bg-orange-500/10 border-orange-500'
                    : 'bg-surfaceSubtle border-border/60'
                }`}
                activeOpacity={0.8}
              >
                <View>
                  <Text
                    className={`text-xs font-black ${
                      selectedMode === 'normal'
                        ? 'text-orange-950'
                        : 'text-textPrimary'
                    }`}
                  >
                    Tiêu Chuẩn ({Math.round(timeConfigs.normal / 60)} phút)
                  </Text>
                  <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                    Thời gian chuẩn theo bài thi thật
                  </Text>
                </View>
                <View
                  className={`w-4 h-4 rounded-full border items-center justify-center ${
                    selectedMode === 'normal'
                      ? 'border-orange-600 bg-orange-600'
                      : 'border-border'
                  }`}
                >
                  {selectedMode === 'normal' ? (
                    <View className="w-1.5 h-1.5 rounded-full bg-white" />
                  ) : null}
                </View>
              </TouchableOpacity>

              {/* Slow mode */}
              <TouchableOpacity
                onPress={() => setSelectedMode('slow')}
                className={`p-3 rounded-2xl border flex-row items-center justify-between ${
                  selectedMode === 'slow'
                    ? 'bg-orange-500/10 border-orange-500'
                    : 'bg-surfaceSubtle border-border/60'
                }`}
                activeOpacity={0.8}
              >
                <View>
                  <Text
                    className={`text-xs font-black ${
                      selectedMode === 'slow'
                        ? 'text-orange-950'
                        : 'text-textPrimary'
                    }`}
                  >
                    Chậm ({Math.round(timeConfigs.slow / 60)} phút)
                  </Text>
                  <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                    Tập trung trau chuốt cấu trúc ngữ pháp & từ vựng
                  </Text>
                </View>
                <View
                  className={`w-4 h-4 rounded-full border items-center justify-center ${
                    selectedMode === 'slow'
                      ? 'border-orange-600 bg-orange-600'
                      : 'border-border'
                  }`}
                >
                  {selectedMode === 'slow' ? (
                    <View className="w-1.5 h-1.5 rounded-full bg-white" />
                  ) : null}
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>

        {/* Start Practice Bottom Bar */}
        <View className="p-4 bg-surface border-t border-border/80 shadow-md">
          <TouchableOpacity
            onPress={() => {
              onStart(exercise, selectedSeconds)
            }}
            className="w-full py-4 rounded-2xl bg-orange-600 flex-row items-center justify-center gap-2 shadow-sm"
            activeOpacity={0.85}
          >
            <Play size={16} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-black text-white uppercase tracking-wider">
              Bắt Đầu Viết ({Math.round(selectedSeconds / 60)} Phút)
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  )
}
