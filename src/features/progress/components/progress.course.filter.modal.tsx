// Modal dạng BottomSheet cho phép học viên lựa chọn lọc khóa học hiển thị trên biểu đồ tiến độ chương học
import { useTranslation } from 'react-i18next'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { BookOpen, Check, Layers } from 'lucide-react-native'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { theme } from '@/styles/theme'

export interface CourseFilterItem {
  course_id: string
  title: string
  target_score?: number
}

interface ProgressCourseFilterModalProps {
  visible: boolean
  onClose: () => void
  courses: CourseFilterItem[]
  selectedCourseId: string
  onSelectCourse: (courseId: string) => void
  title?: string
  allLabel?: string
}

export function ProgressCourseFilterModal({
  visible,
  onClose,
  courses,
  selectedCourseId,
  onSelectCourse,
  title,
  allLabel,
}: ProgressCourseFilterModalProps) {
  const { t } = useTranslation()
  const displayTitle = title || t('progressScreen.filterCourseTitle')
  const displayAllLabel = allLabel || t('progressScreen.allCoursesTitle')

  const handleSelect = (courseId: string) => {
    onSelectCourse(courseId)
    onClose()
  }

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={displayTitle}
      subtitle={t("progressScreen.filterCourseSubtitle")}
    >
      <ScrollView className="max-h-[380px] pb-4 gap-2">
        <TouchableOpacity
          className={`flex-row items-center justify-between p-3.5 rounded-2xl border ${
            selectedCourseId === 'all'
              ? 'bg-primarySoft/40 border-primary'
              : 'bg-surface border-border'
          }`}
          onPress={() => handleSelect('all')}
          activeOpacity={0.7}
        >
          <View className="flex-row items-center gap-3 flex-1 pr-2">
            <View
              className={`w-9 h-9 rounded-xl items-center justify-center ${
                selectedCourseId === 'all' ? 'bg-primary' : 'bg-surfaceSubtle'
              }`}
            >
              <Layers
                size={18}
                color={selectedCourseId === 'all' ? theme.colors.white : theme.colors.textTertiary}
              />
            </View>
            <View className="flex-1">
              <Text
                className={`text-xs font-extrabold ${
                  selectedCourseId === 'all' ? 'text-primary' : 'text-textPrimary'
                }`}
              >
                {displayAllLabel}
              </Text>
              <Text className="text-[10px] text-textTertiary mt-0.5">
                {t('progressScreen.viewAllChapterTests')}
              </Text>
            </View>
          </View>
          {selectedCourseId === 'all' && (
            <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
              <Check size={14} color={theme.colors.white} />
            </View>
          )}
        </TouchableOpacity>

        {courses.map((c) => {
          const isSelected = selectedCourseId === c.course_id
          return (
            <TouchableOpacity
              key={c.course_id}
              className={`flex-row items-center justify-between p-3.5 rounded-2xl border ${
                isSelected
                  ? 'bg-primarySoft/40 border-primary'
                  : 'bg-surface border-border'
              }`}
              onPress={() => handleSelect(c.course_id)}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-3 flex-1 pr-2">
                <View
                  className={`w-9 h-9 rounded-xl items-center justify-center ${
                    isSelected ? 'bg-primary' : 'bg-surfaceSubtle'
                  }`}
                >
                  <BookOpen
                    size={18}
                    color={isSelected ? theme.colors.white : theme.colors.textTertiary}
                  />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-xs font-extrabold ${
                      isSelected ? 'text-primary' : 'text-textPrimary'
                    }`}
                    numberOfLines={1}
                  >
                    {c.title}
                  </Text>
                  {c.target_score ? (
                    <Text className="text-[10px] text-textTertiary mt-0.5">
                      {t('progressScreen.targetOutputToeic', { score: c.target_score })}
                    </Text>
                  ) : null}
                </View>
              </View>
              {isSelected && (
                <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
                  <Check size={14} color={theme.colors.white} />
                </View>
              )}
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </AppBottomSheet>
  )
}
