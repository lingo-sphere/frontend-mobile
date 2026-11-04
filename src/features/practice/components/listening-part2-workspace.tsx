/**
 * @file listening-part2-workspace.tsx
 * @description Workspace làm bài TOEIC Part 2 - Question & Response (Hỏi & Đáp):
 * - Định dạng chuẩn 3 đáp án (A, B, C)
 * - Badge phân loại câu hỏi (WH, YES/NO, CHOICE, TAG, REQUEST)
 * - Trình phát âm thanh: Chỉnh tốc độ 0.8x / 1.0x / 1.2x, tua lùi 5s
 * - Hiển thị Transcript song ngữ & Phân tích bẫy nghe (Distractor Analysis)
 */

import { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Lightbulb,
  MessageSquare,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { Part2Item } from '@/features/practice/types/listening-practice'

interface ListeningPart2WorkspaceProps {
  exercise: Part2Item
  onBack: () => void
  onNext?: () => void
}

export function ListeningPart2Workspace({
  exercise,
  onBack,
  onNext,
}: ListeningPart2WorkspaceProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [hasAnswered, setHasAnswered] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<number>(1.0)
  const [showExplanation, setShowExplanation] = useState(true)

  const resolvedAudioUrl = useMemo(() => {
    return resolveMediaUrl(exercise.audio_url)
  }, [exercise])

  const player = useAudioPlayer(resolvedAudioUrl || null)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    return () => {
      try {
        if (playerStatus.playing) player.pause()
      } catch {}
    }
  }, [player, playerStatus])

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate)
    try {
      if (player && typeof (player as any).setPlaybackRate === 'function') {
        ;(player as any).setPlaybackRate(rate)
      }
    } catch {}
  }

  const togglePlayback = () => {
    if (!resolvedAudioUrl) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const replayFiveSeconds = () => {
    if (!player) return
    const newPos = Math.max(0, playerStatus.currentTime - 5)
    player.seekTo(newPos)
    player.play()
  }

  // Format TOEIC Part 2: Chỉ có 3 lựa chọn (A, B, C)
  const options = useMemo(() => {
    if (exercise.options && exercise.options.length > 0) {
      return exercise.options.slice(0, 3)
    }
    return [
      { key: 'A', text: 'Response A', is_correct: exercise.correct_answer === 'A' },
      { key: 'B', text: 'Response B', is_correct: exercise.correct_answer === 'B' },
      { key: 'C', text: 'Response C', is_correct: exercise.correct_answer === 'C' },
    ]
  }, [exercise])

  const correctOptionKey = useMemo(() => {
    const found = options.find((opt) => opt.is_correct)
    return (found?.key || exercise.correct_answer || 'A').toUpperCase()
  }, [options, exercise])

  const handleSubmit = () => {
    if (!selectedOption || hasAnswered) return
    setHasAnswered(true)
  }

  const handleReset = () => {
    setSelectedOption(null)
    setHasAnswered(false)
  }

  const isUserCorrect = selectedOption?.toUpperCase() === correctOptionKey

  const formatSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = Math.floor(totalSecs % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const getQuestionTypeLabel = (type?: string) => {
    switch (type) {
      case 'WH':
        return 'Câu hỏi lấy thông tin (WH-Question)'
      case 'YES_NO':
        return 'Câu hỏi Yes/No'
      case 'CHOICE':
        return 'Câu hỏi lựa chọn (Or)'
      case 'TAG':
        return 'Câu hỏi đuôi (Tag Question)'
      case 'REQUEST':
        return 'Lời yêu cầu / Đề nghị'
      default:
        return type || 'Hỏi & Đáp'
    }
  }

  return (
    <View className="flex-1 bg-background">
      {/* Header bar */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={onBack}
          className="flex-row items-center gap-1.5 py-1"
          activeOpacity={0.7}
        >
          <ArrowLeft size={16} color={theme.colors.textPrimary} />
          <Text className="text-xs font-bold text-textPrimary">Danh sách</Text>
        </TouchableOpacity>

        <View className="flex-row items-center gap-1.5">
          <View className="bg-emerald-500/10 px-2.5 py-1 rounded-xl border border-emerald-500/20">
            <Text className="text-[10px] font-black text-emerald-600 uppercase">
              TOEIC Part 2
            </Text>
          </View>
          <View className="bg-surfaceSubtle px-2 py-1 rounded-xl border border-border/60">
            <Text className="text-[10px] font-bold text-textTertiary">
              {exercise.cefr_level || 'A2-B1'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-24"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Thẻ Loại Câu Hỏi & Bối Cảnh (Context & Question Type) */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <View className="flex-row items-center gap-1.5">
              <MessageSquare size={16} color={theme.colors.primary} />
              <Text className="text-xs font-black text-textPrimary">
                {getQuestionTypeLabel(exercise.question_type)}
              </Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {exercise.difficulty_level || 'MEDIUM'}
              </Text>
            </View>
          </View>

          <Text className="text-sm font-bold text-textSecondary leading-5">
            Lắng nghe câu hỏi/phát biểu và chọn câu phản hồi hợp lý nhất trong 3 đáp án (A, B, C).
          </Text>

          {/* Transcript câu hỏi chỉ hiển thị sau khi trả lời */}
          {hasAnswered && exercise.transcript ? (
            <View className="mt-3 pt-3 border-t border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                Transcript Câu Hỏi:
              </Text>
              <Text className="text-sm font-black text-textPrimary leading-6">
                "{exercise.transcript}"
              </Text>
              {exercise.transcript_vi ? (
                <Text className="text-xs text-textSecondary leading-5 mt-1">
                  ({exercise.transcript_vi})
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {/* 2. Trình Phát Âm Thanh (Audio Player Panel) */}
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5">
              <Volume2 size={16} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-textPrimary">Audio Câu Hỏi & 3 Đáp Án</Text>
            </View>
            <Text className="text-[11px] font-semibold text-textTertiary">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (exercise.audio_duration_seconds || exercise.duration_seconds || 20))}
            </Text>
          </View>

          {/* Thanh Tiến Trình */}
          <View className="h-1.5 bg-surfaceSubtle rounded-full overflow-hidden mb-3.5 border border-border/40">
            <View
              className="h-full bg-primary rounded-full"
              style={{
                width: `${
                  playerStatus.duration > 0
                    ? Math.min(100, (playerStatus.currentTime / playerStatus.duration) * 100)
                    : 0
                }%`,
              }}
            />
          </View>

          {/* Nút điều khiển & Tốc độ phát */}
          <View className="flex-row items-center justify-between">
            {/* Bộ chọn tốc độ */}
            <View className="flex-row gap-1">
              {[0.8, 1.0, 1.2].map((rate) => {
                const isSelected = playbackRate === rate
                return (
                  <TouchableOpacity
                    key={rate}
                    className={`px-2 py-1 rounded-lg border ${
                      isSelected
                        ? 'bg-primary border-primary'
                        : 'bg-surfaceSubtle border-border/60'
                    }`}
                    onPress={() => handleRateChange(rate)}
                    activeOpacity={0.8}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        isSelected ? 'text-white' : 'text-textTertiary'
                      }`}
                    >
                      {rate}x
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>

            {/* Nút Play / Pause & Tua 5s */}
            <View className="flex-row items-center gap-2.5">
              <TouchableOpacity
                className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl bg-surfaceSubtle border border-border/60"
                onPress={replayFiveSeconds}
                activeOpacity={0.8}
              >
                <RotateCcw size={13} color={theme.colors.textPrimary} />
                <Text className="text-[11px] font-bold text-textPrimary">-5s</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-11 h-11 rounded-2xl bg-primary items-center justify-center shadow-xs"
                onPress={togglePlayback}
                activeOpacity={0.85}
              >
                {playerStatus.playing ? (
                  <Pause size={18} color="#ffffff" />
                ) : (
                  <Play size={18} color="#ffffff" className="ml-0.5" />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3. Ba Lựa Chọn Trắc Nghiệm (A, B, C) */}
        <View className="mb-4">
          <Text className="text-xs font-black text-textPrimary mb-2.5 uppercase tracking-wide">
            Chọn câu trả lời phù hợp nhất (A, B, hoặc C):
          </Text>

          <View className="gap-2.5">
            {options.map((opt) => {
              const key = opt.key.toUpperCase()
              const isSelected = selectedOption === key
              const isCorrectOption = key === correctOptionKey

              let borderStyle = 'border-border/80 bg-surface'
              let badgeStyle = 'bg-surfaceSubtle text-textSecondary'

              if (!hasAnswered) {
                if (isSelected) {
                  borderStyle = 'border-primary bg-primary/10 shadow-xs'
                  badgeStyle = 'bg-primary text-white'
                }
              } else {
                if (isCorrectOption) {
                  borderStyle = 'border-emerald-500 bg-emerald-500/10 shadow-xs'
                  badgeStyle = 'bg-emerald-600 text-white'
                } else if (isSelected && !isCorrectOption) {
                  borderStyle = 'border-rose-500 bg-rose-500/10 shadow-xs'
                  badgeStyle = 'bg-rose-600 text-white'
                } else {
                  borderStyle = 'border-border/40 bg-surfaceSubtle/50 opacity-60'
                }
              }

              return (
                <TouchableOpacity
                  key={opt.key}
                  disabled={hasAnswered}
                  className={`p-3.5 rounded-2xl border ${borderStyle} flex-row items-center justify-between`}
                  onPress={() => setSelectedOption(key)}
                  activeOpacity={0.8}
                >
                  <View className="flex-row items-center gap-3 flex-1 mr-2">
                    <View className={`w-8 h-8 rounded-xl items-center justify-center ${badgeStyle}`}>
                      <Text className="text-xs font-black">{opt.key}</Text>
                    </View>

                    <View className="flex-1">
                      {hasAnswered ? (
                        <>
                          <Text className="text-xs font-bold text-textPrimary leading-5">
                            {opt.text}
                          </Text>
                          {opt.text_vi ? (
                            <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                              {opt.text_vi}
                            </Text>
                          ) : null}
                        </>
                      ) : (
                        <Text className="text-xs font-semibold text-textSecondary">
                          Lựa chọn ({opt.key})
                        </Text>
                      )}
                    </View>
                  </View>

                  {hasAnswered && (
                    <View>
                      {isCorrectOption ? (
                        <CheckCircle2 size={18} color="#10b981" />
                      ) : isSelected ? (
                        <XCircle size={18} color="#f43f5e" />
                      ) : null}
                    </View>
                  )}
                </TouchableOpacity>
              )
            })}
          </View>
        </View>

        {/* 4. Giải Thích Chi Tiết & Bẫy Part 2 */}
        {hasAnswered && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-2">
                {isUserCorrect ? (
                  <CheckCircle2 size={20} color="#10b981" />
                ) : (
                  <AlertCircle size={20} color="#f43f5e" />
                )}
                <Text
                  className={`text-sm font-black ${
                    isUserCorrect ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {isUserCorrect ? 'Chính xác! Đáp án đúng là (' + correctOptionKey + ')' : 'Chưa chính xác! Đáp án đúng là (' + correctOptionKey + ')'}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setShowExplanation(!showExplanation)}
                className="flex-row items-center gap-1"
              >
                <Text className="text-[11px] font-bold text-primary">
                  {showExplanation ? 'Ẩn giải thích' : 'Xem giải thích'}
                </Text>
                {showExplanation ? (
                  <ChevronUp size={13} color={theme.colors.primary} />
                ) : (
                  <ChevronDown size={13} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            </View>

            {showExplanation && (
              <View className="gap-2.5 pt-2 border-t border-border/60">
                {exercise.explanation_vi || exercise.explanation ? (
                  <View className="bg-purple-500/10 p-3.5 rounded-2xl border border-purple-500/20">
                    <Text className="text-[10px] font-bold text-purple-900 uppercase mb-1">
                      Phân tích đáp án:
                    </Text>
                    <Text className="text-xs text-purple-950 leading-5">
                      {exercise.explanation_vi || exercise.explanation}
                    </Text>
                  </View>
                ) : null}

                {/* Phân tích bẫy nghe Part 2 */}
                <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
                  <View className="flex-row items-center gap-1 mb-1">
                    <Lightbulb size={13} color="#f59e0b" />
                    <Text className="text-[10px] font-bold text-textTertiary uppercase">
                      Bí kíp tránh bẫy Part 2:
                    </Text>
                  </View>
                  <Text className="text-[11px] text-textSecondary leading-4">
                    • Bẫy từ đồng âm / lặp từ: Đáp án có từ phát âm giống hệt từ trong câu hỏi thường là bẫy sai (Distractor trap).
                  </Text>
                  <Text className="text-[11px] text-textSecondary leading-4 mt-1">
                    • Câu hỏi WH (Where, When, Who, Why) tuyệt đối KHÔNG trả lời bằng Yes hoặc No.
                  </Text>
                </View>
              </View>
            )}

            {/* Nút Làm lại hoặc Sang câu tiếp theo */}
            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-3 rounded-2xl border border-border/80 gap-1.5"
                onPress={handleReset}
                activeOpacity={0.8}
              >
                <RotateCcw size={14} color={theme.colors.textSecondary} />
                <Text className="text-xs font-bold text-textSecondary">Làm Lại</Text>
              </TouchableOpacity>

              {onNext && (
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-primary py-3 rounded-2xl shadow-sm gap-1.5"
                  onPress={onNext}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-bold text-primaryForeground">Câu Tiếp Theo</Text>
                  <Play size={12} color="#ffffff" fill="#ffffff" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* 5. Nút Kiểm Tra Đáp Án */}
        {!hasAnswered && (
          <TouchableOpacity
            className={`bg-primary py-3.5 rounded-2xl items-center justify-center shadow-sm ${
              !selectedOption ? 'opacity-40' : ''
            }`}
            onPress={handleSubmit}
            disabled={!selectedOption}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
              Kiểm Tra Đáp Án
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  )
}

