// Màn hình lộ trình học tập và chinh phục mục tiêu điểm số TOEIC cá nhân hóa
import { useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Lock,
  Sparkles,
  Target,
  ArrowRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'

interface RoadmapCheckpoint {
  id: string
  title: string
  targetScore: string
  duration: string
  status: 'COMPLETED' | 'IN_PROGRESS' | 'LOCKED'
  description: string
  skills: string[]
  actionRoute: string
  actionLabel: string
}

export default function RoadmapScreen() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)

  const targetScore = user?.target_toeic_score || 750
  const currentScore = user?.current_estimated_score || 450

  const checkpoints: RoadmapCheckpoint[] = useMemo(
    () => [
      {
        id: 'stage-1',
        title: t('roadmap.stage1Title'),
        targetScore: t('roadmap.stage1Target'),
        duration: t('roadmap.stage1Duration'),
        status: 'COMPLETED',
        description: t('roadmap.stage1Desc'),
        skills: ['44 IPA', '600 ETS Words', 'Word Stress'],
        actionRoute: '/vocabulary/ipa',
        actionLabel: t('roadmap.stage1Action'),
      },
      {
        id: 'stage-2',
        title: t('roadmap.stage2Title'),
        targetScore: t('roadmap.stage2Target'),
        duration: t('roadmap.stage2Duration'),
        status: 'IN_PROGRESS',
        description: t('roadmap.stage2Desc'),
        skills: ['Core Grammar', 'POS Scanning', 'Part 5 & 6'],
        actionRoute: '/practice/grammar',
        actionLabel: t('roadmap.stage2Action'),
      },
      {
        id: 'stage-3',
        title: t('roadmap.stage3Title'),
        targetScore: t('roadmap.stage3Target'),
        duration: t('roadmap.stage3Duration'),
        status: 'LOCKED',
        description: t('roadmap.stage3Desc'),
        skills: ['Dictation', 'Keywords Part 3 & 4', 'Exam Traps'],
        actionRoute: '/practice/listening',
        actionLabel: t('roadmap.stage3Action'),
      },
      {
        id: 'stage-4',
        title: t('roadmap.stage4Title'),
        targetScore: t('roadmap.stage4Target'),
        duration: t('roadmap.stage4Duration'),
        status: 'LOCKED',
        description: t('roadmap.stage4Desc'),
        skills: ['Skimming & Scanning', 'Passages', 'Time Strategy'],
        actionRoute: '/(tabs)/courses',
        actionLabel: t('roadmap.stage4Action'),
      },
      {
        id: 'stage-5',
        title: t('roadmap.stage5Title'),
        targetScore: t('roadmap.stage5Target'),
        duration: t('roadmap.stage5Duration'),
        status: 'LOCKED',
        description: t('roadmap.stage5Desc'),
        skills: ['Full Test 120m', 'AI Error Analysis', 'Score Maximizer'],
        actionRoute: '/toeic',
        actionLabel: t('roadmap.stage5Action'),
      },
    ],
    [t],
  )

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('roadmap.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {t('roadmap.subtitle', { targetScore })}
          </Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
          <Compass size={18} color={theme.colors.primary} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-3.5">
        <View className="bg-surface rounded-3xl border border-border/80 p-4 shadow-sm">
          <View className="flex-row justify-between items-center mb-2.5">
            <View className="flex-row items-center gap-1.5 bg-primary px-3 py-1 rounded-xl shadow-sm">
              <Target size={14} color="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground">
                {t('roadmap.targetScoreHeader', { targetScore })}
              </Text>
            </View>
            <View className="bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
              <Text className="text-[11px] font-bold text-textSecondary">
                {t('roadmap.currentScore', { currentScore })}
              </Text>
            </View>
          </View>
          <Text className="text-sm font-black text-textPrimary mb-1.5">{t('roadmap.etsRoadmap')}</Text>
          <Text className="text-xs text-textSecondary leading-5">
            {t('roadmap.etsRoadmapDesc')}
          </Text>
        </View>

        <Text className="text-xs font-extrabold text-textPrimary px-1 uppercase tracking-wide">
          {t('roadmap.stageMilestones')}
        </Text>

        <View className="gap-3">
          {checkpoints.map((checkpoint, index) => {
            const isCompleted = checkpoint.status === 'COMPLETED'
            const isInProgress = checkpoint.status === 'IN_PROGRESS'
            const isLocked = checkpoint.status === 'LOCKED'

            return (
              <View key={checkpoint.id} className="flex-row">
                <View className="items-center mr-3 w-8">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center border ${
                      isCompleted
                        ? 'bg-success border-success'
                        : isInProgress
                        ? 'bg-primary border-primary shadow-sm'
                        : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={16} color="#ffffff" />
                    ) : isInProgress ? (
                      <Sparkles size={16} color="#ffffff" />
                    ) : (
                      <Lock size={14} color={theme.colors.textTertiary} />
                    )}
                  </View>
                  {index < checkpoints.length - 1 ? (
                    <View
                      className={`w-[2px] flex-1 my-1 ${
                        isCompleted ? 'bg-success/50' : 'bg-border'
                      }`}
                    />
                  ) : null}
                </View>

                <View
                  className={`flex-1 bg-surface rounded-2xl p-4 border shadow-sm ${
                    isInProgress ? 'border-primary/80 bg-primarySoft/20' : 'border-border/80'
                  }`}
                >
                  <View className="flex-row justify-between items-center mb-2">
                    <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                      <Text className="text-[10px] font-extrabold text-primary">{checkpoint.targetScore}</Text>
                    </View>
                    <Text className="text-[10px] text-textTertiary font-medium">{checkpoint.duration}</Text>
                  </View>

                  <Text className="text-xs font-black text-textPrimary mb-1.5 leading-5">{checkpoint.title}</Text>
                  <Text className="text-xs leading-5 text-textSecondary mb-3 font-normal">{checkpoint.description}</Text>

                  <View className="flex-row flex-wrap gap-1.5 mb-3.5">
                    {checkpoint.skills.map((skill) => (
                      <View key={skill} className="bg-surfaceSubtle rounded-lg px-2 py-0.5 border border-border/60">
                        <Text className="text-[10px] font-semibold text-textSecondary">{skill}</Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push(checkpoint.actionRoute as never)}
                    className={`flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl shadow-sm ${
                      isCompleted
                        ? 'bg-success'
                        : isInProgress
                        ? 'bg-primary'
                        : 'bg-surfaceSubtle border border-border/60 opacity-60'
                    }`}
                    disabled={isLocked}
                    activeOpacity={0.85}
                  >
                    <Text
                      className={`text-xs font-extrabold ${
                        isCompleted || isInProgress ? 'text-white' : 'text-textTertiary'
                      }`}
                    >
                      {checkpoint.actionLabel}
                    </Text>
                    <ArrowRight
                      size={15}
                      color={
                        isCompleted || isInProgress
                          ? theme.colors.white
                          : theme.colors.textTertiary
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
