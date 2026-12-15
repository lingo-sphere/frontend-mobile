// Component hiển thị thẻ ghi chú bài học video trong khóa học cho học viên trên thiết bị di động
import { View, Text, TouchableOpacity } from 'react-native'
import { GraduationCap, Clock, Play, Trash2, Calendar } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import type { UserCourseNoteItem } from '@/features/courses/services/course.service'
import { RichTextContent } from '@/components/ui/rich.text.content'
import { theme } from '@/styles/theme'

interface CourseNoteCardProps {
  note: UserCourseNoteItem
  onPress: (note: UserCourseNoteItem) => void
  onDelete: (note: UserCourseNoteItem) => void
  isDeleting?: boolean
}

export function CourseNoteCard({
  note,
  onPress,
  onDelete,
  isDeleting = false,
}: CourseNoteCardProps) {
  const { t, i18n } = useTranslation()

  const formattedDate = note.created_at
    ? new Date(note.created_at).toLocaleDateString(i18n.language.startsWith('en') ? 'en-US' : 'vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : ''

  return (
    <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs mb-3.5">
      <View className="flex-row items-center justify-between gap-2 mb-2">
        <View className="flex-row items-center gap-1.5 bg-primarySoft px-2.5 py-1 rounded-lg flex-1 mr-2">
          <GraduationCap size={13} color={theme.colors.primary} />
          <Text className="text-[11px] font-bold text-primary flex-1" numberOfLines={1}>
            {note.course_title || t('notes.defaultCourse')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => onPress(note)}
          className="flex-row items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-md"
          activeOpacity={0.7}
        >
          <Clock size={11} color="#059669" />
          <Text className="text-[11px] font-mono font-bold text-emerald-600">
            {note.formatted_time || '00:00'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text className="text-xs font-extrabold text-textPrimary mb-1.5 leading-snug" numberOfLines={2}>
        {note.lesson_title || t('notes.defaultLesson')}
      </Text>

      <View className="bg-surfaceSubtle rounded-xl p-3 border border-border/60 mb-3">
        <RichTextContent html={note.content} baseFontSize={12} />
      </View>

      <View className="flex-row items-center justify-between pt-2.5 border-t border-border/60">
        <View className="flex-row items-center gap-1">
          <Calendar size={11} color={theme.colors.textTertiary} />
          <Text className="text-[11px] text-textTertiary font-medium">
            {formattedDate}
          </Text>
        </View>

        <View className="flex-row items-center gap-2">
          <TouchableOpacity
            onPress={() => onDelete(note)}
            disabled={isDeleting}
            className="w-8 h-8 rounded-lg bg-error/10 items-center justify-center"
            activeOpacity={0.7}
            accessibilityLabel={t('notes.deleteNote')}
          >
            <Trash2 size={13} color={theme.colors.error} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => onPress(note)}
            className="flex-row items-center gap-1.5 bg-primary px-3 py-1.5 rounded-lg shadow-xs"
            activeOpacity={0.85}
          >
            <Play size={11} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-bold text-white">{t('notes.viewLesson')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  )
}
