// Màn hình thư viện ngữ pháp TOEIC trọng điểm tra cứu lý thuyết ví dụ và cấu trúc câu
import React, { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Lightbulb,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useGrammarPointsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendGrammarPoint } from '@/features/vocabulary/services/vocabulary.service'

function GrammarItemCard({ item }: { item: BackendGrammarPoint }) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  return (
    <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm">
      <TouchableOpacity
        className="flex-row justify-between items-start"
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View className="flex-1 mr-2.5">
          <View className="flex-row gap-1.5 mb-1.5">
            <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
              <Text className="text-[10px] font-extrabold text-primary">{item.cefr_level || 'B1'}</Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/60">
              <Text className="text-[10px] font-semibold text-textTertiary">{item.category}</Text>
            </View>
          </View>
          <Text className="text-sm font-bold text-textPrimary leading-5">{item.title_vi || item.title_en}</Text>
          <Text className="text-[11px] text-textTertiary font-medium mt-0.5">{item.title_en}</Text>
        </View>

        <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60">
          {expanded ? (
            <ChevronUp size={16} color={theme.colors.textSecondary} />
          ) : (
            <ChevronDown size={16} color={theme.colors.textSecondary} />
          )}
        </View>
      </TouchableOpacity>

      {item.structure_form ? (
        <View className="mt-2.5 bg-surfaceSubtle rounded-xl p-2.5 border border-border/60">
          <Text className="text-[10px] text-textTertiary font-bold uppercase tracking-wider">{t('practice.coreStructure')}</Text>
          <Text className="text-xs font-black text-primary font-mono mt-0.5">{item.structure_form}</Text>
        </View>
      ) : null}

      {expanded ? (
        <View className="mt-3.5 pt-3 border-t border-border/60 gap-3">
          {item.rule_vi || item.description_vi ? (
            <View className="gap-1">
              <Text className="text-xs font-bold text-textPrimary">{t('practice.rulesAndUsage')}</Text>
              <Text className="text-xs text-textSecondary leading-5">
                {item.rule_vi || item.description_vi || item.description_en}
              </Text>
            </View>
          ) : null}

          {item.examples && item.examples.length > 0 ? (
            <View className="gap-1.5">
              <Text className="text-xs font-bold text-textPrimary">{t('practice.examples')}</Text>
              {item.examples.map((ex, idx) => (
                <View key={idx} className="bg-surfaceSubtle rounded-xl p-2.5 gap-0.5 border border-border/60">
                  <Text className="text-xs font-bold text-textPrimary">{ex.sentence_en}</Text>
                  {ex.sentence_vi ? (
                    <Text className="text-[11px] text-textTertiary">{ex.sentence_vi}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {item.common_mistakes ? (
            <View className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20 gap-1">
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={14} color={theme.colors.warning} />
                <Text className="text-xs font-bold text-amber-900">{t('practice.commonMistakes')}</Text>
              </View>
              <Text className="text-xs text-amber-800 leading-5">{item.common_mistakes}</Text>
            </View>
          ) : null}

          {item.usage_notes ? (
            <View className="bg-primarySoft/60 rounded-xl p-3 border border-primary/20 gap-1">
              <View className="flex-row items-center gap-1.5">
                <Lightbulb size={14} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-primary">{t('practice.toeicTips')}</Text>
              </View>
              <Text className="text-xs text-textSecondary leading-5">{item.usage_notes}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export default function GrammarLibraryScreen() {
  const { t } = useTranslation()
  const { data: grammarList = [], isLoading } = useGrammarPointsQuery()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  const categories = useMemo(() => {
    const set = new Set<string>()
    grammarList.forEach((g) => {
      if (g.category) set.add(g.category)
    })
    return ['ALL', ...Array.from(set)]
  }, [grammarList])

  const filteredList = useMemo(() => {
    return grammarList.filter((g) => {
      const matchCat = selectedCategory === 'ALL' || g.category === selectedCategory
      const query = searchQuery.trim().toLowerCase()
      const matchQuery =
        !query ||
        g.title_en?.toLowerCase().includes(query) ||
        g.title_vi?.toLowerCase().includes(query) ||
        g.structure_form?.toLowerCase().includes(query)
      return matchCat && matchQuery
    })
  }, [grammarList, selectedCategory, searchQuery])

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
          <Text className="text-base font-black text-textPrimary">{t('practice.toeicGrammarTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('practice.part56Focus')}</Text>
        </View>
        <View className="w-9" />
      </View>

      <View className="px-4 pt-3 pb-2.5 bg-surface border-b border-border/60 gap-2.5">
        <View className="flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder={t("practice.grammarSearchPlaceholder")}
            placeholderTextColor={theme.colors.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>

        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(cat) => cat}
          contentContainerClassName="gap-2 pb-1"
          renderItem={({ item }) => (
            <TouchableOpacity
              className={`px-3 py-1.5 rounded-xl border ${
                selectedCategory === item
                  ? 'bg-primary border-primary shadow-sm'
                  : 'bg-surface border-border/80'
              }`}
              onPress={() => setSelectedCategory(item)}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-bold ${
                  selectedCategory === item ? 'text-primaryForeground' : 'text-textSecondary'
                }`}
              >
                {item === 'ALL' ? t('practice.allCategory') : item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">{t('practice.loadingGrammar')}</Text>
        </View>
      ) : filteredList.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">{t('practice.noGrammarFound')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            {t('practice.noGrammarDesc')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 gap-3 pb-8"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => <GrammarItemCard item={item} />}
        />
      )}
    </SafeAreaView>
  )
}
