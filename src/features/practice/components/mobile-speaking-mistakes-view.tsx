// Component hiển thị Sổ tay lỗi sai & Luyện nói lặp lại ngắt quãng (SRS SM-2) trên Mobile
import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { router } from 'expo-router'
import {
  Mic,
  Calendar,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Sparkles,
  ArrowRight,
  Search,
  RefreshCw,
  ExternalLink,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useSpeakingMistakesQuery } from '@/features/practice/hooks/use.mistake.query'

type SubTab = 'DUE' | 'WORDS' | 'PHONEMES' | 'GRAMMAR' | 'CONTEXT'

export function MobileSpeakingMistakesView() {
  const { t } = useTranslation()
  const { data, isLoading, isError, refetch } = useSpeakingMistakesQuery()
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('DUE')
  const [wordSearch, setWordSearch] = useState('')
  const [showAllScheduled, setShowAllScheduled] = useState(false)

  const summary = data?.summary || {
    total_due_today: 0,
    total_scheduled: 0,
    total_mispronounced_words: 0,
    total_phoneme_errors: 0,
    total_grammar_errors: 0,
    overall_speaking_score: 0,
  }

  const dueExercises = data?.due_exercises || []
  const allScheduledExercises = data?.all_scheduled_exercises || []
  const mispronouncedWords = data?.mispronounced_words || []
  const phonemeErrors = data?.phoneme_errors || []
  const grammarErrors = data?.grammar_errors || []
  const contextImprovements = data?.context_improvements || []

  const filteredWords = useMemo(() => {
    if (!wordSearch.trim()) return mispronouncedWords
    return mispronouncedWords.filter((w) =>
      w.word.toLowerCase().includes(wordSearch.toLowerCase())
    )
  }, [mispronouncedWords, wordSearch])

  const displayedExercises = showAllScheduled ? allScheduledExercises : dueExercises

  if (isLoading) {
    return (
      <View className="py-16 items-center justify-center">
        <ActivityIndicator size="large" color={theme.colors.success} />
        <Text className="text-xs text-textSecondary font-semibold mt-3">
          {t('speakingMistakes.loading')}
        </Text>
      </View>
    )
  }

  if (isError) {
    return (
      <View className="p-6 bg-surface rounded-3xl border border-border/80 items-center my-4">
        <AlertTriangle size={36} color={theme.colors.error} />
        <Text className="text-sm font-bold text-textPrimary mt-2">
          {t('speakingMistakes.errorTitle')}
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          className="flex-row items-center gap-1.5 bg-primary px-4 py-2 rounded-xl mt-3"
          activeOpacity={0.8}
        >
          <RefreshCw size={14} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('speakingMistakes.retry')}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View className="space-y-4">
      
      <View className="bg-emerald-950/80 p-4 rounded-3xl border border-emerald-500/30 shadow-sm mb-3">
        <View className="flex-row items-center gap-2 mb-1.5">
          <View className="w-7 h-7 rounded-lg bg-emerald-500/20 items-center justify-center border border-emerald-500/30">
            <Mic size={15} color="#34d399" />
          </View>
          <Text className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
            Speaking SRS & Remedial
          </Text>
        </View>

        <Text className="text-base font-black text-white">
          {t('speakingMistakes.title')}
        </Text>
        <Text className="text-xs text-emerald-100/80 leading-5 mt-1">
          {t('speakingMistakes.desc')}
        </Text>

        {summary.total_due_today > 0 && dueExercises.length > 0 && (
          <TouchableOpacity
            onPress={() => router.push(`/practice/speaking?exercise_id=${dueExercises[0].exercise_id}`)}
            className="flex-row items-center justify-center gap-2 bg-emerald-500 py-2.5 px-4 rounded-xl mt-3 shadow-sm"
            activeOpacity={0.85}
          >
            <Calendar size={14} color="#ffffff" />
            <Text className="text-xs font-black text-white">
              {t('speakingMistakes.startReview', { count: summary.total_due_today })}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row mb-3"
        contentContainerStyle={{ gap: 8 }}
      >
        <View className="bg-surface p-3 rounded-2xl border border-rose-500/30 min-w-[95px] items-center">
          <Text className="text-base font-black text-rose-600">{summary.total_due_today}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.dueToday')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-amber-500/30 min-w-[95px] items-center">
          <Text className="text-base font-black text-amber-600">{summary.total_mispronounced_words}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.mispronouncedWords')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-purple-500/30 min-w-[95px] items-center">
          <Text className="text-base font-black text-purple-600">{summary.total_phoneme_errors}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.weakPhonemes')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-blue-500/30 min-w-[95px] items-center">
          <Text className="text-base font-black text-blue-600">{summary.total_grammar_errors}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.grammarErrors')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-emerald-500/30 min-w-[95px] items-center">
          <Text className="text-base font-black text-emerald-600">
            {summary.overall_speaking_score > 0 ? `${summary.overall_speaking_score}/100` : '--'}
          </Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.avgSpeakingScore')}</Text>
        </View>
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row mb-3"
        contentContainerStyle={{ gap: 6 }}
      >
        <TouchableOpacity
          onPress={() => setActiveSubTab('DUE')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
            activeSubTab === 'DUE'
              ? 'bg-emerald-600 border-emerald-600 shadow-sm'
              : 'bg-surface border-border'
          }`}
          activeOpacity={0.8}
        >
          <Calendar size={13} color={activeSubTab === 'DUE' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'DUE' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabDue', { count: dueExercises.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('WORDS')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
            activeSubTab === 'WORDS'
              ? 'bg-amber-600 border-amber-600 shadow-sm'
              : 'bg-surface border-border'
          }`}
          activeOpacity={0.8}
        >
          <Volume2 size={13} color={activeSubTab === 'WORDS' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'WORDS' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabWords', { count: mispronouncedWords.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('PHONEMES')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
            activeSubTab === 'PHONEMES'
              ? 'bg-purple-600 border-purple-600 shadow-sm'
              : 'bg-surface border-border'
          }`}
          activeOpacity={0.8}
        >
          <Layers size={13} color={activeSubTab === 'PHONEMES' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'PHONEMES' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabPhonemes', { count: phonemeErrors.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('GRAMMAR')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
            activeSubTab === 'GRAMMAR'
              ? 'bg-blue-600 border-blue-600 shadow-sm'
              : 'bg-surface border-border'
          }`}
          activeOpacity={0.8}
        >
          <AlertTriangle size={13} color={activeSubTab === 'GRAMMAR' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'GRAMMAR' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabGrammar', { count: grammarErrors.length })}
          </Text>
        </TouchableOpacity>

        {contextImprovements.length > 0 && (
          <TouchableOpacity
            onPress={() => setActiveSubTab('CONTEXT')}
            className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${
              activeSubTab === 'CONTEXT'
                ? 'bg-teal-600 border-teal-600 shadow-sm'
                : 'bg-surface border-border'
            }`}
            activeOpacity={0.8}
          >
            <Sparkles size={13} color={activeSubTab === 'CONTEXT' ? '#ffffff' : theme.colors.textSecondary} />
            <Text className={`text-xs font-bold ${activeSubTab === 'CONTEXT' ? 'text-white' : 'text-textSecondary'}`}>
              {t('speakingMistakes.tabContext', { count: contextImprovements.length })}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {activeSubTab === 'DUE' && (
        <View className="space-y-3">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[11px] text-textTertiary font-medium">
              {t('speakingMistakes.spacedRepetitionHeader')}
            </Text>
            <TouchableOpacity
              onPress={() => setShowAllScheduled(!showAllScheduled)}
              activeOpacity={0.7}
            >
              <Text className="text-[11px] font-bold text-emerald-600">
                {showAllScheduled ? t('speakingMistakes.onlyDue') : t('speakingMistakes.allScheduled', { count: allScheduledExercises.length })}
              </Text>
            </TouchableOpacity>
          </View>

          {displayedExercises.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={theme.colors.success} />
              <Text className="text-sm font-bold text-textPrimary mt-2 text-center">
                {showAllScheduled ? t('speakingMistakes.emptyAllScheduled') : t('speakingMistakes.emptyDueToday')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.emptySrsDesc')}
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/practice/speaking')}
                className="flex-row items-center gap-1.5 bg-emerald-600 px-4 py-2.5 rounded-xl mt-3"
                activeOpacity={0.8}
              >
                <Mic size={14} color="#ffffff" />
                <Text className="text-xs font-bold text-white">{t('speakingMistakes.goToSpeakingRoom')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            displayedExercises.map((ex) => (
              <View
                key={ex.srs_id}
                className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm space-y-2 mb-3"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5">
                    <View className="bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                      <Text className="text-[10px] font-extrabold text-emerald-700">{ex.exercise_type}</Text>
                    </View>
                    <View className="bg-surfaceSubtle px-1.5 py-0.5 rounded-md border border-border/60">
                      <Text className="text-[10px] font-bold text-textTertiary">{ex.cefr_level}</Text>
                    </View>
                  </View>

                  {ex.is_due ? (
                    <View className="bg-rose-500/10 px-2 py-0.5 rounded-md border border-rose-500/20">
                      <Text className="text-[10px] font-extrabold text-rose-600">{t('speakingMistakes.badgeDue')}</Text>
                    </View>
                  ) : (
                    <Text className="text-[10px] text-textTertiary font-medium">
                      {t('speakingMistakes.intervalDays', { count: ex.interval_days })}
                    </Text>
                  )}
                </View>

                <Text className="text-sm font-bold text-textPrimary leading-5">
                  {ex.title}
                </Text>

                {ex.prompt_text_en ? (
                  <Text className="text-xs text-textSecondary italic leading-4" numberOfLines={2}>
                    &ldquo;{ex.prompt_text_en}&rdquo;
                  </Text>
                ) : null}

                <View className="flex-row items-center justify-between pt-1 border-t border-border/60 mt-1">
                  <View className="flex-row items-center gap-2">
                    {ex.last_score != null && (
                      <Text className="text-xs text-textSecondary font-semibold">
                        {t('speakingMistakes.lastAttempt')}
                        <Text className={(ex.last_score ?? 0) >= 75 ? 'text-emerald-600' : 'text-amber-600'}>
                          {ex.last_score}/100
                        </Text>
                      </Text>
                    )}
                    <Text className="text-[10px] text-textTertiary">
                      {t('speakingMistakes.repetitions', { count: ex.repetitions })}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push(`/practice/speaking?exercise_id=${ex.exercise_id}`)}
                    className="flex-row items-center gap-1 bg-emerald-600 px-3 py-1.5 rounded-xl"
                    activeOpacity={0.8}
                  >
                    <Mic size={12} color="#ffffff" />
                    <Text className="text-[11px] font-bold text-white">{t('speakingMistakes.practiceAgain')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {activeSubTab === 'WORDS' && (
        <View className="space-y-3">
          <View className="flex-row items-center bg-surface border border-border/80 px-3 py-2 rounded-xl mb-2">
            <Search size={14} color={theme.colors.textTertiary} />
            <TextInput
              placeholder={t('speakingMistakes.searchPlaceholder')}
              value={wordSearch}
              onChangeText={setWordSearch}
              className="flex-1 ml-2 text-xs text-textPrimary py-0"
              placeholderTextColor={theme.colors.textTertiary}
            />
          </View>

          {filteredWords.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={theme.colors.warning} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {wordSearch ? t('speakingMistakes.notFoundWords') : t('speakingMistakes.noMispronouncedWords')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.mispronouncedDesc')}
              </Text>
            </View>
          ) : (
            filteredWords.map((item, idx) => (
              <View
                key={`${item.word}-${idx}`}
                className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm space-y-2 mb-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-base font-black text-textPrimary tracking-tight">
                    {item.word}
                  </Text>
                  <View className="bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                    <Text className="text-[10px] font-extrabold text-amber-700">
                      {t('speakingMistakes.wrongCount', { count: item.count })}
                    </Text>
                  </View>
                </View>

                <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 space-y-1">
                  {item.phonetic_expected ? (
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-[11px] text-textTertiary font-medium">{t('speakingMistakes.standard')}</Text>
                      <Text className="text-xs font-mono font-bold text-emerald-600">
                        {item.phonetic_expected}
                      </Text>
                    </View>
                  ) : null}

                  {item.phonetic_actual ? (
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-[11px] text-textTertiary font-medium">{t('speakingMistakes.youRead')}</Text>
                      <Text className="text-xs font-mono font-bold text-rose-500 line-through">
                        {item.phonetic_actual}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <View className="flex-row items-center justify-between pt-1">
                  {item.last_exercise_title ? (
                    <Text className="text-[10px] text-textTertiary truncate flex-1 mr-2" numberOfLines={1}>
                      {t('speakingMistakes.lessonLabel', { title: item.last_exercise_title })}
                    </Text>
                  ) : <View />}

                  <TouchableOpacity
                    onPress={() => router.push('/vocabulary/ipa')}
                    className="flex-row items-center gap-1"
                    activeOpacity={0.7}
                  >
                    <Text className="text-[11px] font-bold text-emerald-600">{t('speakingMistakes.practiceInIpa')}</Text>
                    <ExternalLink size={10} color="#059669" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}

      {activeSubTab === 'PHONEMES' && (
        <View className="space-y-3">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-[11px] text-textTertiary font-medium">
              {t('speakingMistakes.phonemeSubtitle')}
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/vocabulary/ipa')}
              activeOpacity={0.7}
            >
              <Text className="text-[11px] font-bold text-purple-600">{t('speakingMistakes.openIpaChart')}</Text>
            </TouchableOpacity>
          </View>

          {phonemeErrors.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={theme.colors.primary} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {t('speakingMistakes.noChronicErrors')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.chronicErrorsGood')}
              </Text>
            </View>
          ) : (
            phonemeErrors.map((pe, idx) => (
              <View
                key={`${pe.phoneme}-${idx}`}
                className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm space-y-2 mb-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="w-10 h-10 rounded-xl bg-purple-500/10 items-center justify-center border border-purple-500/20">
                      <Text className="text-base font-mono font-black text-purple-600">{pe.phoneme}</Text>
                    </View>
                    <View>
                      <Text className="text-xs font-bold text-textPrimary">{t('speakingMistakes.phonemeTitle', { phoneme: pe.phoneme })}</Text>
                      <Text className="text-[10px] text-textTertiary font-medium">
                        {t('speakingMistakes.phonemeErrorCount', { count: pe.speaking_error_count })}
                      </Text>
                    </View>
                  </View>

                  <View className={`px-2 py-0.5 rounded-md border ${
                    pe.status === 'CRITICAL'
                      ? 'bg-rose-500/10 border-rose-500/20'
                      : 'bg-amber-500/10 border-amber-500/20'
                  }`}>
                    <Text className={`text-[10px] font-extrabold ${
                      pe.status === 'CRITICAL' ? 'text-rose-600' : 'text-amber-700'
                    }`}>
                      {pe.status === 'CRITICAL' ? t('speakingMistakes.badgeCritical') : t('speakingMistakes.badgeNeedWork')}
                    </Text>
                  </View>
                </View>

                {pe.top_substitution ? (
                  <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 flex-row items-center gap-1.5">
                    <AlertTriangle size={12} color={theme.colors.warning} />
                    <Text className="text-[11px] text-textSecondary font-medium">
                      {t('speakingMistakes.confusedWith')}<Text className="font-mono font-bold text-textPrimary">{pe.top_substitution}</Text>
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  onPress={() => router.push('/vocabulary/ipa')}
                  className="flex-row items-center justify-center gap-1 bg-surfaceSubtle border border-border/80 py-2 rounded-xl mt-1"
                  activeOpacity={0.75}
                >
                  <Text className="text-xs font-bold text-purple-600">{t('speakingMistakes.practicePhonemeInIpa', { phoneme: pe.phoneme })}</Text>
                  <ArrowRight size={12} color="#9333ea" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {activeSubTab === 'GRAMMAR' && (
        <View className="space-y-3">
          <Text className="text-[11px] text-textTertiary font-medium mb-1">
            {t('speakingMistakes.grammarHeader')}
          </Text>

          {grammarErrors.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={theme.colors.primary} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {t('speakingMistakes.noGrammarErrors')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.grammarGood')}
              </Text>
            </View>
          ) : (
            grammarErrors.map((ge, idx) => (
              <View
                key={`grammar-err-${idx}`}
                className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm space-y-2 mb-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <View className="bg-blue-500/10 px-2 py-0.5 rounded-md border border-blue-500/20">
                    <Text className="text-[10px] font-extrabold text-blue-600">{ge.error_category}</Text>
                  </View>
                  {ge.exercise_title ? (
                    <Text className="text-[10px] text-textTertiary truncate flex-1 text-right ml-2" numberOfLines={1}>
                      {ge.exercise_title}
                    </Text>
                  ) : null}
                </View>

                <View className="bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                  <Text className="text-[9px] font-bold uppercase text-rose-600">{t('speakingMistakes.youSaid')}</Text>
                  <Text className="text-xs font-semibold text-rose-700 mt-0.5 leading-4">
                    &ldquo;{ge.original_phrase}&rdquo;
                  </Text>
                </View>

                <View className="bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                  <View className="flex-row items-center gap-1">
                    <Sparkles size={10} color="#059669" />
                    <Text className="text-[9px] font-bold uppercase text-emerald-700">{t('speakingMistakes.modelSentence')}</Text>
                  </View>
                  <Text className="text-xs font-semibold text-emerald-800 mt-0.5 leading-4">
                    &ldquo;{ge.corrected_phrase}&rdquo;
                  </Text>
                </View>

                {ge.rule_violated_vi ? (
                  <View className="bg-surfaceSubtle p-2 rounded-xl border border-border/60">
                    <Text className="text-[10px] text-textSecondary leading-4">
                      <Text className="font-bold text-textPrimary">{t('speakingMistakes.rule')}</Text>
                      {ge.rule_violated_vi}
                    </Text>
                  </View>
                ) : null}
              </View>
            ))
          )}
        </View>
      )}

      {activeSubTab === 'CONTEXT' && (
        <View className="space-y-3">
          <Text className="text-[11px] text-textTertiary font-medium mb-1">
            {t('speakingMistakes.contextHeader')}
          </Text>

          {contextImprovements.map((ci) => (
            <View
              key={ci.context_id}
              className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm space-y-2 mb-2.5"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-bold text-textPrimary">{ci.context_name}</Text>
                <View className="bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                  <Text className="text-[10px] font-extrabold text-amber-700">{ci.avg_score}/100</Text>
                </View>
              </View>

              <Text className="text-xs text-textSecondary leading-4">
                {t('speakingMistakes.contextPracticeNote', { count: ci.attempts })}
              </Text>

              <TouchableOpacity
                onPress={() => router.push('/practice/speaking')}
                className="flex-row items-center justify-center gap-1 bg-teal-600 py-2 rounded-xl mt-1"
                activeOpacity={0.8}
              >
                <Text className="text-xs font-bold text-white">{t('speakingMistakes.practiceThisTopic')}</Text>
                <ArrowRight size={12} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
