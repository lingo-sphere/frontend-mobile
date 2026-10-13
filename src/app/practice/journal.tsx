// Màn hình {t('practice.dailyJournal')} hàng ngày kết hợp Gia sư AI chấm điểm và sửa lỗi
import React, { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Sparkles,
  BookCheck,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  History,
  RotateCcw,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { useDailyJournalPromptQuery } from '@/features/practice/hooks/use.practice.query'
import { showAlert } from '@/components/ui/feedback/feedback.service'

interface JournalEvaluation {
  overall_score?: number
  word_count?: number
  corrected_text?: string
  improved_version?: string
  grammar_feedback?: string[]
  vocabulary_suggestions?: string[]
  teacher_advice?: string
}

export default function DailyJournalScreen() {
  const { t } = useTranslation()
  const moods = useMemo(() => [
    { id: 'happy', label: t('practice.moodHappy') },
    { id: 'relaxed', label: t('practice.moodRelaxed') },
    { id: 'thoughtful', label: t('practice.moodThoughtful') },
    { id: 'energetic', label: t('practice.moodEnergetic') },
  ], [t])
  const { data: promptData } = useDailyJournalPromptQuery()

  const [entryText, setEntryText] = useState('')
  const [selectedMood, setSelectedMood] = useState('happy')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [evaluation, setEvaluation] = useState<JournalEvaluation | null>(null)
  const [activeTab, setActiveTab] = useState<'WRITE' | 'HISTORY'>('WRITE')
  const [historyList, setHistoryList] = useState<Array<Record<string, unknown>>>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  const wordCount = useMemo(() => {
    return entryText.trim().split(/\s+/).filter(Boolean).length
  }, [entryText])

  const promptTitle = promptData?.topic_vi || t('practice.defaultJournalTopic')
  const promptEn = promptData?.topic_en || 'Write about a memorable experience you had this week and what lessons you learned from it.'

  const handleSubmit = async () => {
    if (wordCount < 10) {
      showAlert({
        title: t('practice.notEnoughWordsTitle'),
        message: t('practice.notEnoughWordsMsg'),
        type: 'warning',
      })
      return
    }

    try {
      setIsSubmitting(true)
      const res = await practiceService.submitDailyJournal({
        entry_text: entryText,
        prompt_id: promptData?.id,
        mood: selectedMood,
      })

      if (res) {
        setEvaluation(res as unknown as JournalEvaluation)
      }
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('practice.aiConnectErrorMsg'),
        type: 'error',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const loadHistory = async () => {
    try {
      setLoadingHistory(true)
      const res = await practiceService.getDailyJournalHistory({ limit: 15 })
      setHistoryList(res || [])
    } catch {
      showAlert({
        title: t('common.error'),
        message: t('practice.cannotLoadJournalHistory'),
        type: 'error',
      })
    } finally {
      setLoadingHistory(false)
    }
  }

  useEffect(() => {
    if (activeTab === 'HISTORY') {
      loadHistory()
    }
  }, [activeTab])

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2.5">
          <Text className="text-base font-black text-textPrimary">{t('practice.dailyJournal')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('practice.journalSub')}</Text>
        </View>
        <TouchableOpacity
          onPress={() => setActiveTab(activeTab === 'WRITE' ? 'HISTORY' : 'WRITE')}
          className={`w-9 h-9 rounded-xl items-center justify-center border ${
            activeTab === 'HISTORY'
              ? 'bg-primarySoft border-primary/30'
              : 'bg-surfaceSubtle border-border/60'
          }`}
          activeOpacity={0.7}
        >
          <History
            size={18}
            color={activeTab === 'HISTORY' ? theme.colors.primary : theme.colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerClassName="p-4 gap-3.5 pb-12" showsVerticalScrollIndicator={false}>
        {activeTab === 'HISTORY' ? (
          <View className="gap-3">
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">
              {t('practice.writtenJournals')}
            </Text>
            {loadingHistory ? (
              <View className="py-10 items-center justify-center">
                <ActivityIndicator size="large" color={theme.colors.primary} />
                <Text className="mt-2 text-xs text-textSecondary font-medium">{t('practice.loadingJournal')}</Text>
              </View>
            ) : historyList.length === 0 ? (
              <View className="items-center py-10 bg-surface rounded-3xl p-6 border border-border/80 shadow-sm">
                <Text className="text-base font-bold text-textPrimary">{t('practice.noJournalYet')}</Text>
                <Text className="text-xs text-textSecondary mt-1.5 text-center leading-5 max-w-[260px]">
                  {t('practice.noJournalDesc')}
                </Text>
                <TouchableOpacity
                  className="mt-4 bg-primary px-5 py-2.5 rounded-2xl shadow-sm"
                  onPress={() => setActiveTab('WRITE')}
                  activeOpacity={0.85}
                >
                  <Text className="text-primaryForeground text-xs font-bold">{t('practice.writeJournalNow')}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              historyList.map((item, idx) => (
                <View key={idx} className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm gap-2">
                  <View className="flex-row justify-between items-center">
                    <Text className="text-[10px] text-textTertiary font-medium">
                      {item.created_at
                        ? new Date(String(item.created_at)).toLocaleDateString('vi-VN')
                        : t('practice.recent')}
                    </Text>
                    {item.overall_score ? (
                      <View className="bg-primarySoft px-2.5 py-0.5 rounded-md border border-primary/20">
                        <Text className="text-[11px] font-black text-primary">
                          {String(item.overall_score)}/10
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text className="text-xs text-textPrimary leading-5 font-medium" numberOfLines={3}>
                    {String(item.entry_text || item.content || '')}
                  </Text>
                </View>
              ))
            )}
          </View>
        ) : (
          <>
            <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm gap-2">
              <View className="flex-row items-center gap-1.5 bg-primarySoft px-2.5 py-1 rounded-xl border border-primary/20 self-start">
                <BookCheck size={13} color={theme.colors.primary} />
                <Text className="text-[10px] font-extrabold text-primary uppercase">{t('practice.todayTopic')}</Text>
              </View>
              <Text className="text-base font-bold text-textPrimary leading-6">{promptTitle}</Text>
              <Text className="text-xs italic text-textSecondary leading-5">"{promptEn}"</Text>

              <View className="flex-row flex-wrap gap-2 mt-1">
                <Text className="text-[10px] text-textTertiary bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/60">{t('practice.journalHint1')}</Text>
                <Text className="text-[10px] text-textTertiary bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/60">{t('practice.journalHint2')}</Text>
              </View>
            </View>

            <View className="gap-2">
              <Text className="text-xs font-extrabold text-textSecondary uppercase tracking-wide">
                {t('practice.yourMoodToday')}
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {moods.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    className={`border px-3.5 py-1.5 rounded-full ${
                      selectedMood === m.id
                        ? 'bg-primarySoft border-primary shadow-sm'
                        : 'bg-surface border-border/80'
                    }`}
                    onPress={() => setSelectedMood(m.id)}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`text-xs ${
                        selectedMood === m.id ? 'text-primary font-bold' : 'text-textSecondary font-medium'
                      }`}
                    >
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm gap-3">
              <View className="flex-row justify-between items-center">
                <Text className="text-xs font-extrabold text-textPrimary uppercase">{t('practice.yourWritingPage')}</Text>
                <View
                  className={`px-2 py-0.5 rounded-md border ${
                    wordCount >= 10 ? 'bg-successSoft border-success/30' : 'bg-surfaceSubtle border-border/60'
                  }`}
                >
                  <Text
                    className={`text-[10px] font-bold ${
                      wordCount >= 10 ? 'text-success' : 'text-textTertiary'
                    }`}
                  >
                    {t('practice.wordsCountMin', { count: wordCount })}
                  </Text>
                </View>
              </View>

              <TextInput
                className="min-h-[140px] bg-surfaceSubtle rounded-2xl p-4 text-xs text-textPrimary border border-border/70 leading-5"
                multiline
                placeholder={t("practice.journalPlaceholder")}
                placeholderTextColor={theme.colors.textTertiary}
                value={entryText}
                onChangeText={setEntryText}
                textAlignVertical="top"
              />

              <TouchableOpacity
                className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm ${
                  (wordCount < 10 || isSubmitting) ? 'opacity-40' : ''
                }`}
                onPress={handleSubmit}
                disabled={wordCount < 10 || isSubmitting}
                activeOpacity={0.85}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={theme.colors.white} />
                ) : (
                  <>
                    <Sparkles size={16} color={theme.colors.white} className="mr-1.5" />
                    <Text className="text-primaryForeground text-xs font-extrabold">{t('practice.aiTutorEvaluate')}</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            {evaluation ? (
              <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm gap-3.5">
                <View className="flex-row items-center gap-3">
                  <View className="flex-row items-baseline bg-primarySoft px-3.5 py-1.5 rounded-2xl border border-primary/20">
                    <Text className="text-2xl font-black text-primary">
                      {evaluation.overall_score || 8.5}
                    </Text>
                    <Text className="text-xs font-bold text-primary ml-0.5">/10</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-textPrimary">{t('practice.aiEvaluationHeader')}</Text>
                    <Text className="text-[11px] text-textTertiary font-medium mt-0.5">
                      {t('practice.analyzedWords', { count: evaluation.word_count || wordCount })}
                    </Text>
                  </View>
                </View>

                {evaluation.corrected_text || evaluation.improved_version ? (
                  <View className="bg-successSoft rounded-2xl p-3.5 border border-success/30 gap-1">
                    <View className="flex-row items-center gap-1.5 mb-1">
                      <CheckCircle2 size={15} color={theme.colors.success} />
                      <Text className="text-xs font-bold text-success">{t('practice.polishedVersion')}</Text>
                    </View>
                    <Text className="text-xs text-textPrimary leading-5">
                      {evaluation.corrected_text || evaluation.improved_version}
                    </Text>
                  </View>
                ) : null}

                {evaluation.grammar_feedback && evaluation.grammar_feedback.length > 0 ? (
                  <View className="bg-amber-500/10 rounded-2xl p-3.5 border border-amber-500/20 gap-1.5">
                    <View className="flex-row items-center gap-1.5 mb-1">
                      <AlertTriangle size={15} color={theme.colors.warning} />
                      <Text className="text-xs font-bold text-amber-900">{t('practice.grammarFeedback')}</Text>
                    </View>
                    {evaluation.grammar_feedback.map((item, idx) => (
                      <Text key={idx} className="text-xs text-amber-800 leading-5 ml-1">
                        • {item}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {evaluation.teacher_advice ? (
                  <View className="bg-primarySoft/60 rounded-2xl p-3.5 border border-primary/20 gap-1">
                    <View className="flex-row items-center gap-1.5 mb-1">
                      <Lightbulb size={15} color={theme.colors.primary} />
                      <Text className="text-xs font-bold text-primary">{t('practice.progressAdvice')}</Text>
                    </View>
                    <Text className="text-xs text-textSecondary leading-5">{evaluation.teacher_advice}</Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  className="flex-row items-center justify-center py-3 rounded-2xl bg-surfaceSubtle border border-border/80"
                  onPress={() => {
                    setEvaluation(null)
                    setEntryText('')
                  }}
                  activeOpacity={0.8}
                >
                  <RotateCcw size={15} color={theme.colors.primary} className="mr-1.5" />
                  <Text className="text-xs font-bold text-primary">{t('practice.writeNewJournal')}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
