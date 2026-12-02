// Màn hình trung tâm luyện tập 4 kỹ năng nghe nói đọc viết và tiện ích học tập cho ứng dụng di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  Headphones,
  Mic,
  PenTool,
  CheckCircle2,
  ChevronRight,
  BookOpenCheck,
  BookOpen,
  Award,
  Sparkles,
  ArrowRight,
  Clock,
  FileText,
  Target,
  TrendingUp,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

export default function PracticeScreen() {
  const { t } = useTranslation()
  const [refreshing, setRefreshing] = useState(false)

  const onRefresh = () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    setTimeout(() => setRefreshing(false), 300)
  }

  const coreModules = useMemo(() => [
    {
      id: 'listening',
      title: t('practice.dictationTitle'),
      desc: t('practice.dictationDesc'),
      icon: Headphones,
      color: '#2B35CE',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/25',
      tag: 'LISTENING • ETS',
      tagBg: 'bg-primarySoft',
      tagText: 'text-primary',
      highlight: t('practice.dictationHighlight'),
    },
    {
      id: 'speaking',
      title: t('practice.aiSpeakingTitle'),
      desc: t('practice.aiSpeakingDesc'),
      icon: Mic,
      color: '#9333ea',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/25',
      tag: 'SPEAKING • GEMINI AI',
      tagBg: 'bg-purple-100/90',
      tagText: 'text-purple-900',
      highlight: t('practice.aiSpeakingHighlight'),
    },
    {
      id: 'reading',
      title: t('practice.readingTitle'),
      desc: t('practice.readingDesc'),
      icon: BookOpen,
      color: '#2563eb',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/25',
      tag: 'READING • TOEIC & TASKS',
      tagBg: 'bg-blue-100/90',
      tagText: 'text-blue-900',
      highlight: t('practice.readingHighlight'),
    },
    {
      id: 'writing',
      title: t('practice.aiWritingTitle'),
      desc: t('practice.aiWritingDesc'),
      icon: PenTool,
      color: '#ea580c',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/25',
      tag: 'WRITING • AI REVIEW',
      tagBg: 'bg-orange-100/90',
      tagText: 'text-orange-900',
      highlight: t('practice.aiWritingHighlight'),
    },
    {
      id: 'grammar',
      title: t('practice.grammarKeyTitle'),
      desc: t('practice.grammarKeyDesc'),
      icon: BookOpenCheck,
      color: '#0284c7',
      bgColor: 'bg-sky-500/10',
      borderColor: 'border-sky-500/25',
      tag: 'GRAMMAR • PART 5 & 6',
      tagBg: 'bg-sky-100/90',
      tagText: 'text-sky-900',
      highlight: t('practice.grammarKeyHighlight'),
    },
  ], [t])

  const handlePressModule = (id: string) => {
    if (id === 'toeic') {
      router.push('/toeic')
    } else if (id === 'listening') {
      router.push('/practice/listening')
    } else if (id === 'speaking') {
      router.push('/practice/speaking')
    } else if (id === 'reading') {
      router.push('/practice/reading' as any)
    } else if (id === 'writing') {
      router.push('/practice/writing')
    } else if (id === 'grammar') {
      router.push('/practice/grammar')
    } else if (id === 'mistakes') {
      router.push('/practice/mistakes')
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View className="mb-4">
          <Text className="text-2xl font-black text-textPrimary tracking-tight">{t('practice.practiceCenterTitle')}</Text>
          <Text className="text-xs text-textTertiary mt-1 leading-5">
            {t('practice.practiceCenterSubtitle')}
          </Text>
        </View>

        <View className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-5 shadow-sm border border-slate-800 mb-6">
          <View className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-primary/25 pointer-events-none" />
          <View className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-indigo-500/20 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-3">
            <View className="bg-indigo-500/20 px-2.5 py-1 rounded-xl border border-indigo-500/30 flex-row items-center gap-1.5">
              <Sparkles size={12} color="#a5b4fc" />
              <Text className="text-[10px] font-black text-indigo-300 tracking-wider uppercase">
                AI Practice Hub
              </Text>
            </View>
            <View className="bg-slate-800/90 px-2.5 py-1 rounded-xl border border-slate-700">
              <Text className="text-[10px] font-bold text-slate-300">ETS Format</Text>
            </View>
          </View>

          <Text className="text-xl font-black text-white leading-7 mb-1.5">
            {t('practice.reflexCoreSkills')}
          </Text>

          <Text className="text-xs text-slate-300 leading-5 mb-4">
            {t('practice.hubDesc')}
          </Text>

          <View className="flex-row items-center gap-2 pt-3 border-t border-slate-800">
            <View className="flex-1 bg-slate-900/80 rounded-2xl p-2.5 items-center border border-slate-800">
              <Text className="text-xs font-black text-white">{t('practice.fourSkills')}</Text>
              <Text className="text-[10px] font-bold text-indigo-400 mt-0.5">{t('practice.fourSkillsDesc')}</Text>
            </View>
            <View className="flex-1 bg-slate-900/80 rounded-2xl p-2.5 items-center border border-slate-800">
              <Text className="text-xs font-black text-white">AI Gemini</Text>
              <Text className="text-[10px] font-bold text-purple-400 mt-0.5">{t('practice.pronounceCheck')}</Text>
            </View>
            <View className="flex-1 bg-slate-900/80 rounded-2xl p-2.5 items-center border border-slate-800">
              <Text className="text-xs font-black text-white">{t('practice.twoHundredQuestions')}</Text>
              <Text className="text-[10px] font-bold text-sky-400 mt-0.5">{t('practice.etsMockTest')}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/progress')}
          className="bg-primary/10 border border-primary/20 rounded-3xl p-4 mb-6 flex-row items-center justify-between shadow-xs"
          activeOpacity={0.85}
        >
          <View className="flex-row items-center gap-3.5 flex-1 mr-2">
            <View className="w-12 h-12 rounded-2xl bg-primary items-center justify-center shadow-xs">
              <TrendingUp size={22} color="#ffffff" />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5 mb-0.5">
                <View className="bg-primary px-2 py-0.5 rounded-md">
                  <Text className="text-[9px] font-black text-white uppercase">ANALYTICS</Text>
                </View>
                <Text className="text-[11px] font-bold text-primary">
                  {t('practice.radarAndProgress')}
                </Text>
              </View>
              <Text className="text-sm font-black text-textPrimary leading-snug">
                {t('practice.skillCompetencyAndAnalytics')}
              </Text>
              <Text className="text-[10px] text-textTertiary mt-0.5">
                {t('practice.trackSkillsDesc')}
              </Text>
            </View>
          </View>
          <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-100">
            <ChevronRight size={16} color={theme.colors.primary} />
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('practice.coreSkillsSection')}
            </Text>
          </View>
        </View>

        <View className="gap-3.5 mb-6">
          {coreModules.map((item) => {
            const IconComponent = item.icon
            return (
              <TouchableOpacity
                key={item.id}
                className="bg-surface p-4 rounded-3xl border border-slate-100 shadow-xs"
                onPress={() => handlePressModule(item.id)}
                activeOpacity={0.85}
              >
                <View className="flex-row items-start justify-between mb-2">
                  <View className="flex-row items-start gap-3.5 flex-1 mr-2">
                    <View
                      className={`w-12 h-12 rounded-2xl ${item.bgColor} border ${item.borderColor} items-center justify-center mt-0.5`}
                    >
                      <IconComponent size={22} color={item.color} />
                    </View>

                    <View className="flex-1">
                      <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
                        <View className={`px-2 py-0.5 rounded-md ${item.tagBg}`}>
                          <Text className={`text-[10px] font-black ${item.tagText}`}>{item.tag}</Text>
                        </View>
                        <Text className="text-[11px] text-textTertiary font-semibold">
                          • {item.highlight}
                        </Text>
                      </View>

                      <Text className="text-sm font-black text-textPrimary leading-snug">
                        {item.title}
                      </Text>
                    </View>
                  </View>

                  <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-100 mt-1">
                    <ChevronRight size={16} color={theme.colors.textTertiary} />
                  </View>
                </View>

                <Text className="text-xs text-textSecondary leading-5 pl-1" numberOfLines={2}>
                  {item.desc}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-streak rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              {t('practice.deepPracticeSection')}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          className="bg-surface rounded-3xl p-5 border border-emerald-500/25 shadow-xs mb-3.5"
          onPress={() => handlePressModule('toeic')}
          activeOpacity={0.88}
        >
          <View className="flex-row items-start justify-between mb-3">
            <View className="flex-row items-center gap-3.5 flex-1 mr-2">
              <View className="w-13 h-13 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 items-center justify-center">
                <Award size={26} color="#059669" />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <View className="bg-emerald-100/90 px-2.5 py-0.5 rounded-md border border-emerald-300/70">
                    <Text className="text-[10px] font-black text-emerald-900">ETS 990 TEST</Text>
                  </View>
                  <View className="bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-300/70">
                    <Text className="text-[10px] font-black text-amber-900">HOT</Text>
                  </View>
                </View>
                <Text className="text-base font-black text-textPrimary leading-snug">
                  {t('practice.toeicOnlineRoom')}
                </Text>
              </View>
            </View>
            <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-100">
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </View>
          </View>

          <Text className="text-xs text-textSecondary leading-5 mb-3.5">
            {t('practice.toeicOnlineRoomDesc')}
          </Text>

          <View className="flex-row items-center gap-2 pt-3 border-t border-slate-100">
            <View className="flex-1 bg-surfaceSubtle py-2 px-2.5 rounded-xl border border-slate-100 flex-row items-center justify-center gap-1.5">
              <Clock size={13} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textPrimary">{t('practice.oneTwentyMins')}</Text>
            </View>

            <View className="flex-1 bg-surfaceSubtle py-2 px-2.5 rounded-xl border border-slate-100 flex-row items-center justify-center gap-1.5">
              <FileText size={13} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textPrimary">{t('practice.twoHundredQuestions')}</Text>
            </View>

            <View className="flex-1 bg-surfaceSubtle py-2 px-2.5 rounded-xl border border-slate-100 flex-row items-center justify-center gap-1.5">
              <Target size={13} color={theme.colors.textSecondary} />
              <Text className="text-[11px] font-bold text-textPrimary">{t('practice.scale990')}</Text>
            </View>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-surface p-4 rounded-3xl border border-slate-100 shadow-xs mb-4"
          onPress={() => handlePressModule('mistakes')}
          activeOpacity={0.85}
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3.5 flex-1 mr-2">
              <View className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center">
                <CheckCircle2 size={22} color="#d97706" />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <View className="bg-amber-100/90 px-2 py-0.5 rounded-md">
                    <Text className="text-[9px] font-black text-amber-900">REVIEW</Text>
                  </View>
                  <Text className="text-[11px] text-textTertiary font-semibold">
                    • {t('practice.mistakesNotebookDesc')}
                  </Text>
                </View>
                <Text className="text-sm font-black text-textPrimary leading-snug">
                  {t('practice.mistakesNotebook')}
                </Text>
              </View>
            </View>
            <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-slate-100">
              <ArrowRight size={14} color="#d97706" />
            </View>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}
