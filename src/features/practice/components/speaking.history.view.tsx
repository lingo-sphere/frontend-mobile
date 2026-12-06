/**
 * @file speaking-history-view.tsx
 * @description Màn hình Lịch sử Luyện nói Speaking trên Mobile:
 * - 3 Thẻ thống kê lịch sử (Điểm TB, Điểm cao nhất, Tổng thời gian)
 * - Danh sách bài nói theo dòng thời gian kèm huy hiệu điểm và nghe lại audio
 * - Xem lại chi tiết kết quả phân tích AI
 */

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
} from 'react-native'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio'
import {
  Play,
  Pause,
  ChevronRight,
  History,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type {
  SpeakingAttempt,
  SpeakingExercise,
} from '@/features/practice/types/speaking'

interface SpeakingHistoryViewProps {
  attempts: SpeakingAttempt[]
  exercises: SpeakingExercise[] | any[]
  onSelectAttempt: (attempt: SpeakingAttempt, exercise: SpeakingExercise | any) => void
  onStartPractice: () => void
}

export function SpeakingHistoryView({
  attempts,
  exercises,
  onSelectAttempt,
  onStartPractice,
}: SpeakingHistoryViewProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  // Player nghe lại audio trực tiếp trong lịch sử
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null)
  const historyPlayer = useAudioPlayer(playingAudioUrl)
  const historyPlayerStatus = useAudioPlayerStatus(historyPlayer)

  const handleTogglePlay = (rawUrl?: string | null) => {
    if (!rawUrl) return
    const resolved = resolveMediaUrl(rawUrl)
    if (!resolved) return

    if (playingAudioUrl === resolved && historyPlayerStatus.playing) {
      historyPlayer.pause()
    } else {
      setPlayingAudioUrl(resolved)
      setTimeout(() => {
        historyPlayer.play()
      }, 100)
    }
  }

  // Thống kê
  const totalCount = attempts.length
  const avgScore =
    totalCount > 0
      ? (
          attempts.reduce((sum, a) => sum + (a.overall_score || 0), 0) / totalCount
        ).toFixed(1)
      : '--'

  const bestScore =
    totalCount > 0
      ? Math.max(...attempts.map((a) => a.overall_score || 0)).toFixed(1)
      : '--'

  const totalMinutes =
    totalCount > 0
      ? Math.max(
          1,
          Math.round(
            attempts.reduce(
              (sum, a) =>
                sum + (a.recording_duration_seconds || a.speaking_time_seconds || 0),
              0
            ) / 60
          )
        )
      : 0

  const getScoreColor = (score?: number) => {
    const val = score || 0
    const normalized = val <= 10 && val > 0 ? val * 10 : val
    if (normalized >= 80) return { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/20' }
    if (normalized >= 60) return { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/20' }
    return { bg: 'bg-amber-500/10', text: 'text-amber-700', border: 'border-amber-500/20' }
  }

  const findExercise = (exerciseId: string) => {
    return exercises.find((e) => (e._id || e.id) === exerciseId)
  }

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return ''
    try {
      const d = new Date(dateStr)
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${d.getHours()}:${d.getMinutes() < 10 ? '0' : ''}${d.getMinutes()}`
    } catch {
      return dateStr
    }
  }

  return (
    <View className="flex-1 bg-background">
      {/* 3 Thẻ KPI Thống Kê Lịch Sử */}
      <View className="px-4 pt-3 pb-2 bg-surface border-b border-border/60">
        <View className="flex-row gap-3">
          <View className="flex-1 bg-surfaceSubtle p-3 rounded-2xl border border-border/60 items-center">
            <Text className="text-xl font-black text-textPrimary">{avgScore}</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              {isVi ? 'Điểm trung bình' : 'Average Score'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle p-3 rounded-2xl border border-border/60 items-center">
            <Text className="text-xl font-black text-emerald-600">{bestScore}</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              {isVi ? 'Cao nhất' : 'Best Score'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle p-3 rounded-2xl border border-border/60 items-center">
            <Text className="text-xl font-black text-primary">{totalMinutes}m</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              {isVi ? 'Tổng phút luyện' : 'Total Minutes'}
            </Text>
          </View>
        </View>
      </View>

      {/* Danh sách các lần luyện nói */}
      <FlatList
        data={attempts}
        keyExtractor={(item) => item.id || (item as any)._id || Math.random().toString()}
        contentContainerClassName="p-4 pb-20"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          totalCount > 0 ? (
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-xs font-bold text-textTertiary uppercase tracking-wider">
                {isVi ? `${totalCount} Lượt luyện nói đã lưu` : `${totalCount} Saved Speaking Attempts`}
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const matchedEx = findExercise(item.exercise_id)
          const scoreTheme = getScoreColor(item.overall_score)
          const audioUrl = item.audio_url || item.recording_media_id
          const isAudioPlaying =
            Boolean(playingAudioUrl && audioUrl && playingAudioUrl === resolveMediaUrl(audioUrl) && historyPlayerStatus.playing)

          return (
            <TouchableOpacity
              className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3"
              onPress={() => onSelectAttempt(item, matchedEx)}
              activeOpacity={0.8}
            >
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-row items-center gap-3 flex-1 mr-2">
                  {/* Badge điểm tròn lớn */}
                  <View
                    className={`w-12 h-12 rounded-2xl ${scoreTheme.bg} ${scoreTheme.border} border items-center justify-center`}
                  >
                    <Text className={`text-base font-black ${scoreTheme.text}`}>
                      {item.overall_score ? Math.round(item.overall_score) : '--'}
                    </Text>
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5 mb-0.5">
                      <Text className="text-xs font-black text-textPrimary" numberOfLines={1}>
                        {isVi
                          ? matchedEx?.title_vi || matchedEx?.title || 'Bài luyện nói Speaking'
                          : matchedEx?.title || matchedEx?.title_vi || 'Speaking Practice'}
                      </Text>
                      {item.is_best_attempt && (
                        <View className="bg-amber-500/10 px-1.5 py-0.5 rounded-md border border-amber-500/20">
                          <Text className="text-[9px] font-black text-amber-600">BEST</Text>
                        </View>
                      )}
                    </View>

                    <Text className="text-[11px] text-textTertiary font-medium">
                      {formatDate(item.created_at)}
                    </Text>
                  </View>
                </View>

                {/* Loa phát nhanh audio của lần nói này */}
                {audioUrl ? (
                  <TouchableOpacity
                    onPress={() => handleTogglePlay(audioUrl)}
                    className="w-8 h-8 rounded-xl bg-surfaceSubtle border border-border/70 items-center justify-center"
                    activeOpacity={0.7}
                  >
                    {isAudioPlaying ? (
                      <Pause size={14} color={theme.colors.primary} />
                    ) : (
                      <Play size={14} color={theme.colors.textPrimary} className="ml-0.5" />
                    )}
                  </TouchableOpacity>
                ) : (
                  <ChevronRight size={16} color={theme.colors.textTertiary} />
                )}
              </View>

              {/* Các điểm thành phần PA, FL, GR */}
              <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
                <View className="flex-row items-center gap-3">
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {isVi ? 'Phát âm:' : 'Pronunciation:'}{' '}
                    <Text className="font-bold text-primary">{item.pronunciation_score ? Math.round(item.pronunciation_score) : '--'}</Text>
                  </Text>
                  <View className="w-[1px] h-3 bg-border" />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    Fluency: <Text className="font-bold text-emerald-600">{item.fluency_score ? Math.round(item.fluency_score) : '--'}</Text>
                  </Text>
                  {item.grammar_score ? (
                    <>
                      <View className="w-[1px] h-3 bg-border" />
                      <Text className="text-[11px] font-semibold text-textSecondary">
                        {isVi ? 'Ngữ pháp:' : 'Grammar:'}{' '}
                        <Text className="font-bold text-indigo-600">{Math.round(item.grammar_score)}</Text>
                      </Text>
                    </>
                  ) : null}
                </View>

                <View className="flex-row items-center gap-0.5">
                  <Text className="text-[11px] font-bold text-primary">
                    {isVi ? 'Chi tiết' : 'Details'}
                  </Text>
                  <ChevronRight size={13} color={theme.colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          )
        }}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
              <History size={28} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-base font-bold text-textPrimary mb-1">
              {isVi ? 'Chưa có lịch sử luyện nói' : 'No speaking history yet'}
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[260px] leading-5 mb-5">
              {isVi
                ? 'Sau khi bạn hoàn thành và nộp bài luyện nói, các lượt ghi âm và đánh giá AI sẽ xuất hiện tại đây.'
                : 'Once you complete and submit a speaking exercise, your recordings and AI evaluations will appear here.'}
            </Text>
            <TouchableOpacity
              className="bg-primary px-5 py-2.5 rounded-2xl shadow-sm"
              onPress={onStartPractice}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-bold text-primaryForeground">
                {isVi ? 'Bắt đầu luyện bài đầu tiên' : 'Start your first exercise'}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  )
}

