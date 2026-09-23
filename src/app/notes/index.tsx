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
  StyleSheet,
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
  FileText,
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
      <View style={[styles.noteCard, item.isPinned && styles.noteCardPinned]}>
        <View style={styles.cardHeader}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{NOTE_TARGET_LABELS[item.targetType]}</Text>
          </View>
          <View style={styles.headerActions}>
            <Text style={styles.dateText}>{formatDate(item.updatedAt)}</Text>
            <TouchableOpacity
              onPress={() => togglePin(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.actionBtn}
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
              style={styles.actionBtn}
            >
              <Trash2 size={16} color={theme.colors.error} />
            </TouchableOpacity>
          </View>
        </View>

        {item.title ? <Text style={styles.noteTitle}>{item.title}</Text> : null}
        <Text style={styles.noteContent}>{item.content}</Text>
      </View>
    )
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Sổ tay ghi chú</Text>
          <Text style={styles.headerSubtitle}>{rawNotesCount} ghi chú đã lưu</Text>
        </View>
        <TouchableOpacity onPress={handleOpenAddModal} style={styles.addBtn}>
          <Plus size={20} color={theme.colors.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Search size={18} color={theme.colors.textMuted} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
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

      <View style={styles.filterWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScroll}
        >
          {FILTER_TYPES.map((filter) => {
            const isSelected = selectedType === filter.key
            return (
              <TouchableOpacity
                key={filter.key}
                onPress={() => setSelectedType(filter.key)}
                style={[styles.filterChip, isSelected && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, isSelected && styles.filterChipTextActive]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : notes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <BookOpen size={48} color={theme.colors.textMuted} />
          <Text style={styles.emptyTitle}>Chưa có ghi chú nào</Text>
          <Text style={styles.emptySubtitle}>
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
          contentContainerStyle={styles.listContent}
          onRefresh={refresh}
          refreshing={isLoading}
        />
      )}

      <Modal visible={isModalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Thêm ghi chú mới</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <X size={22} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Tiêu đề ghi chú</Text>
              <TextInput
                style={styles.input}
                placeholder="VD: Lưu ý thì hiện tại hoàn thành..."
                placeholderTextColor={theme.colors.textMuted}
                value={formTitle}
                onChangeText={setFormTitle}
              />

              <Text style={styles.label}>Phân loại</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modalChips}>
                {(['VOCABULARY', 'GRAMMAR', 'IPA', 'PRACTICE_QUESTION', 'LISTENING_SEGMENT', 'SPEAKING_EXERCISE', 'WRITING_EXERCISE'] as NoteTargetType[]).map(
                  (t) => {
                    const isSelected = formType === t
                    return (
                      <TouchableOpacity
                        key={t}
                        onPress={() => setFormType(t)}
                        style={[styles.modalChip, isSelected && styles.modalChipActive]}
                      >
                        <Text style={[styles.modalChipText, isSelected && styles.modalChipTextActive]}>
                          {NOTE_TARGET_LABELS[t]}
                        </Text>
                      </TouchableOpacity>
                    )
                  }
                )}
              </ScrollView>

              <Text style={styles.label}>Nội dung chi tiết</Text>
              <TextInput
                style={styles.textArea}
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
                style={styles.pinRow}
              >
                <View style={[styles.checkbox, formPinned && styles.checkboxActive]}>
                  {formPinned ? <Check size={14} color={theme.colors.white} /> : null}
                </View>
                <Text style={styles.pinLabel}>Ghim ghi chú lên đầu trang</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSaveNote} style={styles.saveBtn}>
                <Text style={styles.saveBtnText}>Lưu ghi chú</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  filterWrapper: {
    marginTop: 12,
    marginBottom: 8,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  filterChipTextActive: {
    color: theme.colors.white,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  noteCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  noteCardPinned: {
    borderColor: theme.colors.warning,
    borderWidth: 1.5,
    backgroundColor: '#fffdf5',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  actionBtn: {
    padding: 4,
  },
  noteTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  noteContent: {
    fontSize: 13,
    lineHeight: 19,
    color: theme.colors.textSecondary,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 13,
    color: theme.colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  modalForm: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  modalChips: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  modalChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginRight: 8,
  },
  modalChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  modalChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  modalChipTextActive: {
    color: theme.colors.white,
  },
  textArea: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    height: 120,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  pinLabel: {
    fontSize: 13,
    color: theme.colors.textPrimary,
  },
  saveBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.white,
  },
})
