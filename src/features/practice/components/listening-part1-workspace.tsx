/**
 * @file listening-part1-workspace.tsx
 * @description Workspace làm bài TOEIC Part 1 - Photographs (Mô tả hình ảnh):
 * - Hiển thị tranh ảnh rõ nét với modal phóng to chi tiết
 * - Trình phát âm thanh chuyên nghiệp: Chỉnh tốc độ 0.8x / 1.0x / 1.2x, tua lùi 5s
 * - 4 Lựa chọn chuẩn TOEIC (A, B, C, D)
 * - Hiển thị Transcript song ngữ và giải thích bẫy sau khi trả lời
 */

import { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native'
import { Image } from 'expo-image'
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
  Maximize2,
  X,
  Lightbulb,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { Part1Item } from '@/features/practice/types/listening-practice'

interface ListeningPart1WorkspaceProps {
  exercise: Part1Item
  onBack: () => void
  onNext?: () => void
}

export function ListeningPart1Workspace({
  exercise,
  onBack,
  onNext,
}: ListeningPart1WorkspaceProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [hasAnswered, setHasAnswered] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<number>(1.0)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [showExplanation, setShowExplanation] = useState(true)

  // Resolve URLs
  const resolvedImageUrl = useMemo(() => {
    return resolveMediaUrl(exercise.image_url || exercise.media_id)
  }, [exercise])

  const resolvedAudioUrl = useMemo(() => {
    return resolveMediaUrl(exercise.audio_url || exercise.media_id)
  }, [exercise])

  // Audio Player
  const player = useAudioPlayer(resolvedAudioUrl || null)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    return () => {
      try {
        if (playerStatus.playing) player.pause()
      } catch {}
    }
  }, [player, playerStatus])

  // Đổi tốc độ phát âm thanh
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

  // Danh sách 4 lựa chọn (A, B, C, D)
  const options = useMemo(() => {
    if (exercise.options && exercise.options.length > 0) {
      return exercise.options
    }
    return [
      { key: 'A', text: 'Statement A', is_correct: exercise.correct_answer === 'A' },
      { key: 'B', text: 'Statement B', is_correct: exercise.correct_answer === 'B' },
      { key: 'C', text: 'Statement C', is_correct: exercise.correct_answer === 'C' },
      { key: 'D', text: 'Statement D', is_correct: exercise.correct_answer === 'D' },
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
          <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-[10px] font-black text-primary uppercase">
              TOEIC Part 1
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
        {/* 1. Tranh Ảnh Mô Tả (Photograph) */}
        <View className="relative bg-surface rounded-3xl overflow-hidden border border-border/80 shadow-xs mb-4">
          {resolvedImageUrl ? (
            <Image
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: 230 }}
              contentFit="contain"
              transition={200}
            />
          ) : (
            <View className="w-full h-52 bg-surfaceSubtle items-center justify-center">
              <Text className="text-xs text-textTertiary font-medium">
                Đang chuẩn bị hình ảnh bài nghe...
              </Text>
            </View>
          )}

          {/* Nút Phóng to ảnh (Lightbox Zoom) */}
          {resolvedImageUrl && (
            <TouchableOpacity
              onPress={() => setIsImageModalOpen(true)}
              className="absolute right-3 top-3 bg-black/60 px-2.5 py-1.5 rounded-xl flex-row items-center gap-1 shadow-sm"
              activeOpacity={0.8}
            >
              <Maximize2 size={12} color="#ffffff" />
              <Text className="text-[10px] font-bold text-white">Xem chi tiết</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* 2. Trình Phát Âm Thanh (Audio Player Panel) */}
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5">
              <Volume2 size={16} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-textPrimary">Audio 4 Lựa Chọn (A, B, C, D)</Text>
            </View>
            <Text className="text-[11px] font-semibold text-textTertiary">
              {formatSeconds(playerStatus.currentTime)} / {formatSeconds(playerStatus.duration || (exercise.duration_seconds || 30))}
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

          {/* Các nút điều khiển & Tốc độ phát */}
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

        {/* 3. Bốn Lựa Chọn Trắc Nghiệm (A, B, C, D) */}
        <View className="mb-4">
          <Text className="text-xs font-black text-textPrimary mb-2.5 uppercase tracking-wide">
            Chọn câu mô tả bức tranh chính xác nhất:
          </Text>

          <View className="gap-2.5">
            {options.map((opt) => {
              const key = opt.key.toUpperCase()
              const isSelected = selectedOption === key
              const isCorrectOption = key === correctOptionKey

              // Màu sắc thẻ đáp án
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

                    {/* Format TOEIC: Khi chưa trả lời thì giấu text, sau khi trả lời mới hiện transcript */}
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
                          Phương án ({opt.key})
                        </Text>
                      )}
                    </View>
                  </View>

                  {/* Icon trạng thái khi đã nộp bài */}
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

        {/* 4. Giải Thích Chi Tiết & Bẫy Đề Thi Sau Khi Trả Lời */}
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
                      Giải thích sư phạm:
                    </Text>
                    <Text className="text-xs text-purple-950 leading-5">
                      {exercise.explanation_vi || exercise.explanation}
                    </Text>
                  </View>
                ) : null}

                {/* Mẹo nhận diện bẫy TOEIC Part 1 */}
                <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
                  <View className="flex-row items-center gap-1 mb-1">
                    <Lightbulb size={13} color="#f59e0b" />
                    <Text className="text-[10px] font-bold text-textTertiary uppercase">
                      Bí kíp Part 1:
                    </Text>
                  </View>
                  <Text className="text-[11px] text-textSecondary leading-4">
                    • Bẫy thì Hiện tại tiếp diễn bị động (is/are being V3): Chỉ đúng khi có NGƯỜI đang tác động trực tiếp lên đồ vật trong tranh.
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

      {/* Modal Zoom Chi Tiết Tranh */}
      <Modal
        visible={isImageModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsImageModalOpen(false)}
      >
        <View className="flex-1 bg-black/90 justify-center items-center p-4">
          <TouchableOpacity
            className="absolute top-12 right-6 z-10 w-10 h-10 rounded-full bg-white/20 items-center justify-center"
            onPress={() => setIsImageModalOpen(false)}
          >
            <X size={20} color="#ffffff" />
          </TouchableOpacity>
          {resolvedImageUrl && (
            <Image
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: '80%' }}
              contentFit="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  )
}
