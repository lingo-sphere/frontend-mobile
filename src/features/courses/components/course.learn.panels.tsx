// Các tab phụ Ghi chú, Hỏi đáp và Giáo trình được chuẩn hóa giao diện sáng/tối cho màn hình học khóa học.
import {
  ActivityIndicator,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  Play,
  Plus,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { RichTextContent } from '@/components/ui/rich.text.content'
import type { CourseModule, Lesson } from '@/types/api.types'
import type { CourseNoteItem, CourseQnAItem } from '@/features/courses/services/course.service'
import { uiLocale } from '@/i18n/ui.text'

interface NotesPanelProps {
  notes: CourseNoteItem[]
  currentTimestampSec: number
  newNoteContent: string
  isAddingNote: boolean
  onChangeNote: (value: string) => void
  onAddNote: () => void
  onDeleteNote: (noteId: string) => void
  onSeekToTimestamp: (seconds: number) => void
}

export function CourseLearnNotesPanel({
  notes,
  currentTimestampSec,
  newNoteContent,
  isAddingNote,
  onChangeNote,
  onAddNote,
  onDeleteNote,
  onSeekToTimestamp,
}: NotesPanelProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const formattedNow = `${Math.floor(currentTimestampSec / 60)}:${Math.floor(currentTimestampSec % 60)
    .toString()
    .padStart(2, '0')}`

  return (
    <View className="gap-3.5">
      <View className="bg-surface rounded-3xl p-4 border border-border/80">
        <View className="flex-row items-center justify-between mb-2.5">
          <Text className="text-xs font-extrabold text-textPrimary">{t('courseLearn.addNoteTitle')}</Text>
          <View className="flex-row items-center gap-1 bg-primarySoft px-2.5 py-1 rounded-full border border-primary/15">
            <Clock size={11} color={colors.primary} />
            <Text className="text-[10.5px] font-extrabold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
              {t('courseLearn.timestampMarker', { time: formattedNow })}
            </Text>
          </View>
        </View>
        <TextInput
          className="bg-surfaceSubtle border border-border/80 rounded-2xl p-3.5 text-xs text-textPrimary min-h-[84px] mb-3"
          textAlignVertical="top"
          placeholder={t('courseLearn.notePlaceholder')}
          placeholderTextColor={colors.textTertiary}
          multiline
          value={newNoteContent}
          onChangeText={onChangeNote}
        />
        <TouchableOpacity
          className={`bg-primary py-3 rounded-2xl items-center flex-row justify-center gap-1.5 ${
            isAddingNote || !newNoteContent.trim() ? 'opacity-50' : ''
          }`}
          onPress={onAddNote}
          disabled={isAddingNote || !newNoteContent.trim()}
          activeOpacity={0.85}
        >
          {isAddingNote ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Plus size={15} color="#FFFFFF" />
              <Text className="text-xs font-extrabold text-primaryForeground">{t('courseLearn.saveNoteBtn')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View className="gap-2.5">
        {notes.map((note) => (
          <View key={note._id} className="bg-surface rounded-2xl p-4 border border-border/80">
            <View className="flex-row items-center justify-between mb-2">
              <TouchableOpacity
                onPress={() => onSeekToTimestamp(note.timestamp)}
                className="bg-primarySoft px-2.5 py-1 rounded-full flex-row items-center gap-1 border border-primary/15"
                activeOpacity={0.75}
              >
                <Clock size={11} color={colors.primary} />
                <Text className="text-[11px] font-extrabold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
                  {Math.floor(note.timestamp / 60)}:{(note.timestamp % 60).toString().padStart(2, '0')}
                </Text>
              </TouchableOpacity>

              <View className="flex-row items-center gap-2">
                <Text className="text-[10.5px] text-textTertiary font-medium">
                  {new Date(note.created_at).toLocaleDateString(uiLocale())}
                </Text>
                <TouchableOpacity
                  onPress={() => onDeleteNote(note._id)}
                  className="w-7 h-7 rounded-lg bg-errorSoft items-center justify-center"
                  activeOpacity={0.7}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Trash2 size={12} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
            <Text className="text-[13px] text-textPrimary leading-5">{note.content}</Text>
          </View>
        ))}

        {notes.length === 0 ? (
          <View className="bg-surface rounded-3xl py-8 px-6 border border-border/75 items-center justify-center">
            <View className="w-11 h-11 rounded-2xl bg-surfaceSubtle items-center justify-center mb-2.5 border border-border/70">
              <BookOpen size={18} color={colors.textTertiary} />
            </View>
            <Text className="text-xs text-textSecondary font-semibold text-center">
              {t('courseLearn.noNotesYet')}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

interface QnaPanelProps {
  items: CourseQnAItem[]
  newTitle: string
  newBody: string
  isAsking: boolean
  replyingId: string | null
  replyText: string
  isSubmittingReply: boolean
  onChangeTitle: (value: string) => void
  onChangeBody: (value: string) => void
  onCreateQnA: () => void
  onUpvote: (qnaId: string) => void
  onToggleReply: (qnaId: string) => void
  onChangeReplyText: (value: string) => void
  onSubmitReply: (qnaId: string) => void
}

export function CourseLearnQnaPanel({
  items,
  newTitle,
  newBody,
  isAsking,
  replyingId,
  replyText,
  isSubmittingReply,
  onChangeTitle,
  onChangeBody,
  onCreateQnA,
  onUpvote,
  onToggleReply,
  onChangeReplyText,
  onSubmitReply,
}: QnaPanelProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()

  return (
    <View className="gap-3.5">
      <View className="bg-surface rounded-3xl p-4 border border-border/80">
        <Text className="text-xs font-extrabold text-textPrimary mb-2.5">
          {t('courseLearn.askQuestionTitle')}
        </Text>
        <TextInput
          className="bg-surfaceSubtle border border-border/80 rounded-2xl px-3.5 py-2.5 text-xs text-textPrimary mb-2"
          placeholder={t('courseLearn.questionTitlePlaceholder')}
          placeholderTextColor={colors.textTertiary}
          value={newTitle}
          onChangeText={onChangeTitle}
        />
        <TextInput
          className="bg-surfaceSubtle border border-border/80 rounded-2xl p-3.5 text-xs text-textPrimary min-h-[72px] mb-3"
          textAlignVertical="top"
          placeholder={t('courseLearn.questionDetailPlaceholder')}
          placeholderTextColor={colors.textTertiary}
          multiline
          value={newBody}
          onChangeText={onChangeBody}
        />
        <TouchableOpacity
          className={`bg-primary py-3 rounded-2xl items-center ${
            isAsking || !newTitle.trim() ? 'opacity-50' : ''
          }`}
          onPress={onCreateQnA}
          disabled={isAsking || !newTitle.trim()}
          activeOpacity={0.85}
        >
          {isAsking ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text className="text-xs font-extrabold text-primaryForeground">
              {t('courseLearn.sendQuestionBtn')}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <View className="gap-3">
        {items.map((item) => (
          <View key={item._id} className="bg-surface rounded-2xl p-4 border border-border/80">
            <View className="flex-row items-center justify-between mb-2">
              <View className="flex-row items-center gap-2 flex-1 mr-2">
                <View className="w-7 h-7 rounded-full bg-primarySoft items-center justify-center border border-primary/15">
                  <Text className="text-[11px] font-extrabold text-primary">
                    {(item.author_name || 'H').charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                  {item.author_name}
                </Text>
              </View>
              <TouchableOpacity
                className={`flex-row items-center gap-1 px-2.5 py-1 rounded-full border ${
                  item.upvoted ? 'bg-primarySoft border-primary/40' : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => onUpvote(item._id)}
                activeOpacity={0.75}
              >
                <ThumbsUp size={11} color={item.upvoted ? colors.primary : colors.textTertiary} />
                <Text
                  className={`text-[10.5px] font-bold ${
                    item.upvoted ? 'text-primary' : 'text-textSecondary'
                  }`}
                >
                  {item.upvotes}
                </Text>
              </TouchableOpacity>
            </View>
            <Text className="text-[13px] font-extrabold text-textPrimary mb-1">{item.title}</Text>
            {item.body ? (
              <View className="mb-2">
                <RichTextContent html={item.body} baseFontSize={12} />
              </View>
            ) : null}

            {item.answers && item.answers.length > 0 ? (
              <View className="bg-surfaceSubtle rounded-2xl p-3 gap-2 mt-1 border border-border/60">
                {item.answers.map((ans, aIdx) => (
                  <View
                    key={ans._id || aIdx}
                    className="border-b border-border/60 pb-2 last:border-b-0 last:pb-0"
                  >
                    <Text className="text-[11px] font-extrabold text-primary">
                      {ans.author || t('courseLearn.tutorOrStudent')}
                    </Text>
                    <View className="mt-1">
                      <RichTextContent html={ans.body} baseFontSize={12} />
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            <TouchableOpacity
              className="mt-2.5 pt-2.5 border-t border-border/60 flex-row items-center gap-1.5"
              onPress={() => onToggleReply(item._id)}
              activeOpacity={0.7}
            >
              <MessageSquare size={12} color={colors.primary} />
              <Text className="text-[11px] font-bold text-primary">
                {replyingId === item._id ? t('courseLearn.closeReply') : t('courseLearn.replyDiscussion')}
              </Text>
            </TouchableOpacity>

            {replyingId === item._id ? (
              <View className="mt-2.5 flex-row gap-2">
                <TextInput
                  className="flex-1 bg-surfaceSubtle border border-border rounded-xl px-3 py-2 text-xs text-textPrimary"
                  placeholder={t('courseLearn.replyPlaceholder')}
                  placeholderTextColor={colors.textTertiary}
                  value={replyText}
                  onChangeText={onChangeReplyText}
                />
                <TouchableOpacity
                  className={`bg-primary px-3.5 rounded-xl items-center justify-center ${
                    isSubmittingReply || !replyText.trim() ? 'opacity-50' : ''
                  }`}
                  onPress={() => onSubmitReply(item._id)}
                  disabled={isSubmittingReply || !replyText.trim()}
                  activeOpacity={0.85}
                >
                  {isSubmittingReply ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Send size={13} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ))}

        {items.length === 0 ? (
          <View className="bg-surface rounded-3xl py-8 px-6 border border-border/75 items-center justify-center">
            <View className="w-11 h-11 rounded-2xl bg-surfaceSubtle items-center justify-center mb-2.5 border border-border/70">
              <MessageSquare size={18} color={colors.textTertiary} />
            </View>
            <Text className="text-xs text-textSecondary font-semibold text-center">
              {t('courseLearn.noQuestionsYet')}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  )
}

interface SyllabusPanelProps {
  modules: CourseModule[]
  activeLessonId: string
  completedLessons: Set<string>
  isModuleLockedById: (moduleId: string) => boolean
  onSelectLesson: (lesson: Lesson, moduleId: string) => void
}

export function CourseLearnSyllabusPanel({
  modules,
  activeLessonId,
  completedLessons,
  isModuleLockedById,
  onSelectLesson,
}: SyllabusPanelProps) {
  const { t } = useTranslation()
  const { colors } = useTheme()

  return (
    <View className="gap-3">
      {modules.map((mod, mIdx) => {
        const modKey = mod._id
        const modLessons = mod.lessons || []
        const modLocked = isModuleLockedById(modKey)
        const modDoneCount = modLessons.filter((l) => completedLessons.has(l._id)).length

        return (
          <View key={modKey} className="bg-surface rounded-3xl p-4 border border-border/80">
            <View className="flex-row items-center justify-between gap-2 mb-3">
              <View className="flex-row items-center gap-2 flex-1">
                {modLocked ? (
                  <View className="w-6 h-6 rounded-lg bg-surfaceSubtle items-center justify-center border border-border">
                    <Lock size={12} color={colors.textTertiary} />
                  </View>
                ) : null}
                <Text className="text-xs font-extrabold text-textPrimary flex-1" numberOfLines={2}>
                  {t('courseLearn.chapterTitle', { number: mIdx + 1, title: mod.title })}
                </Text>
              </View>
              <View className="bg-primarySoft px-2.5 py-1 rounded-full border border-primary/15">
                <Text className="text-[10px] font-extrabold text-primary" style={{ fontVariant: ['tabular-nums'] }}>
                  {modDoneCount}/{modLessons.length}
                </Text>
              </View>
            </View>

            <View className="gap-2">
              {modLessons.map((les, lIdx) => {
                const lesKey = les._id
                const isCurrent = lesKey === activeLessonId
                const isDone = completedLessons.has(lesKey)
                const isLockedLesson = modLocked && !les.is_free_preview

                return (
                  <TouchableOpacity
                    key={lesKey}
                    className={`flex-row items-center justify-between p-3 rounded-2xl border ${
                      isCurrent
                        ? 'bg-primarySoft border-primary/50'
                        : 'bg-surfaceSubtle/80 border-border/65'
                    } ${isLockedLesson ? 'opacity-55' : ''}`}
                    onPress={() => onSelectLesson(les, modKey)}
                    activeOpacity={0.75}
                  >
                    <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                      {isLockedLesson ? (
                        <View className="w-7 h-7 rounded-full bg-surface items-center justify-center border border-border">
                          <Lock size={12} color={colors.textTertiary} />
                        </View>
                      ) : isDone ? (
                        <View className="w-7 h-7 rounded-full bg-successSoft items-center justify-center">
                          <CheckCircle2 size={15} color={colors.success} />
                        </View>
                      ) : isCurrent ? (
                        <View className="w-7 h-7 rounded-full bg-primary items-center justify-center">
                          <Play size={12} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 1 }} />
                        </View>
                      ) : (
                        <View className="w-7 h-7 rounded-full bg-surface items-center justify-center border border-border">
                          <Text className="text-[10.5px] font-extrabold text-textTertiary">
                            {lIdx + 1}
                          </Text>
                        </View>
                      )}

                      <View className="flex-1">
                        <Text
                          className={`text-xs leading-4 ${
                            isCurrent ? 'font-extrabold text-primary' : 'font-semibold text-textPrimary'
                          }`}
                          numberOfLines={2}
                        >
                          {les.title}
                        </Text>
                      </View>
                    </View>

                    {les.duration_seconds ? (
                      <View className="bg-surface px-2 py-0.5 rounded-md border border-border/60">
                        <Text className="text-[10px] font-semibold text-textTertiary" style={{ fontVariant: ['tabular-nums'] }}>
                          {Math.max(1, Math.round(les.duration_seconds / 60))}p
                        </Text>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
        )
      })}
    </View>
  )
}
