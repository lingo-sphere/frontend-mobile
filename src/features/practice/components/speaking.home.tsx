/**
 * @file speaking-home.tsx
 * @description Speaking Portal & Dashboard trí tuệ luyện nói trên Mobile
 */

import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { PracticeGradingJobs } from '@/features/practice/components/practice.grading.jobs'
import { router } from 'expo-router'
import {
  Mic,
  TrendingUp,
  Clock,
  Compass,
  Award,
  Sparkles,
  ChevronRight,
  Volume2,
  AlertCircle,
  Play,
  Layers,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import type {
  SpeakingStats,
  SpeakingProgress,
  UserSpeakingProfile,
  BackendSpeakingExercise,
} from '@/features/practice/types/speaking'

interface SpeakingHomeProps {
  stats: SpeakingStats
  progress: SpeakingProgress
  userSpeakingProfile?: UserSpeakingProfile | null
  exercises: BackendSpeakingExercise[]
  /** Ước tính CEFR Speaking theo dữ liệu thật từ analytics (đồng bộ với Web). */
  cefr?: { estimated_level: string; confidence: string } | null
  onStartExercise: (exercise: BackendSpeakingExercise) => void
  onExploreExercises: () => void
}

export function SpeakingHome({
  stats,
  progress,
  userSpeakingProfile,
  exercises,
  cefr,
  onStartExercise,
  onExploreExercises,
}: SpeakingHomeProps) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = !i18n.language?.toLowerCase().startsWith('en')
  const modesLens = userSpeakingProfile?.speaking_modes_lens
  const practiceEff = userSpeakingProfile?.practice_efficiency
  const remedialRecs = userSpeakingProfile?.remedial_recommendations || []

  const controlledScore =
    modesLens &&
    typeof modesLens.controlled_avg_score === 'number' &&
    ((modesLens.controlled_attempts ?? 0) > 0 || modesLens.controlled_avg_score > 0)
      ? modesLens.controlled_avg_score
      : null
  const spontaneousScore =
    modesLens &&
    typeof modesLens.spontaneous_avg_score === 'number' &&
    ((modesLens.spontaneous_attempts ?? 0) > 0 || modesLens.spontaneous_avg_score > 0)
      ? modesLens.spontaneous_avg_score
      : null

  // Gợi ý 1 bài tập tiêu biểu
  const featuredExercise = exercises.length > 0 ? exercises[0] : null

  const getWeakestAreaName = (area: string) => {
    switch (area) {
      case 'Pronunciation':
        return vi ? 'Phát âm' : 'Pronunciation'
      case 'Fluency':
        return vi ? 'Độ trôi chảy' : 'Fluency'
      case 'Grammar':
        return vi ? 'Ngữ pháp' : 'Grammar'
      case 'Vocabulary':
        return vi ? 'Từ vựng' : 'Vocabulary'
      default:
        return area || (vi ? 'Đang cập nhật' : 'Updating')
    }
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-16"
      showsVerticalScrollIndicator={false}
    >
      <View className="mb-4">
        <PracticeGradingJobs skill="SPEAKING" />
      </View>
      {/* Hero Welcome Card */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2 bg-primarySoft px-3 py-1.5 rounded-full border border-primary/20">
            <Sparkles size={14} color={colors.primary} />
            <Text className="text-xs font-black text-primary uppercase tracking-wider">
              AI Speech Coach
            </Text>
          </View>
        </View>

        <Text className="text-xl font-black text-textPrimary leading-7 mb-1.5">
          {vi ? 'Luyện Nói & Phản Xạ Tiếng Anh' : 'English Speaking & Reflex Practice'}
        </Text>
        <Text className="text-xs text-textSecondary leading-5 mb-4">
          {vi
            ? 'Phân tích giọng nói theo thời gian thực, đo độ chính xác ngữ âm, ngữ điệu và phát hiện lỗi tư duy dịch tiếng Việt.'
            : 'Real-time speech analysis measuring pronunciation accuracy, intonation, fluency, and natural phrasing.'}
        </Text>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-primary py-3.5 px-5 rounded-2xl shadow-sm gap-2"
          onPress={onExploreExercises}
          activeOpacity={0.85}
        >
          <Layers size={16} color={colors.primaryForeground} />
          <Text className="text-xs font-black text-primaryForeground">
            {vi ? 'Khám phá 5 Parts TOEIC & Dạng bài' : 'Explore 5 TOEIC Parts & Exercise Types'}
          </Text>
          <ChevronRight size={16} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>

      {/* KPIs Cards (2-col rows) */}
      <View className="gap-3 mb-4">
        <View className="flex-row gap-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-2">
              <Mic size={16} color={colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary">{stats.total_attempts}</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {vi ? 'Tổng lượt nói' : 'Total attempts'}
            </Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-successSoft items-center justify-center mb-2">
              <TrendingUp size={16} color={colors.success} />
            </View>
            <Text
              className={`text-2xl font-black ${
                stats.total_attempts > 0 ? 'text-success' : 'text-textPrimary'
              }`}
            >
              {stats.total_attempts > 0 ? stats.average_score.toFixed(1) : '--'}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {vi ? 'Điểm trung bình' : 'Average score'}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-2">
              <Clock size={16} color={colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary">{stats.total_practice_minutes}m</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {vi ? 'Thời gian luyện' : 'Practice time'}
            </Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-warningSoft items-center justify-center mb-2">
              <AlertCircle size={16} color={colors.warning} />
            </View>
            <Text
              className={`text-base font-black ${
                stats.total_attempts > 0 ? 'text-warning' : 'text-textSecondary'
              }`}
              numberOfLines={1}
            >
              {stats.total_attempts > 0
                ? getWeakestAreaName(progress.weakest_area)
                : vi
                  ? 'Chưa có dữ liệu'
                  : 'No data yet'}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {vi ? 'Cần chú ý nhất' : 'Needs focus'}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-2">
              <Award size={16} color={colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary">
              {vi
                ? `${stats.best_streak} ngày`
                : `${stats.best_streak} ${stats.best_streak === 1 ? 'day' : 'days'}`}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {vi ? 'Chuỗi luyện dài nhất' : 'Longest streak'}
            </Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-2">
              <Compass size={16} color={colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary" numberOfLines={1}>
              {cefr && cefr.confidence !== 'LOW'
                ? cefr.estimated_level
                : vi
                  ? 'Chưa đủ dữ liệu'
                  : 'Not enough data'}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {cefr?.confidence
                ? vi
                  ? `Ước tính CEFR · tin cậy ${cefr.confidence}`
                  : `CEFR estimate · ${cefr.confidence} confidence`
                : vi
                  ? 'Ước tính CEFR'
                  : 'CEFR estimate'}
            </Text>
          </View>
        </View>
      </View>

      {/* Tiến trình 4 Năng lực Trụ cột */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <Text className="text-sm font-black text-textPrimary mb-3.5">
          {vi ? 'Tiến Trình Năng Lực Trụ Cột' : 'Core Speaking Pillars'}
        </Text>

        <View className="gap-3">
          {/* Phát âm */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Phát âm chuẩn xác (Pronunciation)' : 'Pronunciation accuracy'}
              </Text>
              <Text className="text-xs font-black text-primary">{Math.round(progress.pronunciation)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.pronunciation))}%` }}
              />
            </View>
          </View>

          {/* Lưu loát */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Độ trôi chảy & Tốc độ (Fluency)' : 'Fluency & pacing'}
              </Text>
              <Text className="text-xs font-black text-primary">{Math.round(progress.fluency)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.fluency))}%` }}
              />
            </View>
          </View>

          {/* Ngữ pháp */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Cấu trúc & Ngữ pháp khi nói' : 'Spoken grammar & structure'}
              </Text>
              <Text className="text-xs font-black text-primary">{Math.round(progress.grammar)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.grammar))}%` }}
              />
            </View>
          </View>

          {/* Từ vựng */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Vốn từ vựng khẩu ngữ (Vocabulary)' : 'Spoken vocabulary'}
              </Text>
              <Text className="text-xs font-black text-primary">{Math.round(progress.vocabulary)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-primary rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.vocabulary))}%` }}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Lăng kính Năng lực Nói: Controlled vs Spontaneous */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-2">
            <Compass size={18} color={colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {vi ? 'Lăng Kính Năng Lực Nói' : 'Speaking Modes Lens'}
            </Text>
          </View>
          <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
            <Text className="text-[10px] font-bold text-primary">
              {vi ? 'Sư phạm AI' : 'AI Pedagogy'}
            </Text>
          </View>
        </View>
        <Text className="text-[11px] text-textSecondary leading-4 mb-3.5">
          {vi
            ? 'So sánh giữa khả năng đọc có kịch bản mẫu (Controlled) và tự phản xạ ứng biến tức thì (Spontaneous).'
            : 'Compare scripted reading performance (Controlled) against real-time unscripted speaking (Spontaneous).'}
        </Text>

        <View className="gap-3">
          {/* Controlled */}
          <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Nói có định hướng (Controlled)' : 'Controlled Speaking'}
              </Text>
              <Text className="text-xs font-black text-primary">
                {controlledScore !== null ? `${controlledScore.toFixed(1)}/100` : '—'}
              </Text>
            </View>
            <View className="h-2 rounded-full bg-border/50 overflow-hidden mb-1.5">
              <View
                className="h-full bg-primary rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(0, controlledScore ?? 0))}%`,
                }}
              />
            </View>
            <Text className="text-[10px] text-textTertiary">
              {vi
                ? 'Đọc to đoạn văn (Part 1), Bắt chước (Shadowing)'
                : 'Read Aloud (Part 1), Shadowing'}
            </Text>
          </View>

          {/* Spontaneous */}
          <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-textPrimary">
                {vi ? 'Phản xạ tự do (Spontaneous)' : 'Spontaneous Speaking'}
              </Text>
              <Text className="text-xs font-black text-primary">
                {spontaneousScore !== null ? `${spontaneousScore.toFixed(1)}/100` : '—'}
              </Text>
            </View>
            <View className="h-2 rounded-full bg-border/50 overflow-hidden mb-1.5">
              <View
                className="h-full bg-primary/75 rounded-full"
                style={{
                  width: `${Math.min(100, Math.max(0, spontaneousScore ?? 0))}%`,
                }}
              />
            </View>
            <Text className="text-[10px] text-textTertiary">
              {vi
                ? 'Miêu tả tranh (Part 2), Trả lời câu hỏi (Part 3), Trình bày quan điểm (Part 5)'
                : 'Describe Picture (Part 2), Answer Questions (Part 3), Express Opinion (Part 5)'}
            </Text>
          </View>
        </View>
      </View>

      {/* Hiệu suất Luyện tập (Practice Efficiency) */}
      {practiceEff ? (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Award size={18} color={colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {vi ? 'Chỉ Số Hiệu Suất Nói' : 'Practice Efficiency'}
            </Text>
          </View>

          <View className="flex-row justify-around py-2 border-t border-b border-border/60">
            <View className="items-center">
              <Text className="text-xl font-black text-primary">
                {practiceEff.first_take_avg_score.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Lượt đầu tiên' : 'First take'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-success">
                {practiceEff.best_take_avg_score.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Lượt tốt nhất' : 'Best take'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text
                className={`text-xl font-black ${
                  practiceEff.score_gain_avg > 0 ? 'text-success' : 'text-primary'
                }`}
              >
                +{practiceEff.score_gain_avg.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Mức tiến bộ' : 'Score gain'}
              </Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Remedial Recommendations */}
      {remedialRecs.length > 0 ? (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Sparkles size={18} color={colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {vi ? 'Khắc Phục Điểm Yếu Gợi Ý' : 'Recommended Focus Areas'}
            </Text>
          </View>
          <View className="gap-2.5">
            {remedialRecs.slice(0, 3).map((rec, index) => (
              <View
                key={index}
                className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60 flex-row items-center justify-between"
              >
                <View className="flex-1 mr-2">
                  <Text className="text-xs font-bold text-textPrimary mb-0.5">{rec.title}</Text>
                  <Text className="text-[11px] text-textSecondary leading-4">{rec.reason_vi}</Text>
                </View>
                <TouchableOpacity
                  className="bg-primary px-3 py-1.5 rounded-xl"
                  onPress={onExploreExercises}
                  activeOpacity={0.8}
                >
                  <Text className="text-[11px] font-bold text-primaryForeground">
                    {vi ? 'Luyện' : 'Practice'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {/* Bài tập nổi bật đề xuất */}
      {featuredExercise ? (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-sm font-black text-textPrimary">
              {vi ? 'Bài Tập Đề Xuất Hôm Nay' : "Today's Recommended Exercise"}
            </Text>
            <View className="bg-primarySoft px-2 py-0.5 rounded-full border border-primary/20">
              <Text className="text-[10px] font-bold text-primary">
                {vi ? 'Dành cho bạn' : 'For you'}
              </Text>
            </View>
          </View>

          <Text className="text-base font-black text-textPrimary mb-1">
            {vi
              ? featuredExercise.title_vi || featuredExercise.title
              : featuredExercise.title || featuredExercise.title_vi}
          </Text>
          <Text className="text-xs text-textSecondary leading-5 mb-4" numberOfLines={2}>
            {vi
              ? featuredExercise.description_vi || featuredExercise.description || featuredExercise.prompt_text_en
              : featuredExercise.description || featuredExercise.prompt_text_en || featuredExercise.description_vi}
          </Text>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <View className="bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
                <Text className="text-[10px] font-bold text-textSecondary">
                  Part {featuredExercise.toeic_part || 1}
                </Text>
              </View>
              <View className="bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
                <Text className="text-[10px] font-bold text-textSecondary">
                  {featuredExercise.difficulty_level || 'MEDIUM'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className="flex-row items-center gap-1.5 bg-primary px-4 py-2.5 rounded-2xl shadow-sm"
              onPress={() => onStartExercise(featuredExercise)}
              activeOpacity={0.85}
            >
              <Play size={14} color={colors.primaryForeground} fill={colors.primaryForeground} />
              <Text className="text-xs font-bold text-primaryForeground">
                {vi ? 'Bắt đầu ngay' : 'Start now'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Shortcut bảng 44 âm IPA */}
      <TouchableOpacity
        onPress={() => router.push('/vocabulary/ipa')}
        className="bg-primarySoft border border-primary/20 p-4 rounded-3xl flex-row items-center justify-between shadow-xs mb-2"
        activeOpacity={0.85}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
            <Volume2 size={20} color={colors.primaryForeground} />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-black text-textPrimary">
              {vi ? 'Bảng Phiên Âm Quốc Tế IPA (44 Âm)' : 'Interactive IPA Chart (44 Sounds)'}
            </Text>
            <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
              {vi
                ? 'Luyện chuẩn khẩu hình và âm vị để tăng điểm Speaking phát âm'
                : 'Master mouth positions and phonemes to boost your pronunciation score'}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={colors.primary} />
      </TouchableOpacity>
    </ScrollView>
  )
}

