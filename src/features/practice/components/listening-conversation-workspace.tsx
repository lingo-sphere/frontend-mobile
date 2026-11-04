/**
 * @file listening-conversation-workspace.tsx
 * @description Workspace làm bài TOEIC Part 3 (Hội thoại ngắn) & Part 4 (Bài nói ngắn) trên Mobile:
 * - Chùm 3 câu hỏi trắc nghiệm liên hoàn (Questions 1, 2, 3)
 * - Trình phát âm thanh đoạn thoại dài: Đổi tốc độ 0.8x / 1.0x / 1.2x, tua lùi 5s
 * - Kiểm tra đáp án cả chùm 3 câu kèm tô màu trực quan
 * - Transcript phân vai người nói song ngữ Anh - Việt & Giải thích bằng chứng từng câu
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
  CheckCircle2,
  XCircle,
  Users,
  Mic,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type {
  Part3Item,
  Part4Item,
  Part3Question,
  Part4Question,
} from '@/features/practice/types/listening-practice'

interface ListeningConversationWorkspaceProps {
  exercise: Part3Item | Part4Item | any
  isPart4?: boolean
  onBack: () => void
  onNext?: () => void
}

export function ListeningConversationWorkspace({
  exercise,
  isPart4 = false,
  onBack,
  onNext,
}: ListeningConversationWorkspaceProps) {
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [hasAnswered, setHasAnswered] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<number>(1.0)
  const [showTranscript, setShowTranscript] = useState(false)

  const questions: Array<Part3Question | Part4Question> = useMemo(() => {
    return exercise.questions || []
  }, [exercise])

  const resolvedAudioUrl = useMemo(() => {
    return resolveMediaUrl(exercise.audio_url || exercise.media_id)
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

  const handleSelectAnswer = (qIndex: number, key: string) => {
    if (hasAnswered) return
    setAnswers((prev) => ({ ...prev, [qIndex]: key }))
  }

  // Tính số câu đúng
  const correctCount = useMemo(() => {
    let count = 0
    questions.forEach((q) => {
      const userAns = answers[q.question_index]
      if (userAns && userAns.toUpperCase() === q.correct_answer.toUpperCase()) {
        count += 1
      }
    })
    return count
  }, [questions, answers])

  const allAnswered = questions.length > 0 && questions.every((q) => answers[q.question_index])

  const handleSubmit = () => {
    if (!allAnswered || hasAnswered) return
    setHasAnswered(true)
    setShowTranscript(true)
  }

  const handleReset = () => {
    setAnswers({})
    setHasAnswered(false)
    setShowTranscript(false)
  }

  const formatSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = Math.floor(totalSecs % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const scorePercent = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0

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
          <View className={`${isPart4 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-purple-500/10 border-purple-500/20'} px-2.5 py-1 rounded-xl border`}>
            <Text className={`text-[10px] font-black uppercase ${isPart4 ? 'text-amber-700' : 'text-purple-700'}`}>
              TOEIC {isPart4 ? 'Part 4' : 'Part 3'} • {questions.length} Câu
            </Text>
          </View>
          <View className="bg-surfaceSubtle px-2 py-1 rounded-xl border border-border/60">
            <Text className="text-[10px] font-bold text-textTertiary">
              {exercise.cefr_level || 'B1-B2'}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-24"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Thông Tin Bối Cảnh & Đoạn Audio (Sticky Audio Card) */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              {isPart4 ? (
                <Mic size={16} color="#d97706" />
              ) : (
                <Users size={16} color="#9333ea" />
              )}
              <Text className="text-xs font-black text-textPrimary">
                {isPart4
                  ? exercise.talk_type || 'Short Talk (Bài nói ngắn)'
                  : exercise.conversation_type || 'Short Conversation (Hội thoại ngắn)'}
              </Text>
            </View>
            <Text className="text-[11px] font-bold text-textTertiary">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (exercise.duration_seconds || 45))}
            </Text>
          </View>

          <Text className="text-sm font-black text-textPrimary mb-1 leading-5">
            {exercise.title_vi || exercise.title}
          </Text>
          <Text className="text-xs text-textSecondary mb-3">
            Đọc lướt 3 câu hỏi bên dưới và lắng nghe đoạn audio để chọn câu trả lời đúng nhất.
          </Text>

          {/* Thanh Tiến Trình Audio */}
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

          {/* Nút điều khiển audio & tốc độ phát */}
          <View className="flex-row items-center justify-between">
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

        {/* 2. Kết Quả Tổng Kết (Hiển thị sau khi nộp bài) */}
        {hasAnswered && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-base font-black text-textPrimary mb-0.5">
                  Kết Quả Làm Bài
                </Text>
                <Text className="text-xs text-textSecondary font-semibold">
                  Đúng {correctCount}/{questions.length} câu hỏi trắc nghiệm
                </Text>
              </View>

              <View className="items-center bg-primary/10 px-4 py-2 rounded-2xl border border-primary/20">
                <Text className="text-2xl font-black text-primary">{scorePercent}%</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase">Độ chính xác</Text>
              </View>
            </View>
          </View>
        )}

        {/* 3. Chùm 3 Câu Hỏi Trắc Nghiệm */}
        <View className="gap-4 mb-4">
          {questions.map((q, idx) => {
            const userAns = answers[q.question_index]
            const isCorrect = userAns?.toUpperCase() === q.correct_answer.toUpperCase()

            return (
              <View
                key={idx}
                className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs"
              >
                {/* Tiêu đề câu hỏi */}
                <View className="flex-row items-start justify-between mb-3">
                  <View className="flex-row items-start gap-2.5 flex-1 mr-2">
                    <View className="w-6 h-6 rounded-lg bg-surfaceSubtle items-center justify-center shrink-0 border border-border/60">
                      <Text className="text-xs font-black text-textPrimary">{idx + 1}</Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-black text-textPrimary leading-5">
                        {q.question_text}
                      </Text>
                      {q.question_text_vi ? (
                        <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                          {q.question_text_vi}
                        </Text>
                      ) : null}
                    </View>
                  </View>

                  {/* Badge đúng/sai sau khi nộp bài */}
                  {hasAnswered && (
                    <View>
                      {isCorrect ? (
                        <CheckCircle2 size={18} color="#10b981" />
                      ) : (
                        <XCircle size={18} color="#f43f5e" />
                      )}
                    </View>
                  )}
                </View>

                {/* 4 Lựa chọn A, B, C, D */}
                <View className="gap-2">
                  {q.options.map((opt) => {
                    const key = opt.key.toUpperCase()
                    const isSelected = userAns === key
                    const isCorrectOpt = key === q.correct_answer.toUpperCase()

                    let borderStyle = 'border-border/70 bg-surface'
                    let badgeStyle = 'bg-surfaceSubtle text-textSecondary'

                    if (!hasAnswered) {
                      if (isSelected) {
                        borderStyle = 'border-primary bg-primary/10 shadow-xs'
                        badgeStyle = 'bg-primary text-white'
                      }
                    } else {
                      if (isCorrectOpt) {
                        borderStyle = 'border-emerald-500 bg-emerald-500/10'
                        badgeStyle = 'bg-emerald-600 text-white'
                      } else if (isSelected && !isCorrectOpt) {
                        borderStyle = 'border-rose-500 bg-rose-500/10'
                        badgeStyle = 'bg-rose-600 text-white'
                      } else {
                        borderStyle = 'border-border/40 opacity-50'
                      }
                    }

                    return (
                      <TouchableOpacity
                        key={opt.key}
                        disabled={hasAnswered}
                        className={`p-3 rounded-2xl border ${borderStyle} flex-row items-center gap-2.5`}
                        onPress={() => handleSelectAnswer(q.question_index, key)}
                        activeOpacity={0.8}
                      >
                        <View className={`w-6 h-6 rounded-lg items-center justify-center ${badgeStyle}`}>
                          <Text className="text-[11px] font-black">{opt.key}</Text>
                        </View>
                        <Text className="text-xs font-semibold text-textPrimary flex-1 leading-5">
                          {opt.text}
                        </Text>
                      </TouchableOpacity>
                    )
                  })}
                </View>

                {/* Giải thích câu hỏi */}
                {hasAnswered && (q.explanation_vi || q.explanation) && (
                  <View className="mt-3 pt-3 border-t border-border/60">
                    <Text className="text-[10px] font-bold text-purple-900 uppercase mb-1">
                      Bằng chứng & Giải thích:
                    </Text>
                    <Text className="text-xs text-textSecondary leading-5">
                      {q.explanation_vi || q.explanation}
                    </Text>
                  </View>
                )}
              </View>
            )
          })}
        </View>

        {/* 4. Transcript Toàn Bài Nghe Song Ngữ (Hiện sau khi nộp bài) */}
        {hasAnswered && exercise.transcript && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
            <TouchableOpacity
              onPress={() => setShowTranscript(!showTranscript)}
              className="flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={16} color={theme.colors.ai} />
                <Text className="text-sm font-black text-textPrimary">
                  Bản Ghi Toàn Bộ Bài Nghe (Transcript)
                </Text>
              </View>
              {showTranscript ? (
                <ChevronUp size={16} color={theme.colors.textSecondary} />
              ) : (
                <ChevronDown size={16} color={theme.colors.textSecondary} />
              )}
            </TouchableOpacity>

            {showTranscript && (
              <View className="mt-3 pt-3 border-t border-border/60 gap-3">
                <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
                  <Text className="text-xs text-textPrimary leading-6 whitespace-pre-line font-medium">
                    {exercise.transcript}
                  </Text>
                </View>

                {exercise.transcript_vi && (
                  <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
                    <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                      Bản dịch tiếng Việt:
                    </Text>
                    <Text className="text-xs text-textSecondary leading-5 whitespace-pre-line">
                      {exercise.transcript_vi}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {/* Các nút hành động */}
            <View className="flex-row gap-2.5 mt-4">
              <TouchableOpacity
                className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-3 rounded-2xl border border-border/80 gap-1.5"
                onPress={handleReset}
                activeOpacity={0.8}
              >
                <RotateCcw size={14} color={theme.colors.textSecondary} />
                <Text className="text-xs font-bold text-textSecondary">Luyện Lại</Text>
              </TouchableOpacity>

              {onNext && (
                <TouchableOpacity
                  className="flex-1 flex-row items-center justify-center bg-primary py-3 rounded-2xl shadow-sm gap-1.5"
                  onPress={onNext}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-bold text-primaryForeground">Bài Tiếp Theo</Text>
                  <Play size={12} color="#ffffff" fill="#ffffff" />
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* 5. Nút Nộp Bài (Chỉ bật khi đã chọn đủ 3 câu) */}
        {!hasAnswered && (
          <TouchableOpacity
            className={`bg-primary py-3.5 rounded-2xl items-center justify-center shadow-sm ${
              !allAnswered ? 'opacity-40' : ''
            }`}
            onPress={handleSubmit}
            disabled={!allAnswered}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
              {allAnswered
                ? `Nộp bài & Chấm điểm (${questions.length} câu)`
                : `Hãy trả lời đủ ${questions.length} câu hỏi để nộp bài`}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  )
}

