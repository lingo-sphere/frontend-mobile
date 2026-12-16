// Màn hình Trung tâm Luyện tập tập trung vào 4 kỹ năng cốt lõi, Ngữ pháp, Phòng thi TOEIC và Sổ lỗi sai
import { useMemo, useState } from 'react'
import { View, Text, ScrollView, RefreshControl, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  Headphones,
  Mic,
  PenTool,
  BookOpenCheck,
  BookOpen,
  RotateCcw,
  TrendingUp,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
import {
  PracticeExamHeroCard,
  PracticeRowCard,
  PracticeSkillTile,
} from '@/features/practice/components/practice.hub.cards'
import {
  useAllPracticeDailyLimits,
  type PracticeLimitCounter,
} from '@/features/practice/hooks/use.practice.daily.limit'

type PracticeModuleId =
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'writing'
  | 'grammar'
  | 'toeic'
  | 'mistakes'

export default function PracticeScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const [refreshing, setRefreshing] = useState(false)
  const { limits, refetchAll } = useAllPracticeDailyLimits()

  const onRefresh = () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    refetchAll()
    setRefreshing(false)
  }

  const handlePressModule = (id: PracticeModuleId) => {
    if (id === 'toeic') router.push('/placement-test')
    else if (id === 'listening') router.push('/practice/listening')
    else if (id === 'speaking') router.push('/practice/speaking')
    else if (id === 'reading') router.push('/practice/reading')
    else if (id === 'writing') router.push('/practice/writing')
    else if (id === 'grammar') router.push('/practice/grammar')
    else if (id === 'mistakes') router.push('/practice/mistakes')
  }

  const startLabel = isVi ? 'Bắt đầu luyện' : 'Start practicing'
  const formatLimitStat = (counter?: PracticeLimitCounter) => {
    if (!counter) return startLabel
    if (counter.is_unlimited) return isVi ? 'VIP · Không giới hạn' : 'VIP · Unlimited'
    const remaining = Math.max(0, counter.remaining ?? 0)
    const limit = counter.limit ?? 5
    if (remaining === 0) return isVi ? `Hết lượt hôm nay (0/${limit})` : `0/${limit} left today`
    return isVi ? `Còn ${remaining}/${limit} lượt hôm nay` : `${remaining}/${limit} left today`
  }

  const fourSkills = useMemo(
    () => [
      {
        id: 'listening' as const,
        title: isVi ? 'Luyện nghe' : 'Listening',
        subtitle: isVi ? 'Nghe chép & phản xạ Part 1–4' : 'Dictation & audio Part 1–4',
        statLabel: formatLimitStat(limits.LISTENING),
        icon: Headphones,
        accent: isDark ? '#818CF8' : '#2B35CE',
        accentBg: isDark ? 'rgba(79, 70, 229, 0.22)' : '#EEF2FF',
      },
      {
        id: 'speaking' as const,
        title: isVi ? 'Luyện nói' : 'Speaking',
        subtitle: isVi ? 'Hội thoại & chấm phát âm' : 'Dialogue & pronunciation',
        statLabel: formatLimitStat(limits.SPEAKING),
        icon: Mic,
        accent: isDark ? '#C084FC' : '#7C3AED',
        accentBg: isDark ? 'rgba(147, 51, 234, 0.22)' : '#F5F3FF',
      },
      {
        id: 'reading' as const,
        title: isVi ? 'Luyện đọc' : 'Reading',
        subtitle: isVi ? 'Đọc hiểu đoạn văn Part 6 & 7' : 'Passages Part 6 & 7',
        statLabel: formatLimitStat(limits.READING),
        icon: BookOpen,
        accent: isDark ? '#38BDF8' : '#0284C7',
        accentBg: isDark ? 'rgba(2, 132, 199, 0.22)' : '#F0F9FF',
      },
      {
        id: 'writing' as const,
        title: isVi ? 'Luyện viết' : 'Writing',
        subtitle: isVi ? 'Viết câu, email & chữa lỗi' : 'Sentences, email & review',
        statLabel: formatLimitStat(limits.WRITING),
        icon: PenTool,
        accent: isDark ? '#FB923C' : '#EA580C',
        accentBg: isDark ? 'rgba(234, 88, 12, 0.22)' : '#FFF7ED',
      },
    ],
    [isVi, isDark, startLabel, limits.LISTENING, limits.SPEAKING, limits.READING, limits.WRITING],
  )

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28, gap: 18 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Text
            style={{
              flex: 1,
              fontSize: 22,
              fontWeight: '900',
              color: colors.textPrimary,
              letterSpacing: -0.4,
            }}
            numberOfLines={1}
          >
            {t('practice.practiceCenterTitle')}
          </Text>
          <TouchableOpacity
            onPress={showProgressWebNotice}
            activeOpacity={0.78}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              backgroundColor: colors.primarySoft,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(129, 140, 248, 0.3)' : 'rgba(43, 53, 206, 0.14)',
            }}
          >
            <TrendingUp size={13} color={colors.primary} strokeWidth={2.4} />
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
              {isVi ? 'Tiến độ · Web' : 'Web Stats'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={{ gap: 10 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Kỹ năng cốt lõi' : 'Core Skills'}
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 }}>
            {fourSkills.map((skill) => (
              <PracticeSkillTile
                key={skill.id}
                title={skill.title}
                subtitle={skill.subtitle}
                statLabel={skill.statLabel}
                icon={skill.icon}
                accent={skill.accent}
                accentBg={skill.accentBg}
                onPress={() => handlePressModule(skill.id)}
              />
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Củng cố & Ôn lỗi' : 'Review & Grammar'}
          </Text>

          <PracticeRowCard
            title={t('practice.grammarKeyTitle')}
            subtitle={isVi ? 'Chủ điểm trọng tâm Part 5 & 6' : 'Key grammar topics for Part 5 & 6'}
            statLabel={formatLimitStat(limits.GRAMMAR)}
            icon={BookOpenCheck}
            accent={isDark ? '#2DD4BF' : '#0D9488'}
            accentBg={isDark ? 'rgba(13, 148, 136, 0.22)' : '#F0FDFA'}
            onPress={() => handlePressModule('grammar')}
          />

          <PracticeRowCard
            title={t('practice.mistakesNotebook')}
            subtitle={t('practice.mistakesNotebookDesc')}
            icon={RotateCcw}
            accent={isDark ? '#FBBF24' : '#D97706'}
            accentBg={isDark ? 'rgba(217, 119, 6, 0.22)' : '#FFFBEB'}
            onPress={() => handlePressModule('mistakes')}
          />
        </View>

        <View style={{ gap: 10 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.25,
            }}
          >
            {isVi ? 'Kiểm tra năng lực' : 'Assessment'}
          </Text>

          <PracticeExamHeroCard
            title={t('practice.toeicOnlineRoom')}
            description={t('practice.toeicOnlineRoomDesc')}
            specLine={`${t('practice.oneTwentyMins')} · ${t('practice.twoHundredQuestions')} · ${t('practice.scale990')}`}
            ctaLabel={isVi ? 'Làm bài đánh giá đầu vào' : 'Take Placement Test'}
            onPress={() => handlePressModule('toeic')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
