// Định nghĩa kiểu dữ liệu TypeScript cho ghi chú học viên trên mobile.
export type NoteTargetType =
  | 'VOCABULARY'
  | 'GRAMMAR'
  | 'IPA'
  | 'PRACTICE_QUESTION'
  | 'LISTENING_SEGMENT'
  | 'SPEAKING_EXERCISE'
  | 'WRITING_EXERCISE'

export type NoteStatus = 'ACTIVE' | 'ARCHIVED' | 'DELETED'

export interface UserNote {
  id: string
  userId: string
  title?: string
  content: string
  targetType: NoteTargetType
  targetId: string
  isPinned: boolean
  status: NoteStatus
  createdAt: string
  updatedAt: string
}

export interface CreateNoteForm {
  title: string
  content: string
  targetType: NoteTargetType
  targetId?: string
  isPinned?: boolean
}

export interface UpdateNoteForm {
  title?: string
  content?: string
  isPinned?: boolean
  status?: NoteStatus
}

export const NOTE_TARGET_LABELS: Record<NoteTargetType, string> = {
  VOCABULARY: 'Từ vựng',
  GRAMMAR: 'Ngữ pháp',
  IPA: 'IPA',
  PRACTICE_QUESTION: 'Câu hỏi luyện tập',
  LISTENING_SEGMENT: 'Đoạn nghe',
  SPEAKING_EXERCISE: 'Bài luyện nói',
  WRITING_EXERCISE: 'Bài luyện viết',
}

export function getNoteTargetLabel(type: NoteTargetType): string {
  return NOTE_TARGET_LABELS[type]
}
