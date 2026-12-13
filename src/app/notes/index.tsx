// Màn hình sổ tay ghi chú bài giảng video khóa học của học viên trên thiết bị di động
import { useState, useEffect, useMemo, useCallback } from 'react'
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
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Search,
  BookOpen,
  X,
  ArrowRight,
  FilterX,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { type UserCourseNoteItem } from '@/features/courses/services/course.service'
import {
  useMyNotesQuery,
  useDeleteCourseNoteMutation,
} from '@/features/courses/hooks/use.courses.query'
import { CourseNoteCard } from '@/features/notes/components/course.note.card'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'

const ITEMS_PER_PAGE = 9

export default function NotesScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const user = useAuthStore((s) => s.user)
  const {
    data: notes = [],
    isLoading,
    refetch,
  } = useMyNotesQuery(Boolean(user))
  const deleteNoteMutation = useDeleteCourseNoteMutation()

  const [refreshing, setRefreshing] = useState(false)
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL')
  const [currentPage, setCurrentPage] = useState(1)

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([refetch()])
    } catch {
      showToast({ type: 'error', message: t('notes.refreshError') })
    } finally {
      setRefreshing(false)
    }
  }, [refetch, t])

  const courseFilters = useMemo(() => {
    const map = new Map<string, { id: string; title: string; count: number }>()
    for (const note of notes) {
      const cId = note.course_id || 'unknown'
      const existing = map.get(cId)
      if (existing) {
        existing.count += 1
      } else {
        map.set(cId, {
          id: cId,
          title: note.course_title || t('nav.courses'),
          count: 1,
        })
      }
    }
    return Array.from(map.values())
  }, [notes, t])

  const filteredNotes = useMemo(() => {
    return notes.filter((note) => {
      const matchesCourse = selectedCourseId === 'ALL' || note.course_id === selectedCourseId
      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        (note.lesson_title && note.lesson_title.toLowerCase().includes(q)) ||
        (note.course_title && note.course_title.toLowerCase().includes(q)) ||
        (note.content && note.content.toLowerCase().includes(q))

      return matchesCourse && matchesSearch
    })
  }, [notes, selectedCourseId, searchQuery])

  const totalPages = Math.max(1, Math.ceil(filteredNotes.length / ITEMS_PER_PAGE))

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedCourseId])

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [currentPage, totalPages])

  const paginatedNotes = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredNotes.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredNotes, currentPage])

  const handleOpenLesson = (note: UserCourseNoteItem) => {
    router.push({
      pathname: '/course/[courseId]/learn',
      params: {
        courseId: note.course_id,
        lessonId: note.lesson_id,
        t: String(note.timestamp || 0),
      },
    })
  }

  const handleDeleteNote = (note: UserCourseNoteItem) => {
    showConfirm({
      title: t('notes.deleteConfirmTitle'),
      message: t('notes.deleteConfirmMessage', {
        lesson: note.lesson_title || t('notes.thisLesson'),
        time: note.formatted_time || '00:00',
      }),
      confirmText: t('notes.deletePermanently'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setIsDeletingId(note._id)
          await deleteNoteMutation.mutateAsync(note._id)
        } catch {
          showToast({ type: 'error', message: t('notes.deleteError') })
        } finally {
          setIsDeletingId(null)
        }
      },
    })
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedCourseId('ALL')
    setCurrentPage(1)
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('notes.title')}</Text>
          <Text className="text-xs text-textSecondary font-medium">
            {t('notes.countDesc', { count: notes.length })}
          </Text>
        </View>
      </View>

      <View className="flex-1 bg-background">
        <View className="flex-row items-center bg-surface border border-primary/15 rounded-2xl mx-4 mt-3.5 px-3.5 h-12 shadow-xs">
        <Search size={18} color={theme.colors.textSecondary} />
        <TextInput
          className="flex-1 text-xs sm:text-sm text-textPrimary ml-2"
          placeholder={t('notes.searchPlaceholder')}
          placeholderTextColor={theme.colors.textDisabled}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} className="p-1">
            <X size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>

      {courseFilters.length > 0 && (
        <View className="mt-3 mb-1">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="px-4 gap-2"
          >
            <TouchableOpacity
              onPress={() => setSelectedCourseId('ALL')}
              className={`px-3.5 py-1.5 rounded-full border transition-all ${
                selectedCourseId === 'ALL'
                  ? 'bg-primary border-primary shadow-xs'
                  : 'bg-surface border-border'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs ${
                  selectedCourseId === 'ALL'
                    ? 'font-bold text-white'
                    : 'font-semibold text-textSecondary'
                }`}
              >
                {t('common.all')} ({notes.length})
              </Text>
            </TouchableOpacity>

            {courseFilters.map((c) => {
              const isSelected = selectedCourseId === c.id
              return (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedCourseId(c.id)}
                  className={`px-3.5 py-1.5 rounded-full border transition-all max-w-[220px] ${
                    isSelected
                      ? 'bg-primary border-primary shadow-xs'
                      : 'bg-surface border-border'
                  }`}
                  activeOpacity={0.7}
                >
                  <Text
                    numberOfLines={1}
                    className={`text-xs ${
                      isSelected
                        ? 'font-bold text-white'
                        : 'font-semibold text-textSecondary'
                    }`}
                  >
                    {c.title} ({c.count})
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>
      )}

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('notes.loading')}</Text>
        </View>
      ) : notes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-primarySoft items-center justify-center mb-4">
            <BookOpen size={32} color={theme.colors.primary} />
          </View>
          <Text className="text-base font-bold text-textPrimary text-center">
            {t('notes.emptyTitle')}
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-relaxed max-w-[300px]">
            {t('notes.emptyDesc')}
          </Text>
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/(tabs)/courses', params: { tab: 'my-courses', at: String(Date.now()) } })}
            className="mt-6 flex-row items-center gap-2 bg-primary px-5 py-3 rounded-2xl shadow-xs"
            activeOpacity={0.85}
          >
            <Text className="text-xs font-bold text-white">{t('notes.goToCourses')}</Text>
            <ArrowRight size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>
      ) : filteredNotes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-14 h-14 rounded-2xl bg-surfaceSubtle items-center justify-center mb-3 border border-border/80">
            <Search size={26} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-sm font-bold text-textPrimary text-center">
            {t('notes.noMatchTitle')}
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-relaxed max-w-[280px]">
            {t('notes.noMatchDesc')}
          </Text>
          <TouchableOpacity
            onPress={handleClearFilters}
            className="mt-5 flex-row items-center gap-1.5 bg-surfaceSubtle border border-border px-4 py-2 rounded-xl"
            activeOpacity={0.7}
          >
            <FilterX size={14} color={theme.colors.textSecondary} />
            <Text className="text-xs font-semibold text-textSecondary">{t('notes.clearFilters')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={paginatedNotes}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <CourseNoteCard
              note={item}
              onPress={handleOpenLesson}
              onDelete={handleDeleteNote}
              isDeleting={isDeletingId === item._id}
            />
          )}
          contentContainerClassName="p-4 pb-20"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            totalPages > 1 ? (
              <View className="flex-row items-center justify-center gap-3 pt-4">
                <TouchableOpacity
                  onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className={`flex-row items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-surface ${
                    currentPage <= 1 ? 'opacity-40' : ''
                  }`}
                >
                  <ChevronLeft size={16} color={theme.colors.textPrimary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {t('common.previous', { defaultValue: 'Trước' })}
                  </Text>
                </TouchableOpacity>
                <Text className="text-xs font-bold text-textSecondary">
                  {currentPage} / {totalPages}
                </Text>
                <TouchableOpacity
                  onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className={`flex-row items-center gap-1 px-3.5 py-2 rounded-xl border border-border bg-surface ${
                    currentPage >= totalPages ? 'opacity-40' : ''
                  }`}
                >
                  <Text className="text-xs font-bold text-textPrimary">
                    {t('common.next', { defaultValue: 'Sau' })}
                  </Text>
                  <ChevronRight size={16} color={theme.colors.textPrimary} />
                </TouchableOpacity>
              </View>
            ) : undefined
          }
        />
      )}
      </View>
    </SafeAreaView>
  )
}
