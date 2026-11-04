/**
 * @file grammar-handbook-list.tsx
 * @description Component tra cứu thư viện lý thuyết 44 chủ điểm ngữ pháp TOEIC trọng điểm trên Mobile
 */

import { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { Image } from 'expo-image'
import {
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Lightbulb,
  BookOpen,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useGrammarPointsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendGrammarPoint, BackendGrammarFormulaDetail } from '@/features/vocabulary/services/vocabulary.service'
import { resolveMediaUrl } from '@/lib/media.utils'

function getFormBadgeColor(formType: string): { bg: string; text: string; border: string } {
  const type = formType.toUpperCase()
  if (type.includes('AFFIRMATIVE') || type.includes('KHẲNG ĐỊNH') || type === '+') {
    return { bg: 'bg-emerald-500/10', text: 'text-emerald-700', border: 'border-emerald-500/30' }
  }
  if (type.includes('NEGATIVE') || type.includes('PHỦ ĐỊNH') || type === '-') {
    return { bg: 'bg-rose-500/10', text: 'text-rose-700', border: 'border-rose-500/30' }
  }
  if (type.includes('INTERROGATIVE') || type.includes('QUESTION') || type.includes('NGHI VẤN') || type === '?') {
    return { bg: 'bg-sky-500/10', text: 'text-sky-700', border: 'border-sky-500/30' }
  }
  return { bg: 'bg-primary/10', text: 'text-primary', border: 'border-primary/30' }
}

function FormulaDetailCard({ detail, index }: { detail: BackendGrammarFormulaDetail; index: number }) {
  const colors = getFormBadgeColor(detail.form_type || detail.form_label)

  return (
    <View className="bg-surface rounded-xl p-3 border border-border/80 shadow-xs mb-2.5">
      {/* Form badge & Label */}
      <View className="flex-row items-center justify-between mb-2">
        <View className={`px-2.5 py-1 rounded-md border ${colors.bg} ${colors.border}`}>
          <Text className={`text-[11px] font-black ${colors.text}`}>
            {detail.form_label || `Thể ${index + 1}`}
          </Text>
        </View>
        <Text className="text-[10px] font-bold text-textTertiary uppercase">
          {detail.examples?.length || 0} ví dụ mẫu
        </Text>
      </View>

      {/* Pattern formula box */}
      <View className="bg-surfaceSubtle rounded-lg px-3 py-2 border border-border/70 mb-2">
        <Text className="text-[10px] font-bold text-textTertiary uppercase tracking-wider mb-0.5">
          Cấu trúc công thức:
        </Text>
        <Text className="text-xs font-black text-primary font-mono select-text">
          {detail.pattern}
        </Text>
      </View>

      {/* Explanation if available */}
      {detail.explanation ? (
        <Text className="text-[11px] text-textSecondary italic mb-2 leading-4">
          💡 {detail.explanation}
        </Text>
      ) : null}

      {/* 3 Sample Sentences */}
      {detail.examples && detail.examples.length > 0 ? (
        <View className="gap-1.5 mt-1">
          {detail.examples.map((ex, exIdx) => (
            <View
              key={exIdx}
              className="bg-surfaceSubtle/60 rounded-lg p-2 border-l-2 border-primary/60 border border-border/50"
            >
              <View className="flex-row items-start gap-1.5">
                <View className="w-4 h-4 rounded-full bg-primary/10 items-center justify-center mt-0.5">
                  <Text className="text-[9px] font-black text-primary">{exIdx + 1}</Text>
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-bold text-textPrimary leading-4">
                    {ex.sentence_en}
                  </Text>
                  {ex.sentence_vi ? (
                    <Text className="text-[11px] text-textTertiary mt-0.5 leading-4">
                      {ex.sentence_vi}
                    </Text>
                  ) : null}
                  {ex.highlight ? (
                    <View className="mt-1 self-start bg-primary/10 px-1.5 py-0.5 rounded">
                      <Text className="text-[9px] font-semibold text-primary">
                        Nhận diện: {ex.highlight}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function GrammarItemCard({ item }: { item: BackendGrammarPoint }) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)

  const hasFormulaDetails = item.formula_details && item.formula_details.length > 0

  return (
    <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm mb-3.5">
      {/* Visual Image Banner (nếu có) */}
      {item.image_url ? (
        <View className="w-full h-36 rounded-xl overflow-hidden mb-3 border border-border/60 bg-surfaceSubtle">
          <Image
            source={{ uri: resolveMediaUrl(item.image_url) }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
            transition={300}
            cachePolicy="memory-disk"
          />
        </View>
      ) : null}

      <TouchableOpacity
        className="flex-row justify-between items-start"
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View className="flex-1 mr-2.5">
          <View className="flex-row flex-wrap gap-1.5 mb-1.5">
            <View className="bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
              <Text className="text-[10px] font-extrabold text-primary">{item.cefr_level || 'B1'}</Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-md border border-border/60">
              <Text className="text-[10px] font-semibold text-textTertiary">{item.category}</Text>
            </View>
            {item.toeic_relevance && item.toeic_relevance > 0 ? (
              <View className="bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                <Text className="text-[10px] font-bold text-amber-700">TOEIC {item.toeic_relevance}+</Text>
              </View>
            ) : null}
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

      {/* Core Structure Quick Preview */}
      {item.structure_form ? (
        <View className="mt-2.5 bg-surfaceSubtle rounded-xl p-2.5 border border-border/60">
          <Text className="text-[10px] text-textTertiary font-bold uppercase tracking-wider">{t('practice.coreStructure')}</Text>
          <Text className="text-xs font-black text-primary font-mono mt-0.5">{item.structure_form}</Text>
        </View>
      ) : null}

      {/* Chi tiết khi bấm mở rộng */}
      {expanded ? (
        <View className="mt-3.5 pt-3 border-t border-border/60 gap-3.5">
          {/* Rules & Usages */}
          {item.rule_vi || item.description_vi ? (
            <View className="gap-1 bg-surfaceSubtle/50 p-2.5 rounded-xl border border-border/40">
              <View className="flex-row items-center gap-1.5 mb-0.5">
                <BookOpen size={13} color={theme.colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">{t('practice.rulesAndUsage')}</Text>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {item.rule_vi || item.description_vi || item.description_en}
              </Text>
            </View>
          ) : null}

          {/* Công thức bóc tách từng thể (+, -, ?) kèm 3 câu mẫu mỗi thể */}
          {hasFormulaDetails ? (
            <View className="gap-1.5">
              <View className="flex-row items-center justify-between mb-1">
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-black text-textPrimary">
                    Công thức chi tiết & 3 câu mẫu nhận biết
                  </Text>
                </View>
                <Text className="text-[10px] font-bold text-textTertiary">
                  {item.formula_details.length} thể
                </Text>
              </View>

              {item.formula_details.map((detail, fIdx) => (
                <FormulaDetailCard key={fIdx} detail={detail} index={fIdx} />
              ))}
            </View>
          ) : item.examples && item.examples.length > 0 ? (
            /* Fallback danh sách ví dụ thông thường nếu chưa có formula_details */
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

          {/* Lỗi sai thường gặp */}
          {item.common_mistakes ? (
            <View className="bg-amber-500/10 rounded-xl p-3 border border-amber-500/20 gap-1">
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={14} color={theme.colors.warning} />
                <Text className="text-xs font-bold text-amber-900">{t('practice.commonMistakes')}</Text>
              </View>
              <Text className="text-xs text-amber-800 leading-5">{item.common_mistakes}</Text>
            </View>
          ) : null}

          {/* Mẹo làm bài thi TOEIC */}
          {item.usage_notes ? (
            <View className="bg-primary/10 rounded-xl p-3 border border-primary/20 gap-1">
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

export function GrammarHandbookList() {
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
    <View className="flex-1">
      {/* Search & Filter Bar */}
      <View className="px-4 pt-3 pb-2.5 bg-surface border-b border-border/60 gap-2.5">
        <View className="flex-row items-center bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 h-11">
          <Search size={16} color={theme.colors.textTertiary} />
          <TextInput
            className="flex-1 ml-2 text-xs text-textPrimary"
            placeholder={t('practice.grammarSearchPlaceholder')}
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
                  : 'bg-surface border-border'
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

      {/* List Body */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center py-12">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-2 text-xs text-textSecondary font-medium">
            {t('practice.loadingGrammar')}
          </Text>
        </View>
      ) : filteredList.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 py-16">
          <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
            <BookOpen size={30} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">
            {t('practice.noGrammarFound')}
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[280px]">
            {t('practice.noGrammarDesc')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-12"
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => <GrammarItemCard item={item} />}
        />
      )}
    </View>
  )
}
