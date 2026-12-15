/**
 * @file speaking-history-view.tsx
 * @description Màn hình Lịch sử Luyện nói Speaking trên Mobile:
 * - 3 Thẻ thống kê lịch sử (Điểm TB, Điểm cao nhất, Tổng thời gian)
 * - Danh sách bài nói theo dòng thời gian kèm huy hiệu điểm và nghe lại audio
 * - Xem lại chi tiết kết quả phân tích AI
 */

import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio'
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  History,
  Clock,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { TeacherReviewBadge } from '@/features/progress/components/teacher.review.badge'
import { resolveMediaUrl } from '@/lib/media.utils'
import { PracticeGradingJobs } from '@/features/practice/components/practice.grading.jobs'
import type {
  SpeakingAttempt,
  SpeakingExercise,
} from '@/features/practice/types/speaking'

export type SpeakingHistorySort = 'recent' | 'highest' | 'lowest'

/** Đồng bộ với speaking.result.view.tsx: nhận diện thang điểm 0–100 hiện đại so với thang 0–10 cũ. */
function isHundredScaleGrading(version?: string): boolean {
  if (!version) return false
  return (
    /^speaking-v\d+$/.test(version) ||
    version === 'azure-speaking-v1' ||
    version.startsWith('teacher:')
  )
}

function normalizeScore100(
  score: number | null | undefined,
  version?: string,
): number | null {
  if (typeof score !== 'number' || !Number.isFinite(score)) return null
  if (isHundredScaleGrading(version)) return score
  return score <= 10 && score > 0 ? score * 10 : score
}

function formatDurationBadge(seconds?: number | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) {
    return ''
  }
  const rounded = Math.round(seconds)
  if (rounded < 60) return `${rounded}s`
  const mins = Math.floor(rounded / 60)
  const secs = rounded % 60
  return `${mins}m${secs > 0 ? ` ${secs}s` : ''}`
}

interface SpeakingHistoryViewProps {
  /** Các lượt của trang hiện tại (đã phân trang và sắp xếp từ server). */
  attempts: SpeakingAttempt[]
  /** Dữ liệu dùng cho 3 thẻ thống kê (các lượt gần nhất); mặc định dùng `attempts`. */
  kpiAttempts?: SpeakingAttempt[]
  exercises: SpeakingExercise[] | any[]
  onSelectAttempt: (attempt: SpeakingAttempt, exercise: SpeakingExercise | any) => void
  onStartPractice: () => void
  total?: number
  page?: number
  totalPages?: number
  sort?: SpeakingHistorySort
  loading?: boolean
  onPageChange?: (page: number) => void
  onSortChange?: (sort: SpeakingHistorySort) => void
}

