// Màn hình khám phá danh mục chủ đề từ vựng phân loại theo trình độ CEFR và tìm kiếm
import { useState, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  BookOpen,
  Sparkles,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FolderOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useTopicsQuery } from '@/features/vocabulary/hooks/use.vocabulary.query'
import type { BackendTopic } from '@/features/vocabulary/services/vocabulary.service'

const CEFR_LEVELS = ['ALL', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const

export default function VocabularyTopicsScreen() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isEn = i18n.language === 'en'
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLevel, setSelectedLevel] = useState<string>('ALL')
  const [refreshing, setRefreshing] = useState(false)

  const {
    data: topics = [],
    isLoading,
    isError,
    refetch,
  } = useTopicsQuery()

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([refetch()])
    } finally {
      setRefreshing(false)
    }
  }, [refetch])

  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const topicLevel = t.cefr_level || 'A1'
      const matchLevel =
        selectedLevel === 'ALL' ||
        topicLevel.toUpperCase() === selectedLevel.toUpperCase()

      if (!matchLevel) return false

      const q = searchQuery.toLowerCase().trim()
      if (!q) return true

      const nameVi = (t.name_vi || '').toLowerCase()
      const nameEn = (t.name_en || '').toLowerCase()
      const slug = (t.slug || '').toLowerCase()

      return nameVi.includes(q) || nameEn.includes(q) || slug.includes(q)
    })
  }, [topics, searchQuery, selectedLevel])

  const getCefrBadgeStyle = (level: string) => {
    switch (level.toUpperCase()) {
      case 'A1':
      case 'A2':
        return 'bg-emerald-500/10 border-emerald-500/30 text-success'
      case 'B1':
      case 'B2':
        return 'bg-sky-500/10 border-sky-500/30 text-sky-600'
      case 'C1':
      case 'C2':
        return 'bg-purple-500/10 border-purple-500/30 text-purple-600'
      default:
        return 'bg-surfaceSubtle border-border/80 text-textSecondary'
    }
  }

  const handleSelectTopic = (topic: BackendTopic) => {
    const targetTopicId = topic._id || topic.id || ''
    if (!targetTopicId) return

    router.push({
      pathname: '/vocabulary/topic/[topicId]',
      params: {
        topicId: targetTopicId,
        title: topic.name_vi || topic.name_en || '',
        name_en: topic.name_en || '',
        name_vi: topic.name_vi || '',
        cefr_level: topic.cefr_level || 'A1',
        description_vi: topic.description_vi || '',
        lexical_count: String(topic.lexical_count || 0),
      },
    })
  }

  const renderHeader = () => (
    <View className="mb-3.5">
      <View className="flex-row items-center bg-surface rounded-2xl px-3.5 h-11 border border-border/80 shadow-xs mb-3">
        <Search size={16} color={theme.colors.textTertiary} />
        <TextInput
          className="flex-1 text-xs text-textPrimary ml-2"
          placeholder={t('vocabExtra.topicsSearchPlaceholder')}
          placeholderTextColor={theme.colors.textTertiary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-row gap-2 pb-1">
        {CEFR_LEVELS.map((lvl) => {
          const isSelected = selectedLevel === lvl
          return (
            <TouchableOpacity
              key={lvl}
              className={`px-3 py-1.5 rounded-xl border ${
                isSelected ? 'bg-primary border-primary shadow-xs' : 'bg-surface border-border'
              }`}
              onPress={() => setSelectedLevel(lvl)}
              activeOpacity={0.8}
            >
              <Text className={`text-xs font-bold ${isSelected ? 'text-primaryForeground' : 'text-textSecondary'}`}>
                {lvl === 'ALL' ? t('vocabExtra.allLevels') : t('vocabExtra.levelPrefix', { level: lvl })}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )

  const renderEmptyComponent = () => {
    if (isLoading && topics.length === 0) {
      return (
        <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-4">
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text className="text-xs text-textSecondary font-semibold mt-2.5">{t('vocabExtra.loadingTopics')}</Text>
        </View>
      )
    }

    if (isError && topics.length === 0) {
      return (
        <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-4">
          <View className="w-14 h-14 rounded-2xl bg-errorSoft items-center justify-center mb-3 border border-error/20">
            <AlertCircle size={26} color={theme.colors.error} />
          </View>
          <Text className="text-sm font-bold text-textPrimary">{t('vocabExtra.loadTopicsError')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1 mb-4 leading-5 max-w-[260px]">
            {t('vocabExtra.loadTopicsErrorSub')}
          </Text>
          <TouchableOpacity
            className="flex-row items-center bg-primary px-5 py-2.5 rounded-xl shadow-xs gap-2"
            onPress={() => refetch()}
            activeOpacity={0.85}
          >
            <RefreshCw size={14} color="#ffffff" />
            <Text className="text-xs font-bold text-primaryForeground">{t('vocabExtra.retry')}</Text>
          </TouchableOpacity>
        </View>
      )
    }

    return (
      <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-xs mt-4">
        <FolderOpen size={38} color={theme.colors.textTertiary} />
        <Text className="text-sm font-bold text-textPrimary mt-3">{t('vocabExtra.noTopicsFound')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
          {t('vocabExtra.noTopicsFoundSub')}
        </Text>
      </View>
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top', 'left', 'right']}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary">{t('vocabExtra.topicsTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('vocabExtra.topicsSubtitle')}</Text>
        </View>
        <View className="w-9" />
      </View>

      <View className="flex-1 bg-background">
      <FlatList
        data={filteredTopics}
        keyExtractor={(item, index) => item._id || item.id || String(index)}
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => (
          <TouchableOpacity
            className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs mb-3"
            onPress={() => handleSelectTopic(item)}
            activeOpacity={0.85}
          >
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                <View className="w-10 h-10 rounded-2xl bg-primarySoft items-center justify-center border border-primary/20">
                  <BookOpen size={18} color={theme.colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-bold text-textPrimary leading-5">{isEn ? (item.name_en || item.name_vi) : (item.name_vi || item.name_en)}</Text>
                  <Text className="text-[11px] text-textTertiary font-medium">{isEn ? item.name_vi : item.name_en}</Text>
                </View>
              </View>
              <View className={`px-2.5 py-1 rounded-xl border ${getCefrBadgeStyle(item.cefr_level || 'A1')}`}>
                <Text className="text-[10px] font-black">{item.cefr_level || 'A1'}</Text>
              </View>
            </View>

            {item.description_vi ? (
              <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
                {item.description_vi}
              </Text>
            ) : null}

            <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={13} color={theme.colors.warning} />
                <Text className="text-[11px] font-bold text-textPrimary">{t('vocabExtra.coreVocabularyCount', { count: item.lexical_count || 0 })}</Text>
              </View>
              <View className="flex-row items-center gap-0.5">
                <Text className="text-xs font-bold text-primary">{t('vocabExtra.exploreTopic')}</Text>
                <ChevronRight size={14} color={theme.colors.primary} />
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={renderEmptyComponent}
      />
      </View>
    </SafeAreaView>
  )
}
