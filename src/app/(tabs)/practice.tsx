// Màn hình Trung tâm Luyện tập dạng lưới Bento 4 kỹ năng, ngữ pháp trọng điểm, phòng thi ETS và công cụ phân tích
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, { Easing, FadeInDown } from 'react-native-reanimated'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  Headphones,
  Mic,
  PenTool,
  CheckCircle2,
  BookOpenCheck,
  BookOpen,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'
import {
  PracticeExamArenaCard,
  PracticeGrammarRibbon,
  PracticeSkillBentoTile,
  PracticeUtilityBentoTile,
  type BentoTone,
} from '@/features/practice/components/practice.hub.cards'

type PracticeModuleId =
  | 'listening'
  | 'speaking'
  | 'reading'
  | 'writing'
  | 'grammar'
  | 'toeic'
  | 'mistakes'
  | 'progress'

const ENTER_EASING = Easing.bezier(0.22, 1, 0.36, 1)

function createBentoTones(isDark: boolean): Record<
  'indigo' | 'violet' | 'sky' | 'orange' | 'teal' | 'amber',
  BentoTone
> {
  if (isDark) {
    return {
      indigo: {
        accent: '#818CF8',
        cardBg: 'rgba(49, 46, 129, 0.24)',
        cardBorder: 'rgba(129, 140, 248, 0.32)',
        iconBg: 'rgba(79, 70, 229, 0.28)',
        iconBorder: 'rgba(129, 140, 248, 0.42)',
        badgeBg: 'rgba(79, 70, 229, 0.32)',
        badgeText: '#C7D2FE',
        ctaBg: '#4F46E5',
        ctaText: '#A5B4FC',
      },
      violet: {
        accent: '#C084FC',
        cardBg: 'rgba(88, 28, 135, 0.24)',
        cardBorder: 'rgba(192, 132, 252, 0.32)',
        iconBg: 'rgba(147, 51, 234, 0.28)',
        iconBorder: 'rgba(192, 132, 252, 0.42)',
        badgeBg: 'rgba(147, 51, 234, 0.32)',
        badgeText: '#E9D5FF',
        ctaBg: '#9333EA',
        ctaText: '#D8B4FE',
      },
      sky: {
        accent: '#38BDF8',
        cardBg: 'rgba(12, 74, 110, 0.26)',
        cardBorder: 'rgba(56, 189, 248, 0.32)',
        iconBg: 'rgba(2, 132, 199, 0.28)',
        iconBorder: 'rgba(56, 189, 248, 0.42)',
        badgeBg: 'rgba(2, 132, 199, 0.32)',
        badgeText: '#BAE6FD',
        ctaBg: '#0284C7',
        ctaText: '#7DD3FC',
      },
      orange: {
        accent: '#FB923C',
        cardBg: 'rgba(124, 45, 18, 0.25)',
        cardBorder: 'rgba(251, 146, 60, 0.32)',
        iconBg: 'rgba(234, 88, 12, 0.28)',
        iconBorder: 'rgba(251, 146, 60, 0.42)',
        badgeBg: 'rgba(234, 88, 12, 0.32)',
        badgeText: '#FED7AA',
        ctaBg: '#EA580C',
        ctaText: '#FDBA74',
      },
      teal: {
        accent: '#2DD4BF',
        cardBg: 'rgba(19, 78, 74, 0.26)',
        cardBorder: 'rgba(45, 212, 191, 0.32)',
        iconBg: 'rgba(13, 148, 136, 0.28)',
        iconBorder: 'rgba(45, 212, 191, 0.42)',
        badgeBg: 'rgba(13, 148, 136, 0.32)',
        badgeText: '#99F6E4',
        ctaBg: '#0D9488',
        ctaText: '#5EEAD4',
      },
      amber: {
        accent: '#FBBF24',
        cardBg: 'rgba(120, 53, 15, 0.24)',
        cardBorder: 'rgba(251, 191, 36, 0.32)',
        iconBg: 'rgba(217, 119, 6, 0.28)',
        iconBorder: 'rgba(251, 191, 36, 0.42)',
        badgeBg: 'rgba(217, 119, 6, 0.32)',
        badgeText: '#FDE68A',
        ctaBg: '#D97706',
        ctaText: '#FCD34D',
      },
    }
  }

  return {
    indigo: {
      accent: '#2B35CE',
      cardBg: '#F4F6FF',
      cardBorder: '#D5DCFF',
      iconBg: '#E6EBFF',
      iconBorder: '#C7D2FE',
      badgeBg: '#E0E7FF',
      badgeText: '#2B35CE',
      ctaBg: '#2B35CE',
      ctaText: '#2B35CE',
    },
    violet: {
      accent: '#7C3AED',
      cardBg: '#FAF5FF',
      cardBorder: '#E9D5FF',
      iconBg: '#F3E8FF',
      iconBorder: '#DDD6FE',
      badgeBg: '#EDE9FE',
      badgeText: '#6D28D9',
      ctaBg: '#7C3AED',
      ctaText: '#6D28D9',
    },
    sky: {
      accent: '#0284C7',
      cardBg: '#F0F9FF',
      cardBorder: '#BAE6FD',
      iconBg: '#E0F2FE',
      iconBorder: '#7DD3FC',
      badgeBg: '#E0F2FE',
      badgeText: '#0369A1',
      ctaBg: '#0284C7',
      ctaText: '#0369A1',
    },
    orange: {
      accent: '#EA580C',
      cardBg: '#FFF7ED',
      cardBorder: '#FED7AA',
      iconBg: '#FFEDD5',
      iconBorder: '#FDBA74',
      badgeBg: '#FFEDD5',
      badgeText: '#C2410C',
      ctaBg: '#EA580C',
      ctaText: '#C2410C',
    },
    teal: {
      accent: '#0D9488',
      cardBg: '#F0FDFA',
      cardBorder: '#99F6E4',
      iconBg: '#CCFBF1',
      iconBorder: '#5EEAD4',
      badgeBg: '#CCFBF1',
      badgeText: '#0F766E',
      ctaBg: '#0D9488',
      ctaText: '#0F766E',
    },
    amber: {
      accent: '#D97706',
      cardBg: '#FFFBEB',
      cardBorder: '#FDE68A',
      iconBg: '#FEF3C7',
      iconBorder: '#FCD34D',
      badgeBg: '#FEF3C7',
      badgeText: '#B45309',
      ctaBg: '#D97706',
      ctaText: '#B45309',
    },
  }
}

