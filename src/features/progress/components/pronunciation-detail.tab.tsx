// Component hiển thị chi tiết năng lực Ngữ âm & Bảng phiên âm quốc tế IPA trên thiết bị di động
import { useMemo } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router } from 'expo-router'
import {
  Volume2,
  Award,
  Target,
  Sparkles,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  History,
  TrendingUp,
  ChevronRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  usePhonemeMasteryQuery,
  usePronunciationAnalyticsQuery,
} from '@/features/practice/hooks/use.pronunciation.query'

const ALL_44_PHONEMES = [
  // Monophthongs (12)
  { symbol: 'iː', type: 'VOWEL' },
  { symbol: 'ɪ', type: 'VOWEL' },
  { symbol: 'ʊ', type: 'VOWEL' },
  { symbol: 'uː', type: 'VOWEL' },
  { symbol: 'e', type: 'VOWEL' },
  { symbol: 'ə', type: 'VOWEL' },
  { symbol: 'ɜː', type: 'VOWEL' },
  { symbol: 'ɔː', type: 'VOWEL' },
  { symbol: 'æ', type: 'VOWEL' },
  { symbol: 'ʌ', type: 'VOWEL' },
  { symbol: 'ɑː', type: 'VOWEL' },
  { symbol: 'ɒ', type: 'VOWEL' },
  // Diphthongs (8)
  { symbol: 'ɪə', type: 'DIPHTHONG' },
  { symbol: 'eɪ', type: 'DIPHTHONG' },
  { symbol: 'ʊə', type: 'DIPHTHONG' },
  { symbol: 'ɔɪ', type: 'DIPHTHONG' },
  { symbol: 'əʊ', type: 'DIPHTHONG' },
  { symbol: 'eə', type: 'DIPHTHONG' },
  { symbol: 'aɪ', type: 'DIPHTHONG' },
  { symbol: 'aʊ', type: 'DIPHTHONG' },
  // Consonants (24)
  { symbol: 'p', type: 'CONSONANT' },
  { symbol: 'b', type: 'CONSONANT' },
  { symbol: 't', type: 'CONSONANT' },
  { symbol: 'd', type: 'CONSONANT' },
  { symbol: 'tʃ', type: 'CONSONANT' },
  { symbol: 'dʒ', type: 'CONSONANT' },
  { symbol: 'k', type: 'CONSONANT' },
  { symbol: 'g', type: 'CONSONANT' },
  { symbol: 'f', type: 'CONSONANT' },
  { symbol: 'v', type: 'CONSONANT' },
  { symbol: 'θ', type: 'CONSONANT' },
  { symbol: 'ð', type: 'CONSONANT' },
  { symbol: 's', type: 'CONSONANT' },
  { symbol: 'z', type: 'CONSONANT' },
  { symbol: 'ʃ', type: 'CONSONANT' },
  { symbol: 'ʒ', type: 'CONSONANT' },
  { symbol: 'm', type: 'CONSONANT' },
  { symbol: 'n', type: 'CONSONANT' },
  { symbol: 'ŋ', type: 'CONSONANT' },
  { symbol: 'h', type: 'CONSONANT' },
  { symbol: 'l', type: 'CONSONANT' },
  { symbol: 'r', type: 'CONSONANT' },
  { symbol: 'w', type: 'CONSONANT' },
  { symbol: 'j', type: 'CONSONANT' },
]

import type { TimePeriod } from '@/features/progress/types/progress.types'

interface PronunciationDetailTabProps {
  userId: string
  period?: TimePeriod
}

