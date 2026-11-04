import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from './PracticeReviewPanel'
/**
 * @file speaking-result-view.tsx
 * @description Màn hình Báo cáo Đánh giá Chấm điểm AI Đa Chiều cho Speaking trên Mobile:
 * - Điểm 5 trụ cột (Overall, Pronunciation, Fluency, Grammar, Vocabulary)
 * - Tốc độ nói WPM & Độ trôi chảy
 * - Phân tích ngữ âm phoneme & từ phát âm sai
 * - Lỗi tư duy chuyển di tiếng Việt (Vietnamese Transfer)
 * - Trình phát lại âm thanh & Đối chiếu kịch bản STT
 */

import { useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio'
import {
  Award,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Compass,
} from 'lucide-react-native'
import { router } from 'expo-router'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import type {
  SpeakingAttempt,
  SpeakingExercise,
} from '@/features/practice/types/speaking'

interface SpeakingResultViewProps {
  attempt?: SpeakingAttempt | null
  assessmentData?: any | null
  exercise: SpeakingExercise | any
  onPracticeAgain?: () => void
  onClose?: () => void
}

export function SpeakingResultView({
  attempt,
  assessmentData,
  exercise,
  onPracticeAgain,
  onClose,
}: SpeakingResultViewProps) {
  // Chuẩn hóa dữ liệu từ attempt hoặc assessmentData
  const validScore = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : null
  const reviewState = usePracticeReview('SPEAKING', attempt?.id || assessmentData?.submission_id, Number.isFinite(attempt?.overall_score ?? assessmentData?.overall_score))
  const overallScore = validScore(reviewState.query.data?.overall_score ?? attempt?.overall_score ?? assessmentData?.overall_score)
  const pronScore = validScore(attempt?.pronunciation_score ?? assessmentData?.pronunciation_score)
  const fluencyScore = validScore(attempt?.fluency_score ?? assessmentData?.fluency_score)
  const grammarScore = validScore(attempt?.grammar_score ?? assessmentData?.grammar_score)
  const vocabScore = validScore(attempt?.vocabulary_score ?? assessmentData?.vocabulary_score)

  const transcribedText =
    attempt?.transcription ?? assessmentData?.transcribed_text ?? ''
  const feedbackVi =
    attempt?.ai_evaluation?.overall_feedback ??
    assessmentData?.feedback_vi ??
    'Chưa có nhận xét từ AI.'
  const betterVersion =
    assessmentData?.better_version ??
    (attempt as any)?.better_alternative ??
    (exercise.prompt_text_en || '')

  // Audio Player
  const audioSrc = resolveMediaUrl(
    attempt?.audio_url || attempt?.recording_media_id || assessmentData?.audio_url
  )
  const player = useAudioPlayer(audioSrc || null)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    return () => {
      try {
        if (playerStatus.playing) player.pause()
      } catch {}
    }
  }, [player, playerStatus])

  const togglePlayback = () => {
    if (!audioSrc) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  // WPM is shown only when actual transcript and recording duration are available.
  const wordCount = transcribedText ? transcribedText.split(/\s+/).filter(Boolean).length : 0
  const durationSecs = attempt?.recording_duration_seconds ?? assessmentData?.duration ?? 0
  const estimatedWpm = durationSecs > 0 && transcribedText ? Math.round((wordCount / durationSecs) * 60) : null

  const getScoreBadge = (score: number) => {
    if (score >= 85) return { text: 'Xuất Sắc', color: 'text-emerald-700', bg: 'bg-emerald-500/10' }
    if (score >= 70) return { text: 'Khá Tốt', color: 'text-primary', bg: 'bg-primary/10' }
    if (score >= 50) return { text: 'Đạt Chuẩn', color: 'text-amber-600', bg: 'bg-amber-500/10' }
    return { text: 'Cần Luyện Thêm', color: 'text-rose-600', bg: 'bg-rose-500/10' }
  }

  const scoreBadge = overallScore === null ? { text: 'Chưa có điểm', color: 'text-textSecondary', bg: 'bg-surfaceSubtle' } : getScoreBadge(overallScore)

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-20"
      showsVerticalScrollIndicator={false}
    >
      <PracticeReviewPanel state={reviewState} />
      {/* 1. Thẻ Điểm Tổng Thể (Overall Hero Card) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4 items-center">
        <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full border border-primary/20 bg-primary/10 mb-3">
          <Award size={14} color={theme.colors.primary} />
          <Text className="text-xs font-black text-primary uppercase tracking-wider">
            Báo Cáo Phân Tích Giọng Nói AI
          </Text>
        </View>

        <Text className="text-6xl font-black text-primary mb-1 tracking-tight">
          {overallScore ?? '—'}
        </Text>
        <View className={`${scoreBadge.bg} px-3 py-1 rounded-xl mb-3`}>
          <Text className={`text-xs font-extrabold ${scoreBadge.color}`}>
            {scoreBadge.text} • CEFR {exercise.cefr_level || 'B1+'}
          </Text>
        </View>

        <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5">
          {exercise.title_vi || exercise.title} (Part {exercise.toeic_part ?? 1})
        </Text>
      </View>

      {/* 2. Bảng 4 Trụ Cột Năng Lực (4 Core Pillars) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <Text className="text-sm font-black text-textPrimary mb-3.5">
          Phân Tích 4 Trụ Cột Kỹ Năng
        </Text>

        <View className="gap-3">
          {/* Phát âm */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">Phát âm (Pronunciation)</Text>
              <Text className="text-xs font-black text-primary">{pronScore ?? '—'}/100</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, pronScore ?? 0))}%` }}
              />
            </View>
          </View>

          {/* Lưu loát */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">Lưu loát & Nhịp điệu (Fluency)</Text>
              <Text className="text-xs font-black text-emerald-600">{fluencyScore ?? '—'}/100</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, fluencyScore ?? 0))}%` }}
              />
            </View>
          </View>

          {/* Ngữ pháp */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">Cấu trúc câu (Grammar)</Text>
              <Text className="text-xs font-black text-indigo-600">{grammarScore ?? '—'}/100</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, grammarScore ?? 0))}%` }}
              />
            </View>
          </View>

          {/* Từ vựng */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">Vốn từ sử dụng (Vocabulary)</Text>
              <Text className="text-xs font-black text-amber-600">{vocabScore ?? '—'}/100</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, vocabScore ?? 0))}%` }}
              />
            </View>
          </View>
        </View>
      </View>

      {/* 3. Chỉ Số Độ Trôi Chảy & WPM (Fluency Diagnostics) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-1.5">
            <TrendingUp size={16} color="#10b981" />
            <Text className="text-sm font-black text-textPrimary">Chỉ Số Tốc Độ & Độ Trôi Chảy</Text>
          </View>
          <View className="bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
            <Text className="text-[10px] font-bold text-emerald-600">Fluency WPM</Text>
          </View>
        </View>

        <View className="flex-row justify-around py-3 bg-surfaceSubtle rounded-2xl border border-border/60 mb-3">
          <View className="items-center">
            <Text className="text-xl font-black text-primary">{estimatedWpm ?? '—'}</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              WPM (Từ/Phút)
            </Text>
          </View>
          <View className="w-[1px] bg-border" />
          <View className="items-center">
            <Text className="text-xl font-black text-emerald-600">110-150</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              Chuẩn bản xứ
            </Text>
          </View>
          <View className="w-[1px] bg-border" />
          <View className="items-center">
            <Text className="text-xl font-black text-indigo-600">{durationSecs}s</Text>
            <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
              Thời gian nói
            </Text>
          </View>
        </View>

        <Text className="text-[11px] text-textSecondary leading-4">
          {estimatedWpm === null ? 'Chưa đủ dữ liệu thời lượng để nhận xét tốc độ nói.' : estimatedWpm >= 110 && estimatedWpm <= 150
            ? '✓ Tốc độ nói của bạn đạt nhịp điệu tự nhiên lý tưởng của người bản xứ.'
            : estimatedWpm < 110
            ? '⚡ Nhịp điệu hơi chậm. Bạn có thể tập ngắt hơi dứt khoát theo từng cụm nghĩa để tăng độ trôi chảy.'
            : '⚡ Tốc độ nói khá nhanh. Hãy giảm nhịp một chút để phát âm rõ các âm đuôi (ending sounds).'}
        </Text>
      </View>

      {/* 4. Trình Phát Lại Âm Thanh & Nhận Diện STT (Speech to Text) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <Text className="text-sm font-black text-textPrimary mb-3">
          Đối Chiếu Bản Nhận Diện Giọng Nói
        </Text>

        {/* Nút nghe lại audio */}
        {audioSrc ? (
          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 rounded-2xl bg-surfaceSubtle border border-border/70 mb-3 shadow-xs"
            onPress={togglePlayback}
            activeOpacity={0.8}
          >
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-xl bg-primary items-center justify-center">
                {playerStatus.playing ? (
                  <Pause size={16} color="#ffffff" />
                ) : (
                  <Play size={16} color="#ffffff" className="ml-0.5" />
                )}
              </View>
              <View>
                <Text className="text-xs font-bold text-textPrimary">
                  {playerStatus.playing ? 'Đang phát bài nói...' : 'Nghe lại file ghi âm của bạn'}
                </Text>
                <Text className="text-[10px] text-textTertiary">Thời lượng: {durationSecs}s</Text>
              </View>
            </View>
            <Volume2 size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : null}

        {/* Transcribed text */}
        {transcribedText ? (
          <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60 mb-2">
            <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
              Văn bản AI ghi nhận được từ giọng bạn:
            </Text>
            <Text className="text-xs text-textPrimary font-semibold italic leading-5">
              "{transcribedText}"
            </Text>
          </View>
        ) : null}
      </View>

            {/* 4.5. Đánh Giá Ngữ Cảnh Giao Tiếp & Ngữ Pháp Mục Tiêu */}
      {(assessmentData?.context_evaluation || (attempt as any)?.analysis?.context_evaluation) && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-1.5">
              <Compass size={16} color={theme.colors.primary} />
              <Text className="text-sm font-black text-textPrimary">Đánh Giá Ngữ Cảnh Giao Tiếp</Text>
            </View>
            <View className="bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
              <Text className="text-[10px] font-bold text-primary">
                {(assessmentData?.context_evaluation?.appropriateness_score ?? '—')}/100
              </Text>
            </View>
          </View>
          <Text className="text-xs text-textSecondary leading-5">
            {assessmentData?.context_evaluation?.feedback_vi ||
              (attempt as any)?.analysis?.context_evaluation?.feedback_vi ||
              'Phản xạ và văn phong phù hợp với nghi thức giao tiếp trong ngữ cảnh này.'}
          </Text>
        </View>
      )}

      {/* Vận dụng Ngữ Pháp Mục Tiêu */}
      {(Array.isArray(assessmentData?.grammar_target_evaluation) && assessmentData.grammar_target_evaluation.length > 0) && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <Text className="text-sm font-black text-textPrimary mb-3">
            Vận Dụng Ngữ Pháp Trọng Tâm
          </Text>
          <View className="gap-2.5">
            {assessmentData.grammar_target_evaluation.map((gt: any, idx: number) => (
              <View key={idx} className="p-3 bg-surfaceSubtle rounded-2xl border border-border/60">
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-bold text-textPrimary">
                    {gt.grammar_name || gt.grammar_id || 'Ngữ pháp mục tiêu'}
                  </Text>
                  <View className={`px-2 py-0.5 rounded-lg ${gt.is_correct ? 'bg-emerald-500/10' : 'bg-amber-500/10'}`}>
                    <Text className={`text-[10px] font-bold ${gt.is_correct ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {gt.is_correct ? '✓ Chuẩn xác' : '⚡ Cần sửa'}
                    </Text>
                  </View>
                </View>
                {gt.evidence_sentence ? (
                  <Text className="text-[11px] text-textSecondary italic mb-1">
                    "{gt.evidence_sentence}"
                  </Text>
                ) : null}
                {gt.feedback_vi ? (
                  <Text className="text-[11px] text-textTertiary leading-4">
                    {gt.feedback_vi}
                  </Text>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 5. Nhận Xét Sư Phạm & Lỗi Tư Duy Dịch Tiếng Việt */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center gap-1.5 mb-3">
          <Sparkles size={16} color={theme.colors.ai} />
          <Text className="text-sm font-black text-textPrimary">Phản Hồi Sư Phạm Từ AI Tutor</Text>
        </View>

        {feedbackVi ? (
          <View className="bg-purple-500/10 p-3.5 rounded-2xl border border-purple-500/20 mb-3">
            <Text className="text-xs font-bold text-purple-950 mb-1">Đánh giá chung:</Text>
            <Text className="text-xs text-purple-900 leading-5">{feedbackVi}</Text>
          </View>
        ) : null}

        {betterVersion ? (
          <View className="bg-emerald-500/10 p-3.5 rounded-2xl border border-emerald-500/20">
            <Text className="text-xs font-bold text-emerald-950 mb-1">
              Cách diễn đạt tự nhiên hơn (Bản xứ):
            </Text>
            <Text className="text-xs text-emerald-900 font-semibold leading-5 mb-1.5">
              {betterVersion}
            </Text>
            <Text className="text-[11px] text-emerald-800 leading-4">
              💡 Sử dụng cấu trúc ngữ pháp và liên từ tự nhiên giúp bài nói mượt mà và ghi điểm cao hơn trong TOEIC.
            </Text>
          </View>
        ) : null}
      </View>

      {/* 6. Lối Tắt Sang Bảng 44 Âm IPA */}
      <TouchableOpacity
        onPress={() => router.push('/vocabulary/ipa')}
        className="bg-primary/10 border border-primary/20 p-4 rounded-3xl flex-row items-center justify-between shadow-xs mb-4"
        activeOpacity={0.85}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
            <Volume2 size={20} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-black text-textPrimary">
              Luyện Bảng 44 Âm IPA
            </Text>
            <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
              Nâng điểm Pronunciation với 44 âm và các cặp âm tối thiểu (Minimal Pairs)
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={theme.colors.primary} />
      </TouchableOpacity>

      {/* 7. Nút Hành Động Cuối Cùng */}
      <View className="flex-row gap-3">
        {onPracticeAgain && (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-3.5 rounded-2xl border border-border/80 gap-1.5"
            onPress={onPracticeAgain}
            activeOpacity={0.8}
          >
            <RotateCcw size={15} color={theme.colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">Luyện Tập Lại</Text>
          </TouchableOpacity>
        )}

        {onClose && (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-1.5"
            onPress={onClose}
            activeOpacity={0.85}
          >
            <CheckCircle2 size={15} color="#ffffff" />
            <Text className="text-xs font-bold text-primaryForeground">Hoàn Tất</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  )
}