export function SpeakingHistoryView({
  attempts,
  kpiAttempts,
  exercises,
  onSelectAttempt,
  onStartPractice,
  total,
  page = 1,
  totalPages = 1,
  sort = 'recent',
  loading = false,
  onPageChange,
  onSortChange,
}: SpeakingHistoryViewProps) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = !i18n.language?.toLowerCase().startsWith('en')
  const statAttempts = kpiAttempts ?? attempts
  // Player nghe lại audio trực tiếp trong lịch sử
  const [playingAudioUrl, setPlayingAudioUrl] = useState<string | null>(null)
  const historyPlayer = useAudioPlayer(playingAudioUrl)
  const historyPlayerStatus = useAudioPlayerStatus(historyPlayer)

  useEffect(() => {
    if (!playingAudioUrl) return
    try {
      historyPlayer.play()
    } catch {}
  }, [playingAudioUrl, historyPlayer])

  useEffect(() => {
    return () => {
      try {
        historyPlayer.pause()
      } catch {}
    }
  }, [historyPlayer])

  const handleTogglePlay = (rawUrl?: string | null) => {
    if (!rawUrl) return
    const resolved = resolveMediaUrl(rawUrl)
    if (!resolved) return

    if (playingAudioUrl === resolved) {
      if (historyPlayerStatus.playing) {
        try {
          historyPlayer.pause()
        } catch {}
      } else {
        try {
          if (historyPlayerStatus.didJustFinish) {
            void historyPlayer.seekTo(0)
          }
          historyPlayer.play()
        } catch {}
      }
      return
    }

    setPlayingAudioUrl(resolved)
  }

  // Thống kê (chuẩn hóa thang 0-100 nhất quán với speaking.result.view.tsx)
  const gradedScores = statAttempts
    .map((a) =>
      normalizeScore100(
        a.overall_score,
        a.grading_version || (a.ai_evaluation as any)?.grading_version,
      ),
    )
    .filter((v): v is number => v !== null)
  const statCount = statAttempts.length
  const totalCount = total ?? attempts.length
  const avgScore =
    gradedScores.length > 0
      ? (
          gradedScores.reduce((sum, v) => sum + v, 0) / gradedScores.length
        ).toFixed(1)
      : '--'

  const bestScore =
    gradedScores.length > 0 ? Math.max(...gradedScores).toFixed(1) : '--'

  const totalMinutes =
    statCount > 0
      ? Math.max(
          1,
          Math.round(
            statAttempts.reduce(
              (sum, a) =>
                sum + (a.recording_duration_seconds || a.speaking_time_seconds || 0),
              0
            ) / 60
          )
        )
      : 0

  const getScoreColor = (score?: number, version?: string) => {
    const normalized = normalizeScore100(score, version)
    if (normalized === null) {
      return { bg: 'bg-surfaceSubtle', text: 'text-textSecondary', border: 'border-border' }
    }
    if (normalized >= 80) return { bg: 'bg-successSoft', text: 'text-success', border: 'border-success/25' }
    if (normalized >= 60) return { bg: 'bg-primarySoft', text: 'text-primary', border: 'border-primary/25' }
    return { bg: 'bg-warningSoft', text: 'text-warning', border: 'border-warning/25' }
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
              {vi ? 'Điểm trung bình' : 'Avg score'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle p-3 rounded-2xl border border-border/60 items-center">
            <Text className="text-xl font-black text-success">{bestScore}</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              {vi ? 'Cao nhất' : 'Best'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle p-3 rounded-2xl border border-border/60 items-center">
            <Text className="text-xl font-black text-primary">{totalMinutes}m</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              {vi ? 'Tổng phút luyện' : 'Total time'}
            </Text>
          </View>
        </View>
      </View>

      {/* Danh sách các lần luyện nói */}
      <FlatList
        data={attempts}
        keyExtractor={(item, index) => item.id || (item as any)._id || String(index)}
        contentContainerClassName="p-4 pb-20"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View className="mb-3 gap-3">
            <PracticeGradingJobs skill="SPEAKING" />
            {totalCount > 0 ? (
              <View className="gap-2">
                <Text className="text-xs font-bold text-textTertiary uppercase tracking-wider">
                  {vi
                    ? `${totalCount} Lượt luyện nói đã lưu`
                    : `${totalCount} Saved speaking ${totalCount === 1 ? 'attempt' : 'attempts'}`}
                </Text>
                {onSortChange ? (
                  <View className="flex-row flex-wrap gap-2">
                    {(
                      [
                        ['recent', vi ? 'Mới nhất' : 'Most recent'],
                        ['highest', vi ? 'Điểm cao nhất' : 'Highest score'],
                        ['lowest', vi ? 'Điểm thấp nhất' : 'Lowest score'],
                      ] as const
                    ).map(([value, label]) => (
                      <TouchableOpacity
                        key={value}
                        accessibilityRole="button"
                        onPress={() => onSortChange(value)}
                        className={`px-3 py-1.5 rounded-xl border ${
                          sort === value
                            ? 'bg-primary border-primary'
                            : 'bg-surfaceSubtle border-border/70'
                        }`}
                      >
                        <Text
                          className={`text-[11px] font-bold ${
                            sort === value ? 'text-primaryForeground' : 'text-textSecondary'
                          }`}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>
        }
        ListFooterComponent={
          totalPages > 1 && onPageChange ? (
            <View className="flex-row items-center justify-center gap-3 pt-2">
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={vi ? 'Trang trước' : 'Previous page'}
                disabled={page <= 1 || loading}
                onPress={() => onPageChange(page - 1)}
                className={`w-10 h-10 rounded-xl border border-border bg-surface items-center justify-center ${
                  page <= 1 ? 'opacity-40' : ''
                }`}
              >
                <ChevronLeft size={18} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? `Trang ${page} / ${totalPages}` : `Page ${page} / ${totalPages}`}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={vi ? 'Trang tiếp' : 'Next page'}
                disabled={page >= totalPages || loading}
                onPress={() => onPageChange(page + 1)}
                className={`w-10 h-10 rounded-xl border border-border bg-surface items-center justify-center ${
                  page >= totalPages ? 'opacity-40' : ''
                }`}
              >
                <ChevronRight size={18} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const matchedEx = item.exercise || findExercise(item.exercise_id)
          const gradingVersion =
            item.grading_version || (item.ai_evaluation as any)?.grading_version
          const isModernScale = isHundredScaleGrading(gradingVersion)
          const isToeic =
            (item.ai_evaluation as any)?.grading_standard === 'TOEIC' &&
            typeof item.raw_score === 'number' &&
            typeof item.max_score === 'number' &&
            item.max_score > 0
          const graded =
            typeof item.overall_score === 'number' &&
            Number.isFinite(item.overall_score)
          const scoreTheme = getScoreColor(item.overall_score, gradingVersion)
          const audioUrl = item.audio_url || item.recording_media_id
          const isAudioPlaying = Boolean(
            playingAudioUrl &&
              audioUrl &&
              playingAudioUrl === resolveMediaUrl(audioUrl) &&
              historyPlayerStatus.playing,
          )
          const cefrLevel = matchedEx?.cefr_level
          const attemptNumber = item.attempt_number
          const durationText = formatDurationBadge(
            item.recording_duration_seconds ?? item.speaking_time_seconds,
          )
          const pronVal = normalizeScore100(
            item.pronunciation_score,
            gradingVersion,
          )
          const fluVal = normalizeScore100(item.fluency_score, gradingVersion)
          const gramVal = normalizeScore100(item.grammar_score, gradingVersion)

          return (
            <TouchableOpacity
              className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3"
              onPress={() => onSelectAttempt(item, matchedEx)}
              activeOpacity={0.8}
            >
              <View className="flex-row items-start justify-between mb-2">
                <View className="flex-row items-center gap-3 flex-1 mr-2">
                  {/* Badge điểm chuẩn hóa (/100, TOEIC, hoặc legacy) */}
                  <View
                    className={`min-w-14 px-2 py-1.5 rounded-2xl ${scoreTheme.bg} ${scoreTheme.border} border items-center justify-center`}
                  >
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className={`text-sm font-black ${scoreTheme.text}`}
                    >
                      {isToeic
                        ? `${item.raw_score}/${item.max_score}`
                        : graded
                          ? Math.round(item.overall_score!)
                          : '--'}
                    </Text>
                    {graded && !isToeic ? (
                      <Text
                        className={`text-[9px] font-bold ${scoreTheme.text} opacity-80`}
                      >
                        {isModernScale ? '/100' : vi ? 'cũ' : 'legacy'}
                      </Text>
                    ) : isToeic ? (
                      <Text
                        className={`text-[8px] font-extrabold ${scoreTheme.text} opacity-80`}
                      >
                        TOEIC
                      </Text>
                    ) : null}
                  </View>

                  <View className="flex-1 min-w-0">
                    <View className="flex-row items-center gap-1.5 mb-0.5">
                      <Text
                        className="text-xs font-black text-textPrimary flex-1"
                        numberOfLines={1}
                      >
                        {(vi
                          ? matchedEx?.title_vi || matchedEx?.title
                          : matchedEx?.title || matchedEx?.title_vi) ||
                          (vi ? 'Bài luyện nói Speaking' : 'Speaking attempt')}
                      </Text>
                      {item.is_best_attempt ? (
                        <View className="bg-warningSoft px-1.5 py-0.5 rounded-md border border-warning/25">
                          <Text className="text-[9px] font-black text-warning">
                            BEST
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    {/* Pills: CEFR level, Attempt #, Duration */}
                    <TeacherReviewBadge review={item.teacher_review} isVietnamese={vi} />
                    <View className="flex-row flex-wrap items-center gap-1.5 mt-1">
                      {cefrLevel ? (
                        <View className="bg-primarySoft px-1.5 py-0.5 rounded-md border border-primary/20">
                          <Text className="text-[10px] font-extrabold text-primary">
                            {cefrLevel}
                          </Text>
                        </View>
                      ) : null}
                      {typeof attemptNumber === 'number' && attemptNumber > 0 ? (
                        <View className="bg-surfaceSubtle px-1.5 py-0.5 rounded-md border border-border/70">
                          <Text className="text-[10px] font-bold text-textSecondary">
                            {vi ? `Lần ${attemptNumber}` : `Attempt #${attemptNumber}`}
                          </Text>
                        </View>
                      ) : null}
                      {durationText ? (
                        <View className="flex-row items-center gap-0.5 bg-surfaceSubtle px-1.5 py-0.5 rounded-md border border-border/70">
                          <Clock size={10} color={colors.textTertiary} />
                          <Text
                            style={{ fontVariant: ['tabular-nums'] }}
                            className="text-[10px] font-bold text-textSecondary"
                          >
                            {durationText}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <Text className="text-[11px] text-textTertiary font-medium mt-1">
                      {formatDate(item.created_at)}
                    </Text>
                  </View>
                </View>

                {/* Loa phát nhanh audio của lần nói này */}
                {audioUrl ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={
                      isAudioPlaying
                        ? vi
                          ? 'Tạm dừng'
                          : 'Pause'
                        : vi
                          ? 'Nghe lại'
                          : 'Play recording'
                    }
                    hitSlop={4}
                    onPress={() => handleTogglePlay(audioUrl)}
                    className="w-10 h-10 rounded-xl bg-surfaceSubtle border border-border/70 items-center justify-center"
                    activeOpacity={0.7}
                  >
                    {isAudioPlaying ? (
                      <Pause size={15} color={colors.primary} />
                    ) : (
                      <Play size={15} color={colors.textPrimary} />
                    )}
                  </TouchableOpacity>
                ) : (
                  <ChevronRight size={16} color={colors.textTertiary} />
                )}
              </View>

              {/* Các điểm thành phần PA, FL, GR */}
              <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
                <View className="flex-row items-center gap-3 flex-1 flex-wrap">
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {vi ? 'Phát âm' : 'Pron'}:{' '}
                    <Text className="font-bold text-primary">
                      {pronVal !== null ? Math.round(pronVal) : '--'}
                    </Text>
                  </Text>
                  <View className="w-[1px] h-3 bg-border" />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {vi ? 'Trôi chảy' : 'Fluency'}:{' '}
                    <Text className="font-bold text-primary">
                      {fluVal !== null ? Math.round(fluVal) : '--'}
                    </Text>
                  </Text>
                  {gramVal !== null ? (
                    <>
                      <View className="w-[1px] h-3 bg-border" />
                      <Text className="text-[11px] font-semibold text-textSecondary">
                        {vi ? 'Ngữ pháp' : 'Gram'}:{' '}
                        <Text className="font-bold text-primary">
                          {Math.round(gramVal)}
                        </Text>
                      </Text>
                    </>
                  ) : null}
                </View>

                <View className="flex-row items-center gap-0.5">
                  <Text className="text-[11px] font-bold text-primary">
                    {vi ? 'Chi tiết' : 'Details'}
                  </Text>
                  <ChevronRight size={13} color={colors.primary} />
                </View>
              </View>
            </TouchableOpacity>
          )
        }}
        ListEmptyComponent={
          <View className="items-center justify-center py-16">
            <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
              <History size={28} color={colors.textTertiary} />
            </View>
            <Text className="text-base font-bold text-textPrimary mb-1">
              {vi ? 'Chưa có lịch sử luyện nói' : 'No speaking history yet'}
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[260px] leading-5 mb-5">
              {vi
                ? 'Sau khi bạn hoàn thành và nộp bài luyện nói, các lượt ghi âm và đánh giá AI sẽ xuất hiện tại đây.'
                : 'Once you complete and submit a speaking exercise, your recordings and AI evaluations will appear here.'}
            </Text>
            <TouchableOpacity
              className="bg-primary px-5 py-2.5 rounded-2xl shadow-sm"
              onPress={onStartPractice}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-bold text-primaryForeground">
                {vi ? 'Bắt đầu luyện bài đầu tiên' : 'Start your first exercise'}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  )
}