export function PronunciationDetailTab({ userId, period = 'all' }: PronunciationDetailTabProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const { data: masteryData, isLoading: isMasteryLoading } = usePhonemeMasteryQuery(userId)
  const { data: analyticsData, isLoading: isAnalyticsLoading } = usePronunciationAnalyticsQuery(userId, true, period)

  const isLoading = isMasteryLoading || isAnalyticsLoading

  const metrics = useMemo(() => {
    const skillsMap = masteryData?.phoneme_skills || {}
    const skillsList = Object.values(skillsMap)

    let mastered = 0
    let strong = 0
    let developing = 0
    let weak = 0
    let totalAttempts = 0
    let perceptionSum = 0
    let recognitionSum = 0
    let ratedCount = 0

    for (const item of skillsList) {
      if (item.mastery_score >= 85 || item.status === 'MASTERED') mastered++
      else if (item.mastery_score >= 70 || item.status === 'STRONG') strong++
      else if (item.mastery_score >= 30 || item.status === 'DEVELOPING') developing++
      else if (item.mastery_score > 0) weak++

      if (item.evidence_stats?.total_attempts) {
        totalAttempts += item.evidence_stats.total_attempts
      }
      if (item.mastery_score > 0) {
        perceptionSum += item.perception_score || 0
        recognitionSum += item.recognition_score || 0
        ratedCount++
      }
    }

    const unpracticed = Math.max(0, 44 - (mastered + strong + developing + weak))
    const avgPerception = ratedCount > 0 ? Math.round(perceptionSum / ratedCount) : 0
    const avgRecognition = ratedCount > 0 ? Math.round(recognitionSum / ratedCount) : 0
    const masteredPercent = Math.round(((mastered + strong) / 44) * 100)

    return {
      mastered,
      strong,
      developing,
      weak,
      unpracticed,
      totalAttempts,
      avgPerception,
      avgRecognition,
      masteredPercent,
      skillsMap,
    }
  }, [masteryData])

  if (isLoading) {
    return (
      <View className="py-12 items-center justify-center">
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-2 text-xs text-textSecondary font-medium">
          {isVietnamese ? 'Đang tổng hợp dữ liệu Ngữ âm IPA...' : 'Loading pronunciation data...'}
        </Text>
      </View>
    )
  }

  const chronicErrors = analyticsData?.chronic_phonemes || []

  return (
    <View className="gap-4">
      {/* 1. Header Banner */}
      <View className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-4 shadow-xs">
        <View className="flex-row items-center gap-3 mb-2">
          <View className="w-11 h-11 rounded-2xl bg-amber-500/20 items-center justify-center">
            <Volume2 size={22} color="#d97706" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Năng lực Ngữ âm & Bảng âm IPA' : 'Phoneme Mastery & IPA'}
            </Text>
            <Text className="text-[11px] text-textSecondary mt-0.5">
              {isVietnamese
                ? 'Làm chủ 44 âm quốc tế qua mô hình phân biệt âm & nhận diện ký tự'
                : 'Master 44 English sounds via perception and symbol recognition'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/vocabulary/ipa')}
          className="mt-2 bg-primary py-2.5 px-4 rounded-xl flex-row items-center justify-center gap-2 shadow-xs"
          activeOpacity={0.85}
        >
          <BookOpen size={14} color="#ffffff" />
          <Text className="text-xs font-black text-white">
            {isVietnamese ? 'Mở Bảng tra cứu 44 âm' : 'Open 44 IPA Chart'}
          </Text>
          <ChevronRight size={14} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* 2. Bốn thẻ chỉ số cốt lõi */}
      <View className="flex-row gap-2.5">
        <View className="flex-1 bg-surface rounded-2xl p-3 border border-border/70 shadow-xs">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Award size={13} color="#f59e0b" />
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Làm chủ vững' : 'Mastered'}
            </Text>
          </View>
          <Text className="text-xl font-black text-textPrimary">
            {metrics.mastered + metrics.strong} <Text className="text-xs text-textTertiary font-normal">/ 44</Text>
          </Text>
          <Text className="text-[10px] font-bold text-emerald-600 mt-1">
            {metrics.masteredPercent}% {isVietnamese ? 'bảng âm' : 'of chart'}
          </Text>
        </View>

        <View className="flex-1 bg-surface rounded-2xl p-3 border border-border/70 shadow-xs">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Target size={13} color="#0284c7" />
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Nghe phân biệt' : 'Perception'}
            </Text>
          </View>
          <Text className="text-xl font-black text-primary">
            {metrics.avgPerception}%
          </Text>
          <Text className="text-[10px] text-textTertiary mt-1" numberOfLines={1}>
            {isVietnamese ? 'Minimal Pair' : 'Audio reflex'}
          </Text>
        </View>
      </View>

      <View className="flex-row gap-2.5">
        <View className="flex-1 bg-surface rounded-2xl p-3 border border-border/70 shadow-xs">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Sparkles size={13} color="#9333ea" />
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Nhận diện chữ' : 'Recognition'}
            </Text>
          </View>
          <Text className="text-xl font-black text-textPrimary">
            {metrics.avgRecognition}%
          </Text>
          <Text className="text-[10px] text-textTertiary mt-1" numberOfLines={1}>
            {isVietnamese ? 'Chữ -> Phiên âm' : 'Word to Sound'}
          </Text>
        </View>

        <View className="flex-1 bg-surface rounded-2xl p-3 border border-border/70 shadow-xs">
          <View className="flex-row items-center gap-1.5 mb-1">
            <TrendingUp size={13} color="#059669" />
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Lượt câu làm' : 'Attempts'}
            </Text>
          </View>
          <Text className="text-xl font-black text-textPrimary">
            {analyticsData?.behavior_stats?.total_attempts ?? 0} <Text className="text-xs text-textTertiary font-normal">{isVietnamese ? 'lượt' : 'attempts'}</Text>
          </Text>
          <Text className="text-[10px] text-textTertiary mt-1" numberOfLines={1}>
            {isVietnamese ? 'Bằng chứng thực' : 'Practice proof'}
          </Text>
        </View>
      </View>

      {/* 3. Phân bổ tiến độ 44 âm (Stacked Progress Bar) */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-xs font-black text-textPrimary">
            {isVietnamese ? 'Phân bổ năng lực 44 âm vị' : '44 Phonemes Distribution'}
          </Text>
          <Text className="text-[11px] font-bold text-primary">
            {metrics.mastered + metrics.strong + metrics.developing + metrics.weak}/44 {isVietnamese ? 'đã chạm' : 'started'}
          </Text>
        </View>

        {/* Thanh thanh tiến độ đa đoạn */}
        <View className="h-2.5 w-full bg-surfaceSubtle rounded-full overflow-hidden flex-row border border-border/60">
          <View
            className="h-full bg-emerald-500"
            style={{ width: `${(metrics.mastered / 44) * 100}%` }}
          />
          <View
            className="h-full bg-blue-500"
            style={{ width: `${(metrics.strong / 44) * 100}%` }}
          />
          <View
            className="h-full bg-amber-500"
            style={{ width: `${(metrics.developing / 44) * 100}%` }}
          />
          <View
            className="h-full bg-orange-500"
            style={{ width: `${(metrics.weak / 44) * 100}%` }}
          />
        </View>

        {/* Chú thích màu */}
        <View className="flex-row flex-wrap gap-2.5 mt-3">
          <View className="flex-row items-center gap-1">
            <View className="w-2 h-2 rounded-full bg-emerald-500" />
            <Text className="text-[10px] text-textSecondary">
              Mastered ({metrics.mastered})
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <View className="w-2 h-2 rounded-full bg-blue-500" />
            <Text className="text-[10px] text-textSecondary">
              Strong ({metrics.strong})
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <View className="w-2 h-2 rounded-full bg-amber-500" />
            <Text className="text-[10px] text-textSecondary">
              Developing ({metrics.developing})
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <View className="w-2 h-2 rounded-full bg-orange-500" />
            <Text className="text-[10px] text-textSecondary">
              Weak ({metrics.weak})
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            <View className="w-2 h-2 rounded-full bg-border" />
            <Text className="text-[10px] text-textTertiary">
              Chưa luyện ({metrics.unpracticed})
            </Text>
          </View>
        </View>
      </View>

      {/* 4. Lưới ma trận 44 âm (Heatmap 44 âm vị) */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-xs font-black text-textPrimary">
            {isVietnamese ? 'Lưới tổng quan 44 âm vị (Chạm để luyện)' : '44 Phonemes Heatmap'}
          </Text>
          <Text className="text-[10px] text-textTertiary">
            {isVietnamese ? 'Chạm để luyện' : 'Tap to practice'}
          </Text>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-2">
          {ALL_44_PHONEMES.map((item) => {
            const cleanSym = item.symbol.replace(/^\/+|\/+$/g, '')
            const skill =
              metrics.skillsMap[`/${cleanSym}/`] ||
              metrics.skillsMap[cleanSym] ||
              metrics.skillsMap[item.symbol]

            const score = skill?.mastery_score || 0
            const status = skill?.status || 'NOT_STARTED'

            let bgBorder = 'border-border/60 bg-surfaceSubtle'
            let textColor = 'text-textTertiary'
            if (score >= 85 || status === 'MASTERED') {
              bgBorder = 'border-emerald-500/40 bg-emerald-500/10'
              textColor = 'text-emerald-600'
            } else if (score >= 70 || status === 'STRONG') {
              bgBorder = 'border-blue-500/40 bg-blue-500/10'
              textColor = 'text-blue-600'
            } else if (score >= 30 || status === 'DEVELOPING') {
              bgBorder = 'border-amber-500/40 bg-amber-500/10'
              textColor = 'text-amber-600'
            } else if (score > 0) {
              bgBorder = 'border-orange-500/40 bg-orange-500/10'
              textColor = 'text-orange-600'
            }

            return (
              <TouchableOpacity
                key={item.symbol}
                onPress={() =>
                  router.push(
                    `/vocabulary/ipa?phoneme=${encodeURIComponent(cleanSym)}&action=practice` as any
                  )
                }
                className={`w-[15%] py-2 items-center justify-center rounded-xl border ${bgBorder}`}
                activeOpacity={0.7}
              >
                <Text className={`font-mono text-xs font-black ${textColor}`}>
                  /{item.symbol}/
                </Text>
                <Text className="text-[8px] font-bold text-textTertiary mt-0.5">
                  {score > 0 ? `${score}%` : '—'}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      {/* 5. Chẩn đoán Điểm yếu Ngữ âm & Cặp âm hay nhầm lẫn */}
      {chronicErrors.length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center gap-2 mb-3">
            <AlertTriangle size={15} color="#ea580c" />
            <Text className="text-xs font-black text-textPrimary">
              {isVietnamese ? 'Cặp âm hay nhầm lẫn từ bài Speaking' : 'Chronic Speaking Confusion Pairs'}
            </Text>
          </View>

          <View className="gap-2">
            {chronicErrors.slice(0, 4).map((err: any, idx: number) => {
              const exp = (err.expected || err.expected_phoneme || '').replace(/^\/+|\/+$/g, '')
              const act = (err.actual || err.actual_phoneme || '').replace(/^\/+|\/+$/g, '')
              const freq = err.frequency || 1

              return (
                <View
                  key={idx}
                  className="bg-surfaceSubtle rounded-2xl p-3 border border-border/60 flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-1.5 font-mono">
                    <View className="bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      <Text className="font-mono text-xs font-bold text-emerald-600">
                        /{exp}/
                      </Text>
                    </View>
                    <Text className="text-[10px] text-textTertiary">
                      {isVietnamese ? 'nhầm sang' : 'confused with'}
                    </Text>
                    <View className="bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      <Text className="font-mono text-xs font-bold text-rose-600">
                        /{act}/
                      </Text>
                    </View>
                    <Text className="text-[9px] font-bold text-error ml-1">
                      ({freq} {isVietnamese ? 'lần' : 'times'})
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      router.push(
                        `/vocabulary/ipa?phoneme=${encodeURIComponent(exp)}&action=practice` as any
                      )
                    }
                    className="flex-row items-center gap-1 bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20"
                    activeOpacity={0.7}
                  >
                    <RotateCcw size={10} color={theme.colors.primary} />
                    <Text className="text-[10px] font-bold text-primary">
                      {isVietnamese ? 'Luyện lại' : 'Fix'}
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            })}
          </View>
        </View>
      )}

      {/* 6. Hành vi & Thói quen Thực hành */}
      {analyticsData?.behavior_stats && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center gap-2 mb-3">
            <Volume2 size={15} color="#3b82f6" />
            <Text className="text-xs font-black text-textPrimary">
              {isVietnamese ? 'Hành vi & Tốc độ Phản xạ Ngữ âm' : 'Phoneme Speed & Behavior'}
            </Text>
          </View>

          <View className="flex-row gap-2.5">
            <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {isVietnamese ? 'NGHE LẠI TB' : 'AVG REPLAYS'}
              </Text>
              <Text className="text-lg font-black text-primary mt-0.5">
                {analyticsData.behavior_stats.total_attempts ? analyticsData.behavior_stats.avg_replays_per_question : '--'} <Text className="text-[10px] font-normal text-textTertiary">lần</Text>
              </Text>
            </View>

            <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {isVietnamese ? 'TỐC ĐỘ PHẢN XẠ' : 'AVG SPEED'}
              </Text>
              <Text className="text-lg font-black text-amber-500 mt-0.5">
                {analyticsData.behavior_stats.total_attempts ? analyticsData.behavior_stats.avg_time_spent_seconds : '--'} <Text className="text-[10px] font-normal text-textTertiary">giây</Text>
              </Text>
            </View>

            <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {isVietnamese ? 'ĐÚNG LẦN ĐẦU' : 'FIRST-LISTEN'}
              </Text>
              <Text className="text-lg font-black text-emerald-500 mt-0.5">
                {analyticsData.behavior_stats.total_attempts ? `${analyticsData.behavior_stats.first_listen_accuracy}%` : '--'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* 7. Lịch sử làm bài gần nhất */}
      {analyticsData?.recent_history && analyticsData.recent_history.length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center gap-2 mb-3">
            <History size={15} color="#8b5cf6" />
            <Text className="text-xs font-black text-textPrimary">
              {isVietnamese ? 'Lịch sử luyện tập gần đây' : 'Recent Attempts'}
            </Text>
          </View>

          <View className="gap-2">
            {analyticsData.recent_history.slice(0, 5).map((att) => (
              <View
                key={att._id}
                className="bg-surfaceSubtle rounded-xl p-2.5 border border-border/60 flex-row items-center justify-between"
              >
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-1.5 mb-0.5">
                    <Text className="font-mono text-xs font-bold text-primary">
                      /{att.target_phonemes?.join(', ')}/
                    </Text>
                    {att.target_words?.[0] ? (
                      <Text className="text-[11px] text-textSecondary">
                        ({att.target_words[0]})
                      </Text>
                    ) : null}
                  </View>
                  <Text className="text-[10px] text-textTertiary">
                    {att.exercise_type === 'MINIMAL_PAIR_LISTEN'
                      ? isVietnamese ? 'Cặp âm tối thiểu' : 'Minimal Pair'
                      : isVietnamese ? 'Nhận diện âm' : 'Perception'}
                    {' • '}
                    {att.audio_replays_count || 1} {isVietnamese ? 'lần nghe' : 'replays'}
                  </Text>
                </View>

                <View
                  className={`px-2 py-0.5 rounded-full ${
                    att.is_correct ? 'bg-successSoft' : 'bg-errorSoft'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-black ${
                      att.is_correct ? 'text-success' : 'text-error'
                    }`}
                  >
                    {att.is_correct ? (isVietnamese ? 'Đúng' : 'Correct') : (isVietnamese ? 'Sai' : 'Wrong')}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  )
}