export default function PracticeScreen() {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()
  const [refreshing, setRefreshing] = useState(false)

  const tones = useMemo(() => createBentoTones(isDark), [isDark])

  const onRefresh = () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    setTimeout(() => setRefreshing(false), 300)
  }

  const handlePressModule = (id: PracticeModuleId) => {
    if (id === 'toeic') {
      router.push('/placement-test')
    } else if (id === 'listening') {
      router.push('/practice/listening')
    } else if (id === 'speaking') {
      router.push('/practice/speaking')
    } else if (id === 'reading') {
      router.push('/practice/reading')
    } else if (id === 'writing') {
      router.push('/practice/writing')
    } else if (id === 'grammar') {
      router.push('/practice/grammar')
    } else if (id === 'mistakes') {
      router.push('/practice/mistakes')
    } else if (id === 'progress') {
      showProgressWebNotice()
    }
  }

  const fourSkills = useMemo(
    () => [
      {
        id: 'listening' as const,
        title: t('practice.dictationTitle'),
        highlight: t('practice.dictationHighlight'),
        badge: 'ETS AUDIO',
        icon: Headphones,
        tone: tones.indigo,
      },
      {
        id: 'speaking' as const,
        title: t('practice.aiSpeakingTitle'),
        highlight: t('practice.aiSpeakingHighlight'),
        badge: 'AZURE + AI',
        icon: Mic,
        tone: tones.violet,
      },
      {
        id: 'reading' as const,
        title: t('practice.readingTitle'),
        highlight: t('practice.readingHighlight'),
        badge: 'PART 6 & 7',
        icon: BookOpen,
        tone: tones.sky,
      },
      {
        id: 'writing' as const,
        title: t('practice.aiWritingTitle'),
        highlight: t('practice.aiWritingHighlight'),
        badge: 'AI REVIEW',
        icon: PenTool,
        tone: tones.orange,
      },
    ],
    [t, tones],
  )

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 20 }}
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
        <View className="flex-row items-start justify-between mb-4">
          <View className="flex-1 mr-3">
            <Text className="text-[22px] font-black text-textPrimary tracking-tight">
              {t('practice.practiceCenterTitle')}
            </Text>
            <Text className="text-xs text-textTertiary mt-0.5 leading-5">
              {t('practice.practiceCenterSubtitle')}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => handlePressModule('progress')}
            activeOpacity={0.82}
            className="flex-row items-center gap-1.5 px-3 py-2 rounded-2xl bg-primarySoft border border-primary/25 mt-0.5"
          >
            <TrendingUp size={14} color={colors.primary} strokeWidth={2.4} />
            <Text className="text-[11px] font-black text-primary">
              {isVi ? 'Tiến độ · Web' : 'Web Stats'}
            </Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          entering={FadeInDown.duration(320).easing(ENTER_EASING)}
          style={{
            backgroundColor: '#0B1224',
            borderRadius: 28,
            padding: 18,
            borderWidth: 1,
            borderColor: 'rgba(129, 140, 248, 0.25)',
            overflow: 'hidden',
            marginBottom: 22,
            shadowColor: '#2B35CE',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: isDark ? 0.35 : 0.16,
            shadowRadius: 18,
            elevation: 5,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -36,
              top: -36,
              width: 164,
              height: 164,
              borderRadius: 82,
              backgroundColor: 'rgba(79, 70, 229, 0.32)',
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -30,
              bottom: -44,
              width: 140,
              height: 140,
              borderRadius: 70,
              backgroundColor: 'rgba(147, 51, 234, 0.22)',
            }}
          />

          <View className="flex-row items-center justify-between mb-3">
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 12,
                backgroundColor: 'rgba(99, 102, 241, 0.22)',
                borderWidth: 1,
                borderColor: 'rgba(129, 140, 248, 0.36)',
              }}
            >
              <Sparkles size={12} color="#A5B4FC" />
              <Text className="text-[10px] font-black text-indigo-200 tracking-wider uppercase">
                AI Practice Studio
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 4,
                borderRadius: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.14)',
              }}
            >
              <Zap size={10.5} color="#38BDF8" />
              <Text className="text-[10px] font-extrabold text-slate-200">ETS Format</Text>
            </View>
          </View>

          <Text className="text-[19px] font-black text-white leading-[26px] mb-1.5">
            {t('practice.reflexCoreSkills')}
          </Text>
          <Text className="text-xs text-slate-300/90 leading-5 mb-4">
            {t('practice.hubDesc')}
          </Text>

          <View className="flex-row items-center gap-2 pt-3 border-t border-white/10">
            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 16,
                paddingVertical: 9,
                paddingHorizontal: 8,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.09)',
              }}
            >
              <View className="flex-row items-center gap-1.5">
                <View className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                <Text className="text-xs font-black text-white">{t('practice.fourSkills')}</Text>
              </View>
              <Text className="text-[10px] font-bold text-indigo-300 mt-0.5" numberOfLines={1}>
                {t('practice.fourSkillsDesc')}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 16,
                paddingVertical: 9,
                paddingHorizontal: 8,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.09)',
              }}
            >
              <View className="flex-row items-center gap-1.5">
                <View className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                <Text className="text-xs font-black text-white">Azure + AI</Text>
              </View>
              <Text className="text-[10px] font-bold text-purple-300 mt-0.5" numberOfLines={1}>
                {t('practice.pronounceCheck')}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 16,
                paddingVertical: 9,
                paddingHorizontal: 8,
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.09)',
              }}
            >
              <View className="flex-row items-center gap-1.5">
                <View className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <Text className="text-xs font-black text-white">
                  {t('practice.twoHundredQuestions')}
                </Text>
              </View>
              <Text className="text-[10px] font-bold text-sky-300 mt-0.5" numberOfLines={1}>
                {t('practice.etsMockTest')}
              </Text>
            </View>
          </View>
        </Animated.View>

        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
              {t('practice.coreSkillsSection')}
            </Text>
          </View>
          <View className="px-2.5 py-0.5 rounded-full bg-surfaceSubtle border border-border">
            <Text className="text-[10px] font-extrabold text-textTertiary">4 + 1</Text>
          </View>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-3 mb-3">
          {fourSkills.map((skill, index) => (
            <PracticeSkillBentoTile
              key={skill.id}
              title={skill.title}
              highlight={skill.highlight}
              badge={skill.badge}
              ctaLabel={isVi ? 'Luyện ngay' : 'Practice'}
              icon={skill.icon}
              tone={skill.tone}
              delay={50 + index * 55}
              onPress={() => handlePressModule(skill.id)}
            />
          ))}
        </View>

        <View className="mb-6">
          <PracticeGrammarRibbon
            title={t('practice.grammarKeyTitle')}
            desc={t('practice.grammarKeyDesc')}
            badge="PART 5 & 6"
            highlight={t('practice.grammarKeyHighlight')}
            icon={BookOpenCheck}
            tone={tones.teal}
            delay={270}
            onPress={() => handlePressModule('grammar')}
          />
        </View>

        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-emerald-500 rounded-full" />
            <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
              {t('practice.deepPracticeSection')}
            </Text>
          </View>
        </View>

        <View className="mb-3.5">
          <PracticeExamArenaCard
            badgePrimary="PLACEMENT TEST"
            badgeSecondary={isVi ? 'ĐẦU VÀO' : 'BASELINE'}
            title={t('practice.toeicOnlineRoom')}
            desc={t('practice.toeicOnlineRoomDesc')}
            firstMetricLabel={t('practice.oneTwentyMins')}
            secondMetricLabel={t('practice.twoHundredQuestions')}
            thirdMetricLabel={t('practice.scale990')}
            ctaLabel={isVi ? 'Làm bài đánh giá đầu vào' : 'Take Placement Test'}
            delay={320}
            onPress={() => handlePressModule('toeic')}
          />
        </View>

        <View className="flex-row justify-between mb-4">
          <PracticeUtilityBentoTile
            badge="WEB"
            title={t('practice.skillCompetencyAndAnalytics')}
            subtitle={t('practice.trackSkillsDesc')}
            icon={TrendingUp}
            tone={tones.indigo}
            delay={370}
            onPress={() => handlePressModule('progress')}
          />
          <PracticeUtilityBentoTile
            badge="REVIEW"
            title={t('practice.mistakesNotebook')}
            subtitle={t('practice.mistakesNotebookDesc')}
            icon={CheckCircle2}
            tone={tones.amber}
            delay={420}
            onPress={() => handlePressModule('mistakes')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
