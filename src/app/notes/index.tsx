// Màn hình sổ tay ghi chú học tập cá nhân của học viên
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Plus,
  Search,
  Pin,
  Trash2,
  BookOpen,
  X,
  Check,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useNotes } from '@/features/notes/hooks/use.notes'
import {
  NOTE_TARGET_LABELS,
  type NoteTargetType,
  type UserNote,
  type CreateNoteForm,
} from '@/features/notes/types/notes'

const FILTER_TYPES: Array<{ key: NoteTargetType | 'ALL'; label: string }> = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'VOCABULARY', label: 'Từ vựng' },
  { key: 'GRAMMAR', label: 'Ngữ pháp' },
  { key: 'IPA', label: 'IPA' },
  { key: 'PRACTICE_QUESTION', label: 'Câu hỏi' },
  { key: 'LISTENING_SEGMENT', label: 'Nghe' },
  { key: 'SPEAKING_EXERCISE', label: 'Nói' },
  { key: 'WRITING_EXERCISE', label: 'Viết' },
]

export default function NotesScreen() {
  const {
    notes,
    rawNotesCount,
    isLoading,
    selectedType,
    setSelectedType,
    searchQuery,
    setSearchQuery,
    refresh,
    addNote,
    togglePin,
    removeNote,
  } = useNotes()

  const [isModalVisible, setIsModalVisible] = useState(false)
  const [formTitle, setFormTitle] = useState('')
  const [formContent, setFormContent] = useState('')
  const [formType, setFormType] = useState<NoteTargetType>('VOCABULARY')
  const [formPinned, setFormPinned] = useState(false)

  const handleOpenAddModal = () => {
    setFormTitle('')
    setFormContent('')
    setFormType('VOCABULARY')
    setFormPinned(false)
    setIsModalVisible(true)
  }

  const handleSaveNote = async () => {
    if (!formContent.trim()) {
      Alert.alert('Thông báo', 'Vui lòng nhập nội dung ghi chú!')
      return
    }

    const payload: CreateNoteForm = {
      title: formTitle.trim() || 'Ghi chú học tập',
      content: formContent.trim(),
      targetType: formType,
      isPinned: formPinned,
    }

    await addNote(payload)
    setIsModalVisible(false)
  }

  const handleDeleteConfirm = (note: UserNote) => {
    Alert.alert(
      'Xóa ghi chú',
      'Bạn có chắc chắn muốn xóa ghi chú này không?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => removeNote(note.id),
        },
      ]
    )
  }

  const formatDate = (iso: string) => {
    try {
      const d = new Date(iso)
      return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`
    } catch {
      return ''
    }
  }

  const renderNoteCard = ({ item }: { item: UserNote }) => {
    return (
      <View
        className={`rounded-2xl p-4 border shadow-sm ${
          item.isPinned
            ? 'border-warning/50 bg-warningSoft/30'
            : 'bg-surface border-primary/10'
        }`}
      >
        <View className="flex-row justify-between items-center mb-2.5">
          <View className="bg-primarySoft px-2.5 py-0.5 rounded-lg border border-primary/20">
            <Text className="text-[11px] font-bold text-primary">{NOTE_TARGET_LABELS[item.targetType]}</Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Text className="text-[11px] font-medium text-textSecondary">{formatDate(item.updatedAt)}</Text>
            <TouchableOpacity
              onPress={() => togglePin(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1 rounded-lg bg-surfaceSubtle"
            >
              <Pin
                size={15}
                color={item.isPinned ? theme.colors.warning : theme.colors.textSecondary}
                fill={item.isPinned ? theme.colors.warning : 'transparent'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteConfirm(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1 rounded-lg bg-error/10"
            >
              <Trash2 size={15} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        {item.title ? <Text className="text-sm font-bold text-textPrimary mb-1.5 leading-snug">{item.title}</Text> : null}
        <Text className="text-xs leading-relaxed text-textSecondary">{item.content}</Text>
      </View>
    )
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
          <Text className="text-xs text-textSecondary font-medium">{rawNotesCount} ghi chú đã lưu</Text>
        </View>
        <TouchableOpacity
          onPress={handleOpenAddModal}
          className="w-10 h-10 rounded-full bg-primary items-center justify-center shadow-sm"
          activeOpacity={0.8}
        >
          <Plus size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center bg-surface border border-primary/15 rounded-2xl mx-4 mt-3.5 px-3.5 h-12 shadow-sm">
        <Search size={18} color={theme.colors.textSecondary} />
        <TextInput
          className="flex-1 text-sm text-textPrimary ml-2"
          placeholder="Tìm kiếm nội dung ghi chú..."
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

      <View className="mt-3 mb-2">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="px-4 gap-2"
        >
          {FILTER_TYPES.map((filter) => {
            const isSelected = selectedType === filter.key
            return (
              <TouchableOpacity
                key={filter.key}
                onPress={() => setSelectedType(filter.key)}
                className={`px-3.5 py-1.5 rounded-full border transition-all ${
                  isSelected
                    ? 'bg-primary border-primary shadow-sm'
                    : 'bg-surface border-primary/10'
                }`}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-xs ${
                    isSelected ? 'font-bold text-white' : 'font-semibold text-textSecondary'
                  }`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">Đang tải ghi chú...</Text>
        </View>
      ) : notes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-3">
            <BookOpen size={32} color={theme.colors.primary} />
          </View>
          <Text className="text-base font-bold text-textPrimary">Chưa có ghi chú nào</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-relaxed max-w-[280px]">
            {searchQuery
              ? 'Không tìm thấy ghi chú khớp với từ khóa tìm kiếm.'
              : 'Hãy nhấn nút "+" phía trên để ghi chép lại các kiến thức quan trọng!'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          renderItem={renderNoteCard}
          contentContainerClassName="p-4 gap-3 pb-16"
          onRefresh={refresh}
          refreshing={isLoading}
        />
      )}

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 bg-black/60 justify-end"
        >
          <View className="bg-surface rounded-t-3xl p-5 max-h-[85%] border-t border-primary/10 shadow-lg">
            <View className="flex-row justify-between items-center mb-4 pb-2 border-b border-primary/10">
              <Text className="text-base font-bold text-textPrimary">Thêm ghi chú mới</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)} className="p-1.5 rounded-full bg-surfaceSubtle">
                <X size={18} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView className="mb-3" showsVerticalScrollIndicator={false}>
              <Text className="text-xs font-bold text-textPrimary mb-1.5 mt-2">Tiêu đề ghi chú</Text>
              <TextInput
                className="bg-surfaceSubtle border border-primary/15 rounded-2xl px-3.5 h-11 text-sm text-textPrimary"
                placeholder="VD: Lưu ý thì hiện tại hoàn thành..."
                placeholderTextColor={theme.colors.textDisabled}
                value={formTitle}
                onChangeText={setFormTitle}
              />

              <Text className="text-xs font-bold text-textPrimary mb-1.5 mt-3">Phân loại</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-1">
                {(['VOCABULARY', 'GRAMMAR', 'IPA', 'PRACTICE_QUESTION', 'LISTENING_SEGMENT', 'SPEAKING_EXERCISE', 'WRITING_EXERCISE'] as NoteTargetType[]).map(
                  (t) => {
                    const isSelected = formType === t
                    return (
                      <TouchableOpacity
                        key={t}
                        onPress={() => setFormType(t)}
                        className={`px-3 py-1.5 rounded-2xl border mr-2 ${
                          isSelected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-primary/10'
                        }`}
                        activeOpacity={0.7}
                      >
                        <Text
                          className={`text-xs ${
                            isSelected ? 'font-bold text-white' : 'font-semibold text-textSecondary'
                          }`}
                        >
                          {NOTE_TARGET_LABELS[t]}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                )}
              </ScrollView>

              <Text className="text-xs font-bold text-textPrimary mb-1.5 mt-3">Nội dung chi tiết</Text>
              <TextInput
                className="bg-surfaceSubtle border border-primary/15 rounded-2xl px-3.5 py-2.5 h-[120px] text-sm text-textPrimary"
                placeholder="Nhập kiến thức cần ghi nhớ, giải thích từ vựng hoặc công thức..."
                placeholderTextColor={theme.colors.textDisabled}
                value={formContent}
                onChangeText={setFormContent}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />

              <TouchableOpacity
                onPress={() => setFormPinned(!formPinned)}
                className="flex-row items-center my-3.5"
                activeOpacity={0.7}
              >
                <View
                  className={`w-5 h-5 rounded-md border items-center justify-center mr-2.5 ${
                    formPinned ? 'bg-primary border-primary' : 'border-primary/20'
                  }`}
                >
                  {formPinned ? <Check size={13} color="#ffffff" /> : null}
                </View>
                <Text className="text-xs font-semibold text-textPrimary">Ghim ghi chú lên đầu trang</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSaveNote} className="bg-primary py-3.5 rounded-2xl items-center mt-2 mb-6 shadow-sm" activeOpacity={0.8}>
                <Text className="text-sm font-bold text-white">Lưu ghi chú</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  )
}
