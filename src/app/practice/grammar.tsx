// Màn hình Thư viện Ngữ pháp TOEIC trọng điểm tra cứu lý thuyết ví dụ và cấu trúc câu
import React, { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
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
  const [expanded, setExpanded] = useState(false)

  return (
    <View style={styles.card}>
      <TouchableOpacity
        style={styles.cardHeader}
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeaderContent}>
          <View style={styles.tagRow}>
            <View style={styles.cefrBadge}>
              <Text style={styles.cefrBadgeText}>{item.cefr_level || 'B1'}</Text>
            </View>
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{item.category}</Text>
            </View>
          </View>
          <Text style={styles.cardTitleVi}>{item.title_vi || item.title_en}</Text>
          <Text style={styles.cardTitleEn}>{item.title_en}</Text>
        </View>

        {expanded ? (
          <ChevronUp size={20} color={theme.colors.textTertiary} />
        ) : (
          <ChevronDown size={20} color={theme.colors.textTertiary} />
        )}
      </TouchableOpacity>

      {item.structure_form ? (
        <View style={styles.structureBox}>
          <Text style={styles.structureLabel}>Cấu trúc:</Text>
          <Text style={styles.structureFormula}>{item.structure_form}</Text>
        </View>
      ) : null}

      {expanded ? (
        <View style={styles.expandedContent}>
          {item.rule_vi || item.description_vi ? (
            <View style={styles.ruleSection}>
              <Text style={styles.sectionSubtitle}>Quy tắc & Cách dùng:</Text>
              <Text style={styles.sectionBody}>
                {item.rule_vi || item.description_vi || item.description_en}
              </Text>
            </View>
          ) : null}

          {item.examples && item.examples.length > 0 ? (
            <View style={styles.examplesSection}>
              <Text style={styles.sectionSubtitle}>Ví dụ minh họa:</Text>
              {item.examples.map((ex, idx) => (
                <View key={idx} style={styles.exampleCard}>
                  <Text style={styles.exampleSentenceEn}>{ex.sentence_en}</Text>
                  {ex.sentence_vi ? (
                    <Text style={styles.exampleSentenceVi}>{ex.sentence_vi}</Text>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {item.common_mistakes ? (
            <View style={styles.mistakeBox}>
              <View style={styles.boxTitleRow}>
                <AlertTriangle size={15} color={theme.colors.warning} />
                <Text style={styles.mistakeTitle}>Lỗi sai thường gặp</Text>
              </View>
              <Text style={styles.boxText}>{item.common_mistakes}</Text>
            </View>
          ) : null}

          {item.usage_notes ? (
            <View style={styles.notesBox}>
              <View style={styles.boxTitleRow}>
                <Lightbulb size={15} color={theme.colors.primary} />
                <Text style={styles.notesTitle}>Mẹo thi TOEIC</Text>
              </View>
              <Text style={styles.boxText}>{item.usage_notes}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export default function GrammarLibraryScreen() {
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Ngữ pháp TOEIC</Text>
          <Text style={styles.headerSubtitle}>Trọng điểm Part 5 & Part 6</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputWrap}>
          <Search size={18} color={theme.colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm điểm ngữ pháp, thì, liên từ..."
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
          contentContainerStyle={styles.categoryRow}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.categoryChip,
                selectedCategory === item && styles.categoryChipActive,
              ]}
              onPress={() => setSelectedCategory(item)}
              activeOpacity={0.7}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === item && styles.categoryChipTextActive,
                ]}
              >
                {item === 'ALL' ? 'Tất cả' : item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải danh sách điểm ngữ pháp...</Text>
        </View>
      ) : filteredList.length === 0 ? (
        <View style={styles.emptyBox}>
          <BookOpen size={48} color={theme.colors.textTertiary} />
          <Text style={styles.emptyTitle}>Không tìm thấy điểm ngữ pháp</Text>
          <Text style={styles.emptyDesc}>
            Thử tìm kiếm với từ khóa khác hoặc chuyển sang danh mục khác.
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <GrammarItemCard item={item} />}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: theme.colors.card,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
    gap: 10,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  categoryRow: {
    gap: 8,
    paddingBottom: 4,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  categoryChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  categoryChipTextActive: {
    color: '#FFF',
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardHeaderContent: {
    flex: 1,
    marginRight: 10,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  cefrBadge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  cefrBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  categoryBadge: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textTertiary,
  },
  cardTitleVi: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  cardTitleEn: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  structureBox: {
    marginTop: 10,
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  structureLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    fontWeight: '600',
  },
  structureFormula: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.primary,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  expandedContent: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.borderLight,
    gap: 12,
  },
  ruleSection: {
    gap: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  sectionBody: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 19,
  },
  examplesSection: {
    gap: 6,
  },
  exampleCard: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 10,
    gap: 2,
  },
  exampleSentenceEn: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  exampleSentenceVi: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  mistakeBox: {
    backgroundColor: '#fffbeb',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#fde68a',
    gap: 4,
  },
  boxTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mistakeTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d97706',
  },
  notesBox: {
    backgroundColor: theme.colors.primaryLight,
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 4,
  },
  notesTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  boxText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 17,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 14,
  },
  emptyDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
  },
})
