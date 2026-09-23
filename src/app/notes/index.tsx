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
        className={`rounded-2xl p-3.5 border ${
          item.isPinned
            ? 'border-[#f59e0b] border-[1.5px] bg-[#fffdf5]'
            : 'bg-white border-[#e2e8f0]'
        }`}
      >
        <View className="flex-row justify-between items-center mb-2">
          <View className="bg-[#f0f9ff] px-2 py-0.5 rounded-md">
            <Text className="text-[11px] font-bold text-[#0284c7]">{NOTE_TARGET_LABELS[item.targetType]}</Text>
          </View>
          <View className="flex-row items-center gap-2.5">
            <Text className="text-[11px] text-[#94a3b8]">{formatDate(item.updatedAt)}</Text>
            <TouchableOpacity
              onPress={() => togglePin(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1"
            >
              <Pin
                size={16}
                color={item.isPinned ? theme.colors.warning : theme.colors.textMuted}
                fill={item.isPinned ? theme.colors.warning : 'transparent'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteConfirm(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1"
            >
              <Trash2 size={16} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        {item.title ? <Text className="text-[15px] font-bold text-[#0f172a] mb-1.5">{item.title}</Text> : null}
        <Text className="text-[13px] leading-[19px] text-[#475569]">{item.content}</Text>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-1.5 mr-2"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-bold text-[#0f172a]">Sổ tay ghi chú</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{rawNotesCount} ghi chú đã lưu</Text>
        </View>
        <TouchableOpacity
          onPress={handleOpenAddModal}
          className="w-9 h-9 rounded-full bg-[#0284c7] items-center justify-center"
        >
          <Plus size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center bg-white border border-[#e2e8f0] rounded-xl mx-4 mt-3 px-3 h-11">
        <Search size={18} color={theme.colors.textMuted} className="mr-2" />
        <TextInput
          className="flex-1 text-sm text-[#0f172a]"
          placeholder="Tìm kiếm nội dung ghi chú..."
          placeholderTextColor={theme.colors.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <X size={16} color={theme.colors.textMuted} />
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
                className={`px-3.5 py-1.5 rounded-full border ${
                  isSelected ? 'bg-[#0284c7] border-[#0284c7]' : 'bg-white border-[#e2e8f0]'
                }`}
              >
                <Text
                  className={`text-xs ${
                    isSelected ? 'font-bold text-white' : 'font-semibold text-[#475569]'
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
        </View>
      ) : notes.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <BookOpen size={48} color={theme.colors.textMuted} />
          <Text className="text-base font-bold text-[#0f172a] mt-4">Chưa có ghi chú nào</Text>
          <Text className="text-[13px] text-[#94a3b8] text-center mt-1.5 leading-[18px]">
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
          contentContainerClassName="p-4 gap-3"
          onRefresh={refresh}
          refreshing={isLoading}
        />
      )}

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 bg-black/50 justify-end"
        >
          <View className="bg-white rounded-t-3xl p-5 max-h-[85%]">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-[17px] font-bold text-[#0f172a]">Thêm ghi chú mới</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <X size={22} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView className="mb-3" showsVerticalScrollIndicator={false}>
              <Text className="text-[13px] font-semibold text-[#0f172a] mb-1.5 mt-2.5">Tiêu đề ghi chú</Text>
              <TextInput
                className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 h-11 text-sm text-[#0f172a]"
                placeholder="VD: Lưu ý thì hiện tại hoàn thành..."
                placeholderTextColor={theme.colors.textMuted}
                value={formTitle}
                onChangeText={setFormTitle}
              />

              <Text className="text-[13px] font-semibold text-[#0f172a] mb-1.5 mt-2.5">Phân loại</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row mb-1">
                {(['VOCABULARY', 'GRAMMAR', 'IPA', 'PRACTICE_QUESTION', 'LISTENING_SEGMENT', 'SPEAKING_EXERCISE', 'WRITING_EXERCISE'] as NoteTargetType[]).map(
                  (t) => {
                    const isSelected = formType === t
                    return (
                      <TouchableOpacity
                        key={t}
                        onPress={() => setFormType(t)}
                        className={`px-3 py-1.5 rounded-2xl border mr-2 ${
                          isSelected ? 'bg-[#0284c7] border-[#0284c7]' : 'bg-[#f8fafc] border-[#e2e8f0]'
                        }`}
                      >
                        <Text
                          className={`text-xs ${
                            isSelected ? 'font-bold text-white' : 'font-semibold text-[#475569]'
                          }`}
                        >
                          {NOTE_TARGET_LABELS[t]}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                )}
              </ScrollView>

              <Text className="text-[13px] font-semibold text-[#0f172a] mb-1.5 mt-2.5">Nội dung chi tiết</Text>
              <TextInput
                className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 py-2.5 h-[120px] text-sm text-[#0f172a]"
                placeholder="Nhập kiến thức cần ghi nhớ, giải thích từ vựng hoặc công thức..."
                placeholderTextColor={theme.colors.textMuted}
                value={formContent}
                onChangeText={setFormContent}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />

              <TouchableOpacity
                onPress={() => setFormPinned(!formPinned)}
                className="flex-row items-center my-3.5"
              >
                <View
                  className={`w-5 h-5 rounded border-[1.5px] mr-2.5 items-center justify-center ${
                    formPinned ? 'bg-[#0284c7] border-[#0284c7]' : 'border-[#e2e8f0]'
                  }`}
                >
                  {formPinned ? <Check size={14} color="#ffffff" /> : null}
                </View>
                <Text className="text-[13px] text-[#0f172a]">Ghim ghi chú lên đầu trang</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSaveNote} className="bg-[#0284c7] py-3 rounded-xl items-center mt-2.5 mb-5">
                <Text className="text-[15px] font-bold text-white">Lưu ghi chú</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  )
}
