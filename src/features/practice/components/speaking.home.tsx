/**
 * @file speaking-home.tsx
 * @description Speaking Portal & Dashboard trí tuệ luyện nói trên Mobile
 */

import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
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
import { theme } from '@/styles/theme'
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
  onStartExercise: (exercise: BackendSpeakingExercise) => void
  onExploreExercises: () => void
}

export function SpeakingHome({
  stats,
  progress,
  userSpeakingProfile,
  exercises,
  onStartExercise,
  onExploreExercises,
}: SpeakingHomeProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const modesLens = userSpeakingProfile?.speaking_modes_lens
  const practiceEff = userSpeakingProfile?.practice_efficiency
  const remedialRecs = userSpeakingProfile?.remedial_recommendations || []

  // Gợi ý 1 bài tập tiêu biểu
  const featuredExercise = exercises.length > 0 ? exercises[0] : null

  const getWeakestAreaName = (area: string) => {
    switch (area) {
      case 'Pronunciation':
        return isVi ? 'Phát âm' : 'Pronunciation'
      case 'Fluency':
        return isVi ? 'Độ trôi chảy' : 'Fluency'
      case 'Grammar':
        return isVi ? 'Ngữ pháp' : 'Grammar'
      case 'Vocabulary':
        return isVi ? 'Từ vựng' : 'Vocabulary'
      default:
        return area || (isVi ? 'Đang cập nhật' : 'Updating')
    }
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-16"
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Welcome Card */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2 bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
            <Sparkles size={14} color={theme.colors.primary} />
            <Text className="text-xs font-black text-primary uppercase tracking-wider">
              AI Speech Coach
            </Text>
          </View>
        </View>

        <Text className="text-xl font-black text-textPrimary leading-7 mb-1.5">
          {isVi ? 'Luyện Nói & Phản Xạ Tiếng Anh' : 'English Speaking & Reflex Practice'}
        </Text>
        <Text className="text-xs text-textSecondary leading-5 mb-4">
          {isVi
            ? 'Phân tích giọng nói theo thời gian thực, đo độ chính xác ngữ âm, ngữ điệu và phát hiện lỗi tư duy dịch tiếng Việt.'
            : 'Real-time speech analysis measuring pronunciation accuracy, intonation, and direct-translation habits.'}
        </Text>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-primary py-3.5 px-5 rounded-2xl shadow-sm gap-2"
          onPress={onExploreExercises}
          activeOpacity={0.85}
        >
          <Layers size={16} color="#ffffff" />
          <Text className="text-xs font-black text-primaryForeground">
            {isVi ? 'Khám phá 5 Parts TOEIC & Dạng bài' : 'Explore 5 TOEIC Parts & Task Types'}
          </Text>
          <ChevronRight size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* 4 KPIs Cards */}
      <View className="grid grid-cols-2 gap-3 mb-4">
        <View className="flex-row gap-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center mb-2">
              <Mic size={16} color={theme.colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary">{stats.total_attempts}</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {isVi ? 'Tổng lượt nói' : 'Total Attempts'}
            </Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-emerald-500/10 items-center justify-center mb-2">
              <TrendingUp size={16} color="#10b981" />
            </View>
            <Text className="text-2xl font-black text-emerald-600">
              {stats.total_attempts > 0 ? stats.average_score.toFixed(1) : '--'}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {isVi ? 'Điểm trung bình' : 'Average Score'}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-3 mt-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-amber-500/10 items-center justify-center mb-2">
              <Clock size={16} color="#f59e0b" />
            </View>
            <Text className="text-2xl font-black text-textPrimary">{stats.total_practice_minutes}m</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {isVi ? 'Thời gian luyện' : 'Practice Time'}
            </Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-rose-500/10 items-center justify-center mb-2">
              <AlertCircle size={16} color="#f43f5e" />
            </View>
            <Text className="text-base font-black text-rose-600 numberOfLines={1}">
              {stats.total_attempts > 0 ? getWeakestAreaName(progress.weakest_area) : isVi ? 'Chưa có dữ liệu' : 'No data yet'}
            </Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">
              {isVi ? 'Cần chú ý nhất' : 'Focus Area'}
            </Text>
          </View>
        </View>
      </View>

      {/* Tiến trình 4 Năng lực Trụ cột */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <Text className="text-sm font-black text-textPrimary mb-3.5">
          {isVi ? 'Tiến Trình Năng Lực Trụ Cột' : 'Core Speaking Skills Progress'}
        </Text>

        <View className="gap-3">
          {/* Phát âm */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {isVi ? 'Phát âm chuẩn xác (Pronunciation)' : 'Pronunciation Accuracy'}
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
                {isVi ? 'Độ trôi chảy & Tốc độ (Fluency)' : 'Fluency & Pacing'}
              </Text>
              <Text className="text-xs font-black text-emerald-600">{Math.round(progress.fluency)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.fluency))}%` }}
              />
            </View>
          </View>

          {/* Ngữ pháp */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {isVi ? 'Cấu trúc & Ngữ pháp khi nói' : 'Spoken Grammar & Structure'}
              </Text>
              <Text className="text-xs font-black text-indigo-600">{Math.round(progress.grammar)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-indigo-500 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, progress.grammar))}%` }}
              />
            </View>
          </View>

          {/* Từ vựng */}
          <View>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-xs font-bold text-textPrimary">
                {isVi ? 'Vốn từ vựng khẩu ngữ (Vocabulary)' : 'Spoken Vocabulary'}
              </Text>
              <Text className="text-xs font-black text-amber-600">{Math.round(progress.vocabulary)}%</Text>
            </View>
            <View className="h-2 rounded-full bg-surfaceSubtle overflow-hidden">
              <View
                className="h-full bg-amber-500 rounded-full"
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
            <Compass size={18} color={theme.colors.ai} />
            <Text className="text-sm font-black text-textPrimary">
              {isVi ? 'Lăng Kính Năng Lực Nói' : 'Speaking Modes Lens'}
            </Text>
          </View>
          <View className="bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/20">
            <Text className="text-[10px] font-bold text-indigo-600">
              {isVi ? 'Sư phạm AI' : 'AI Pedagogy'}
            </Text>
          </View>
        </View>
        <Text className="text-[11px] text-textSecondary leading-4 mb-3.5">
          {isVi
            ? 'So sánh giữa khả năng đọc có kịch bản mẫu (Controlled) và tự phản xạ ứng biến tức thì (Spontaneous).'
            : 'Compare scripted speaking accuracy (Controlled) against real-time improvisation (Spontaneous).'}
        </Text>

        <View className="space-y-3 gap-3">
          {/* Controlled */}
          <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-textPrimary">
                {isVi ? 'Nói có định hướng (Controlled)' : 'Controlled Speaking'}
              </Text>
              <Text className="text-xs font-black text-indigo-600">
                {modesLens ? modesLens.controlled_avg_score.toFixed(1) : (stats.average_score || 80).toFixed(1)}/100
              </Text>
            </View>
            <View className="h-2 rounded-full bg-border/50 overflow-hidden mb-1.5">
              <View
                className="h-full bg-indigo-500 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    modesLens ? modesLens.controlled_avg_score : stats.average_score || 80
                  )}%`,
                }}
              />
            </View>
            <Text className="text-[10px] text-textTertiary">
              {isVi ? 'Đọc to đoạn văn (Part 1), Bắt chước (Shadowing)' : 'Read Aloud (Part 1), Shadowing'}
            </Text>
          </View>

          {/* Spontaneous */}
          <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-textPrimary">
                {isVi ? 'Phản xạ tự do (Spontaneous)' : 'Spontaneous Speaking'}
              </Text>
              <Text className="text-xs font-black text-amber-600">
                {modesLens ? modesLens.spontaneous_avg_score.toFixed(1) : (stats.average_score ? stats.average_score * 0.9 : 75).toFixed(1)}/100
              </Text>
            </View>
            <View className="h-2 rounded-full bg-border/50 overflow-hidden mb-1.5">
              <View
                className="h-full bg-amber-500 rounded-full"
                style={{
                  width: `${Math.min(
                    100,
                    modesLens ? modesLens.spontaneous_avg_score : (stats.average_score ? stats.average_score * 0.9 : 75)
                  )}%`,
                }}
              />
            </View>
            <Text className="text-[10px] text-textTertiary">
              {isVi
                ? 'Miêu tả tranh (Part 2), Trả lời câu hỏi (Part 3), Trình bày quan điểm (Part 5)'
                : 'Describe a Picture (Part 2), Respond to Questions (Part 3), Express an Opinion (Part 5)'}
            </Text>
          </View>
        </View>
      </View>

      {/* Hiệu suất Luyện tập (Practice Efficiency) */}
      {practiceEff && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Award size={18} color="#10b981" />
            <Text className="text-sm font-black text-textPrimary">
              {isVi ? 'Chỉ Số Hiệu Suất Nói' : 'Speaking Efficiency Metrics'}
            </Text>
          </View>

          <View className="flex-row justify-around py-2 border-t border-b border-border/60">
            <View className="items-center">
              <Text className="text-xl font-black text-primary">
                {practiceEff.first_take_avg_score.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Lượt đầu tiên' : 'First Take'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-emerald-600">
                {practiceEff.best_take_avg_score.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Lượt tốt nhất' : 'Best Take'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-indigo-600">
                +{practiceEff.score_gain_avg.toFixed(1)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Mức tiến bộ' : 'Score Gain'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Remedial Recommendations */}
      {remedialRecs.length > 0 && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center gap-2 mb-3">
            <Sparkles size={18} color={theme.colors.ai} />
            <Text className="text-sm font-black text-textPrimary">
              {isVi ? 'Khắc Phục Điểm Yếu Gợi Ý' : 'Recommended Skill Fixes'}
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
                    {isVi ? 'Luyện' : 'Practice'}
                  </Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Bài tập nổi bật đề xuất */}
      {featuredExercise && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-sm font-black text-textPrimary">
              {isVi ? 'Bài Tập Đề Xuất Hôm Nay' : 'Recommended Exercise Today'}
            </Text>
            <View className="bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <Text className="text-[10px] font-bold text-emerald-600">
                {isVi ? 'Dành cho bạn' : 'For you'}
              </Text>
            </View>
          </View>

          <Text className="text-base font-black text-textPrimary mb-1">
            {isVi ? featuredExercise.title_vi || featuredExercise.title : featuredExercise.title || featuredExercise.title_vi}
          </Text>
          <Text className="text-xs text-textSecondary leading-5 mb-4" numberOfLines={2}>
            {isVi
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
              <Play size={14} color="#ffffff" fill="#ffffff" />
              <Text className="text-xs font-bold text-primaryForeground">
                {isVi ? 'Bắt đầu ngay' : 'Start Now'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Shortcut bảng 44 âm IPA */}
      <TouchableOpacity
        onPress={() => router.push('/vocabulary/ipa')}
        className="bg-primary/10 border border-primary/20 p-4 rounded-3xl flex-row items-center justify-between shadow-xs mb-2"
        activeOpacity={0.85}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
            <Volume2 size={20} color="#ffffff" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-black text-textPrimary">
              {isVi ? 'Bảng Phiên Âm Quốc Tế IPA (44 Âm)' : 'IPA Phonetic Chart (44 Sounds)'}
            </Text>
            <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
              {isVi
                ? 'Luyện chuẩn khẩu hình và âm vị để tăng điểm Speaking phát âm'
                : 'Master mouth shape and phonemes to boost your Speaking pronunciation score'}
            </Text>
          </View>
        </View>
        <ChevronRight size={18} color={theme.colors.primary} />
      </TouchableOpacity>
    </ScrollView>
  )
}

