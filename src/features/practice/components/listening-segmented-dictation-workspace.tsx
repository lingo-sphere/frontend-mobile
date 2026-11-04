// Không gian luyện nghe chép chính tả phân đoạn thông minh (Segmented Dictation Workspace)
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Repeat,
  Volume2,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type {
  DictationItem,
  DictationSegment,
  ListeningAttempt,
  SegmentAnswer,
} from '@/features/practice/types/listening-practice'
import { listeningPracticeService } from '@/features/practice/services/listening-practice.service'

interface ListeningSegmentedDictationWorkspaceProps {
  item: DictationItem | any
  onBack: () => void
  onFinish: (attempt: ListeningAttempt) => void
}

interface WordDiffItem {
  word: string
  status: 'correct' | 'wrong' | 'missing'
  correctWord?: string
}

export function ListeningSegmentedDictationWorkspace({
  item,
  onBack,
  onFinish,
}: ListeningSegmentedDictationWorkspaceProps) {
  // Chuẩn bị danh sách segments
  const segments: DictationSegment[] = React.useMemo(() => {
    if (item.segments && item.segments.length > 0) {
      return item.segments
    }

    // Tách transcript thành các câu nếu chưa có segments
    const rawText = item.transcript || item.description || ''
    const sentences = rawText
      .split(/(?<=[.?!])\s+/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 0)

    if (sentences.length === 0) {
      return [
        {
          segment_index: 0,
          start_time: 0,
          end_time: item.duration_seconds || 30,
          duration_seconds: item.duration_seconds || 30,
          text: rawText || 'Listen carefully and transcribe the audio.',
          text_vi: item.transcript_vi || item.description_vi,
        },
      ]
    }

    const durationPerSentence = Math.max(
      4,
      Math.floor((item.duration_seconds || 30) / sentences.length)
    )

    return sentences.map((sent: string, idx: number) => ({
      segment_index: idx,
      start_time: idx * durationPerSentence,
      end_time: (idx + 1) * durationPerSentence,
      duration_seconds: durationPerSentence,
      text: sent,
      text_vi: undefined,
    }))
  }, [item])

  const [activeSegmentIndex, setActiveSegmentIndex] = useState(0)
  const currentSegment = segments[activeSegmentIndex] || segments[0]

  // Trạng thái nhập câu theo từng segment
  const [inputs, setInputs] = useState<Record<number, string>>({})
  const [hintsUsed, setHintsUsed] = useState<Record<number, number>>({})
  const [checkedResults, setCheckedResults] = useState<
    Record<
      number,
      {
        isChecked: boolean
        accuracy: number
        diffs: WordDiffItem[]
      }
    >
  >({})

  // Audio Speed & Loop
  const [speed, setSpeed] = useState<0.8 | 1.0 | 1.2>(1.0)
  const [isLoopingSegment, setIsLoopingSegment] = useState(false)
  const [totalReplays, setTotalReplays] = useState(0)
  const startTimeRef = useRef<number>(Date.now())
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Khởi tạo Audio Player
  const audioSource = item.audio_url || item.media_id ? resolveMediaUrl(item.audio_url || item.media_id) : null
  const player = useAudioPlayer(audioSource)
  const playerStatus = useAudioPlayerStatus(player)

  // Quản lý loop segment
  useEffect(() => {
    if (isLoopingSegment && currentSegment) {
      const currentPos = playerStatus.currentTime || 0
      if (currentPos >= currentSegment.end_time) {
        player.seekTo(currentSegment.start_time)
        if (!playerStatus.playing) {
          player.play()
        }
      }
    }
  }, [playerStatus.currentTime, isLoopingSegment, currentSegment])

  const togglePlayback = () => {
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  const handleSpeedChange = (newSpeed: 0.8 | 1.0 | 1.2) => {
    setSpeed(newSpeed)
    if (player.setPlaybackRate) {
      player.setPlaybackRate(newSpeed)
    }
  }

  const handleJumpToSegment = (index: number) => {
    if (index < 0 || index >= segments.length) return
    setActiveSegmentIndex(index)
    const seg = segments[index]
    if (seg && seg.start_time !== undefined) {
      player.seekTo(seg.start_time)
      player.play()
    }
  }

  const replayCurrentSegment = () => {
    setTotalReplays((prev) => prev + 1)
    if (currentSegment && currentSegment.start_time !== undefined) {
      player.seekTo(currentSegment.start_time)
    } else {
      player.seekTo(Math.max(0, (playerStatus.currentTime || 0) - 5))
    }
    player.play()
  }

  // Thuật toán so sánh từng từ (Word Diff)
  const computeWordDiff = (userStr: string, targetStr: string): { diffs: WordDiffItem[]; accuracy: number } => {
    const cleanWords = (s: string) =>
      s
        .replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, '')
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 0)

    const userWords = cleanWords(userStr)
    const targetWords = cleanWords(targetStr)

    const diffs: WordDiffItem[] = []
    let correctCount = 0

    const maxLen = Math.max(userWords.length, targetWords.length)
    for (let i = 0; i < maxLen; i++) {
      const uWord = userWords[i]
      const tWord = targetWords[i]

      if (uWord && tWord) {
        if (uWord === tWord) {
          diffs.push({ word: uWord, status: 'correct' })
          correctCount++
        } else {
          diffs.push({ word: uWord, status: 'wrong', correctWord: tWord })
        }
      } else if (tWord && !uWord) {
        diffs.push({ word: tWord, status: 'missing' })
      } else if (uWord && !tWord) {
        diffs.push({ word: uWord, status: 'wrong' })
      }
    }

    const accuracy = targetWords.length > 0 ? Math.round((correctCount / targetWords.length) * 100) : 0
    return { diffs, accuracy }
  }

  const handleCheckSegment = () => {
    const userText = inputs[activeSegmentIndex] || ''
    const { diffs, accuracy } = computeWordDiff(userText, currentSegment.text)
    setCheckedResults((prev) => ({
      ...prev,
      [activeSegmentIndex]: {
        isChecked: true,
        accuracy,
        diffs,
      },
    }))
  }

  const handleHint = () => {
    const currentHints = hintsUsed[activeSegmentIndex] || 0
    setHintsUsed((prev) => ({
      ...prev,
      [activeSegmentIndex]: currentHints + 1,
    }))
  }

  // Lấy chuỗi gợi ý chữ cái đầu của câu
  const getHintString = () => {
    const words = currentSegment.text.split(/\s+/)
    const count = hintsUsed[activeSegmentIndex] || 0
    if (count === 0) return ''
    return words
      .map((w) => {
        const lettersToReveal = Math.min(w.length, count)
        return w.slice(0, lettersToReveal) + '_'.repeat(Math.max(0, w.length - lettersToReveal))
      })
      .join(' ')
  }

  const handleFinishAll = async () => {
    setIsSubmitting(true)
    const totalTimeSeconds = Math.round((Date.now() - startTimeRef.current) / 1000)
    let totalHints = 0
    Object.values(hintsUsed).forEach((h) => (totalHints += h))

    // Tổng hợp điểm số cho từng segment
    const segmentAnswers: SegmentAnswer[] = segments.map((seg, idx) => {
      const uText = inputs[idx] || ''
      const check = checkedResults[idx] || computeWordDiff(uText, seg.text)
      return {
        segmentId: seg._id || `seg_${idx}`,
        segmentIndex: idx,
        userInput: uText,
        correctText: seg.text,
        textVi: seg.text_vi,
        accuracy: check.accuracy,
        timeSpentSeconds: Math.round(totalTimeSeconds / segments.length),
        replayCount: 0,
      }
    })

    const avgAccuracy = Math.round(
      segmentAnswers.reduce((acc, s) => acc + (s.accuracy || 0), 0) / segments.length
    )

    const attempt: ListeningAttempt = {
      id: `attempt_${Date.now()}`,
      exerciseId: item._id,
      title: item.title || 'Dictation Practice',
      status: 'COMPLETED',
      currentSegmentIndex: segments.length - 1,
      currentTime: playerStatus.currentTime || 0,
      startedAt: new Date(startTimeRef.current).toISOString(),
      completedAt: new Date().toISOString(),
      segmentAnswers,
      totalHintsUsed: totalHints,
      totalReplays,
      totalTimeSeconds,
      accuracy: avgAccuracy,
      aiAnalysis: {
        overallScore: avgAccuracy,
        accuracy: avgAccuracy,
        suggestions: [
          avgAccuracy >= 80
            ? 'Khả năng phân biệt âm và ngữ cảnh của bạn rất tốt! Hãy thử sức với tốc độ 1.2x để nâng cao phản xạ.'
            : 'Hãy chú ý hơn đến các âm đuôi (-ed, -s) và các từ nối âm thường bị lướt qua khi nói nhanh.',
        ],
        weakAreas:
          avgAccuracy >= 80
            ? ['Ngữ điệu tự nhiên', 'Tốc độ nghe nhanh 1.2x']
            : ['Âm đuôi phụ âm', 'Nối từ trong câu', 'Từ vựng ngắn (in, on, at, the)'],
        mistakes: [],
      },
    }

    try {
      await listeningPracticeService.submitListeningAttempt({
        exercise_id: item._id,
        accuracy: avgAccuracy,
        answers: inputs,
        time_spent_seconds: totalTimeSeconds,
      })
    } catch {
      // Continue to display result modal
    }

    setIsSubmitting(false)
    onFinish(attempt)
  }

  const currentResult = checkedResults[activeSegmentIndex]
  const currentHintText = getHintString()
  const formatSeconds = (sec: number) => {
    const s = Math.round(sec || 0)
    const m = Math.floor(s / 60)
    const rem = s % 60
    return `${m}:${rem.toString().padStart(2, '0')}`
  }

  return (
    <View className="flex-1 bg-surfaceSubtle">
      {/* Top Bar */}
      <View className="px-5 py-3.5 bg-surface border-b border-border/80 flex-row items-center justify-between shadow-sm">
        <TouchableOpacity
          onPress={onBack}
          className="flex-row items-center gap-1.5 py-1 px-2.5 -ml-2 rounded-xl active:bg-surfaceSubtle"
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
          <Text className="text-xs font-bold text-textPrimary">Thoát</Text>
        </TouchableOpacity>

        <View className="items-center">
          <Text className="text-xs font-black text-textPrimary">Chép Chính Tả Phân Đoạn</Text>
          <Text className="text-[10px] text-textTertiary font-semibold" numberOfLines={1}>
            {item.title}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleFinishAll}
          disabled={isSubmitting}
          className="bg-primary/10 border border-primary/30 px-3 py-1.5 rounded-xl flex-row items-center gap-1"
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color={theme.colors.primary} />
          ) : (
            <>
              <Check size={14} color={theme.colors.primary} />
              <Text className="text-xs font-black text-primary">Nộp bài</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        {/* Segment Progress Pills */}
        <View className="mb-4 bg-surface p-3 rounded-2xl border border-border/80 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-black text-textPrimary">
              Phân đoạn {activeSegmentIndex + 1} / {segments.length}
            </Text>
            <Text className="text-[10px] font-bold text-textTertiary">
              {Object.keys(checkedResults).length} / {segments.length} câu đã kiểm tra
            </Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-1.5">
            {segments.map((_, idx) => {
              const isCurrent = idx === activeSegmentIndex
              const isChecked = checkedResults[idx]?.isChecked
              const acc = checkedResults[idx]?.accuracy || 0

              let badgeBg = 'bg-surfaceSubtle border-border'
              let textColor = 'text-textSecondary'

              if (isChecked) {
                if (acc >= 80) {
                  badgeBg = 'bg-emerald-500/15 border-emerald-500/40'
                  textColor = 'text-emerald-700'
                } else {
                  badgeBg = 'bg-amber-500/15 border-amber-500/40'
                  textColor = 'text-amber-700'
                }
              }

              return (
                <TouchableOpacity
                  key={idx}
                  onPress={() => handleJumpToSegment(idx)}
                  className={`px-3 py-1.5 rounded-xl border flex-row items-center gap-1 ${badgeBg} ${
                    isCurrent ? 'border-primary ring-2 ring-primary/20' : ''
                  }`}
                >
                  <Text className={`text-xs font-black ${isCurrent ? 'text-primary' : textColor}`}>
                    Câu {idx + 1}
                  </Text>
                  {isChecked && <CheckCircle2 size={12} color={acc >= 80 ? theme.colors.success : theme.colors.warning} />}
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Audio Player Card */}
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-1.5">
              <Volume2 size={18} color={theme.colors.primary} />
              <Text className="text-xs font-black text-textPrimary">Âm thanh bài nghe</Text>
            </View>
            <Text className="text-xs font-semibold text-textTertiary">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || currentSegment.duration_seconds)}
            </Text>
          </View>

          {/* Progress bar */}
          <View className="h-1.5 bg-surfaceSubtle rounded-full overflow-hidden mb-4 border border-border/40">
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

          {/* Playback Controls */}
          <View className="flex-row items-center justify-between">
            {/* Speed pills */}
            <View className="flex-row bg-surfaceSubtle p-1 rounded-xl border border-border/60">
              {([0.8, 1.0, 1.2] as const).map((s) => (
                <TouchableOpacity
                  key={s}
                  onPress={() => handleSpeedChange(s)}
                  className={`px-2 py-1 rounded-lg ${speed === s ? 'bg-primary' : ''}`}
                >
                  <Text
                    className={`text-[10px] font-black ${
                      speed === s ? 'text-primaryForeground' : 'text-textSecondary'
                    }`}
                  >
                    {s}x
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Main Play / Seek buttons */}
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={replayCurrentSegment}
                className="w-10 h-10 rounded-xl bg-surfaceSubtle border border-border/60 items-center justify-center"
              >
                <RotateCcw size={16} color={theme.colors.textPrimary} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={togglePlayback}
                className="w-13 h-13 rounded-2xl bg-primary items-center justify-center shadow-sm px-4 py-3"
              >
                {playerStatus.playing ? (
                  <Pause size={20} color="#ffffff" />
                ) : (
                  <Play size={20} color="#ffffff" className="ml-0.5" />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsLoopingSegment(!isLoopingSegment)}
                className={`w-10 h-10 rounded-xl items-center justify-center border ${
                  isLoopingSegment
                    ? 'bg-primary/15 border-primary'
                    : 'bg-surfaceSubtle border-border/60'
                }`}
              >
                <Repeat size={16} color={isLoopingSegment ? theme.colors.primary : theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Hint Button */}
            <TouchableOpacity
              onPress={handleHint}
              className="flex-row items-center gap-1 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25"
            >
              <Lightbulb size={15} color={theme.colors.warning} />
              <Text className="text-xs font-bold text-amber-800">Gợi ý</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Revealed Hint Banner */}
        {currentHintText.length > 0 && (
          <View className="flex-row items-center gap-2 bg-amber-500/10 p-3.5 rounded-2xl mb-4 border border-amber-500/25 shadow-sm">
            <Sparkles size={16} color={theme.colors.warning} />
            <View className="flex-1">
              <Text className="text-[10px] font-black text-amber-900 uppercase">Gợi ý chữ cái đầu:</Text>
              <Text className="text-xs font-black text-amber-950 font-mono tracking-wider mt-0.5">
                {currentHintText}
              </Text>
            </View>
          </View>
        )}

        {/* User Input Area */}
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-black text-textPrimary uppercase tracking-wide">
              Nhập nội dung bạn nghe được:
            </Text>
            <Text className="text-[10px] font-semibold text-textTertiary">
              {(inputs[activeSegmentIndex] || '').trim().split(/\s+/).filter(Boolean).length} từ
            </Text>
          </View>

          <TextInput
            className="bg-surfaceSubtle border border-border rounded-2xl p-3.5 text-xs text-textPrimary min-h-[90px] leading-5"
            multiline
            placeholder="Gõ chính xác từng từ mà bạn nghe được ở phân đoạn này..."
            placeholderTextColor={theme.colors.textTertiary}
            value={inputs[activeSegmentIndex] || ''}
            onChangeText={(txt) => {
              setInputs((prev) => ({ ...prev, [activeSegmentIndex]: txt }))
              if (currentResult) {
                setCheckedResults((prev) => {
                  const copy = { ...prev }
                  delete copy[activeSegmentIndex]
                  return copy
                })
              }
            }}
            textAlignVertical="top"
          />

          {/* Action Row: Check Answer */}
          <View className="mt-3 flex-row items-center justify-between">
            <TouchableOpacity
              onPress={handleCheckSegment}
              disabled={!(inputs[activeSegmentIndex] || '').trim()}
              className={`flex-1 py-3 rounded-xl bg-primary items-center justify-center shadow-sm ${
                !(inputs[activeSegmentIndex] || '').trim() ? 'opacity-40' : ''
              }`}
            >
              <Text className="text-xs font-black text-primaryForeground">
                Kiểm Tra Phân Đoạn
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Word Diff Inspection Result */}
        {currentResult && (
          <View
            className={`p-4 rounded-3xl mb-4 border shadow-sm ${
              currentResult.accuracy >= 80
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-amber-500/10 border-amber-500/30'
            }`}
          >
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-1.5">
                {currentResult.accuracy >= 80 ? (
                  <CheckCircle2 size={18} color={theme.colors.success} />
                ) : (
                  <XCircle size={18} color={theme.colors.warning} />
                )}
                <Text className="text-xs font-black text-textPrimary">
                  {currentResult.accuracy >= 80 ? 'Rất Chính Xác!' : 'Cần Chú Ý Sửa Lỗi'} (
                  {currentResult.accuracy}%)
                </Text>
              </View>
            </View>

            {/* Word Chips */}
            <Text className="text-[10px] font-black text-textTertiary uppercase mb-1.5">
              So sánh từng từ:
            </Text>
            <View className="flex-row flex-wrap gap-1.5 mb-3">
              {currentResult.diffs.map((diff, dIdx) => {
                if (diff.status === 'correct') {
                  return (
                    <View key={dIdx} className="bg-emerald-500/20 px-2 py-1 rounded-lg border border-emerald-500/30">
                      <Text className="text-xs font-black text-emerald-800">{diff.word}</Text>
                    </View>
                  )
                }

                if (diff.status === 'wrong') {
                  return (
                    <View key={dIdx} className="bg-rose-500/20 px-2 py-1 rounded-lg border border-rose-500/30 flex-row items-center gap-1">
                      <Text className="text-xs font-bold text-rose-700 line-through">{diff.word}</Text>
                      {diff.correctWord && (
                        <Text className="text-xs font-black text-emerald-800">→ {diff.correctWord}</Text>
                      )}
                    </View>
                  )
                }

                return (
                  <View key={dIdx} className="bg-amber-500/20 px-2 py-1 rounded-lg border border-amber-500/30">
                    <Text className="text-xs font-black text-amber-800">+ {diff.word}</Text>
                  </View>
                )
              })}
            </View>

            {/* Target script */}
            <Text className="text-[10px] font-black text-textTertiary uppercase mb-0.5">
              Văn bản chuẩn:
            </Text>
            <Text className="text-xs font-black text-textPrimary leading-5">
              {currentSegment.text}
            </Text>

            {currentSegment.text_vi && (
              <Text className="text-[11px] text-textSecondary italic mt-1 leading-4">
                {currentSegment.text_vi}
              </Text>
            )}
          </View>
        )}

        {/* Navigation Between Segments */}
        <View className="flex-row items-center justify-between mt-2 mb-6 gap-3">
          <TouchableOpacity
            onPress={() => handleJumpToSegment(activeSegmentIndex - 1)}
            disabled={activeSegmentIndex === 0}
            className={`flex-1 py-3 rounded-2xl bg-surface border border-border flex-row items-center justify-center gap-1 ${
              activeSegmentIndex === 0 ? 'opacity-30' : ''
            }`}
          >
            <ChevronLeft size={16} color={theme.colors.textPrimary} />
            <Text className="text-xs font-bold text-textPrimary">Câu Trước</Text>
          </TouchableOpacity>

          {activeSegmentIndex < segments.length - 1 ? (
            <TouchableOpacity
              onPress={() => handleJumpToSegment(activeSegmentIndex + 1)}
              className="flex-1 py-3 rounded-2xl bg-primary flex-row items-center justify-center gap-1 shadow-sm"
            >
              <Text className="text-xs font-extrabold text-primaryForeground">Câu Kế Tiếp</Text>
              <ChevronRight size={16} color="#ffffff" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={handleFinishAll}
              disabled={isSubmitting}
              className="flex-1 py-3 rounded-2xl bg-emerald-600 flex-row items-center justify-center gap-1 shadow-sm"
            >
              <Text className="text-xs font-black text-white">Hoàn Tất Toàn Bộ</Text>
              <Check size={16} color="#ffffff" />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  )
}

