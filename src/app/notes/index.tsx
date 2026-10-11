// Màn hình sổ tay ghi chú bài giảng video khóa học của học viên trên thiết bị di động.
import React, { useState, useEffect, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Search,
  BookOpen,
  X,
  ArrowRight,
  FilterX,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { courseService, type UserCourseNoteItem } from '@/features/courses/services/course.service'
import { CourseNoteCard } from '@/features/notes/components/course.note.card'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function NotesScreen() {
  const [notes, setNotes] = useState<UserCourseNoteItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCourseId, setSelectedCourseId] = useState<string>('ALL')

  const fetchNotes = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await courseService.getMyNotes()
      setNotes(data || [])
    } catch {
      showToast({ type: 'error', message: 'Không thể tải danh sách ghi chú. Vui lòng thử lại.' })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotes()
  }, [fetchNotes])

  const handleRefresh = async () => {
    try {
      setIsRefreshing(true)
      const data = await courseService.getMyNotes()
      setNotes(data || [])
    } catch {
      showToast({ type: 'error', message: 'Không thể làm mới danh sách ghi chú.' })
    } finally {
      setIsRefreshing(false)
    }
  }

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
          title: note.course_title || 'Khóa học',
          count: 1,
        })
      }
    }
    return Array.from(map.values())
  }, [notes])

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
      title: 'Xóa ghi chú',
      message: `Bạn có chắc chắn muốn xóa ghi chú tại bài học "${note.lesson_title || 'này'}" (mốc ${note.formatted_time || '00:00'})? Hành động này không thể hoàn tác.`,
      confirmText: 'Xóa vĩnh viễn',
      cancelText: 'Hủy',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          setIsDeletingId(note._id)
          await courseService.deleteCourseNote(note._id)
          setNotes((prev) => prev.filter((item) => item._id !== note._id))
          showToast({ type: 'success', message: 'Đã xóa ghi chú thành công' })
        } catch {
          showToast({ type: 'error', message: 'Không thể xóa ghi chú. Vui lòng thử lại.' })
        } finally {
          setIsDeletingId(null)
        }
      },
    })
  }

  const handleClearFilters = () => {
    setSearchQuery('')
    setSelectedCourseId('ALL')
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">Sổ tay ghi chú</Text>
          <Text className="text-xs text-textSecondary font-medium">
            {notes.length} ghi chú bài giảng video
          </Text>
        </View>
      </View>

      <View className="flex-row items-center bg-surface border border-primary/15 rounded-2xl mx-4 mt-3.5 px-3.5 h-12 shadow-xs">
        <Search size={18} color={theme.colors.textSecondary} />
        <TextInput
          className="flex-1 text-xs sm:text-sm text-textPrimary ml-2"
          placeholder="Tìm kiếm nội dung, bài học, khóa học..."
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
                  : 'bg-surface border-border/80'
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
                Tất cả ({notes.length})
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
                      : 'bg-surface border-border/80'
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
          <Text className="mt-3 text-sm font-medium text-textSecondary">Đang tải ghi chú...</Text>
        </View>
      ) : notes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-3xl bg-primarySoft items-center justify-center mb-4">
            <BookOpen size={32} color={theme.colors.primary} />
          </View>
          <Text className="text-base font-bold text-textPrimary text-center">
            Chưa có ghi chú bài học nào
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-2 leading-relaxed max-w-[300px]">
            Trong quá trình học các khóa học, hãy sử dụng tính năng Ghi chú trong video bài giảng để lưu lại những điểm kiến thức quan trọng tại mốc thời gian đó nhé!
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/courses')}
            className="mt-6 flex-row items-center gap-2 bg-primary px-5 py-3 rounded-2xl shadow-xs"
            activeOpacity={0.85}
          >
            <Text className="text-xs font-bold text-white">Đến Khóa học của tôi</Text>
            <ArrowRight size={14} color="#ffffff" />
          </TouchableOpacity>
        </View>
      ) : filteredNotes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-14 h-14 rounded-2xl bg-surfaceSubtle items-center justify-center mb-3 border border-border/80">
            <Search size={26} color={theme.colors.textTertiary} />
          </View>
          <Text className="text-sm font-bold text-textPrimary text-center">
            Không tìm thấy ghi chú phù hợp
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-relaxed max-w-[280px]">
            Vui lòng thử lại với từ khóa tìm kiếm hoặc chọn bộ lọc khóa học khác.
          </Text>
          <TouchableOpacity
            onPress={handleClearFilters}
            className="mt-5 flex-row items-center gap-1.5 bg-surfaceSubtle border border-border px-4 py-2 rounded-xl"
            activeOpacity={0.7}
          >
            <FilterX size={14} color={theme.colors.textSecondary} />
            <Text className="text-xs font-semibold text-textSecondary">Xóa bộ lọc</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredNotes}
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
          onRefresh={handleRefresh}
          refreshing={isRefreshing}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}
