// Xử lý các thao tác truy xuất và lưu trữ ghi chú học viên.
import { api } from '@/services/api.client'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import type { UserNote, CreateNoteForm, UpdateNoteForm } from '@/features/notes/types/notes'

export const notesService = {
  async getNotes(userId: string): Promise<UserNote[]> {
    try {
      const res = await api.get<UserNote[]>('/users/notes')
      if (Array.isArray(res)) {
        await storage.set(STORAGE_KEYS.USER_NOTES, res)
        return res
      }
    } catch {}

    const cached = await storage.get<UserNote[]>(STORAGE_KEYS.USER_NOTES)
    if (Array.isArray(cached)) {
      return cached.filter((n) => !userId || n.userId === userId)
    }
    return []
  },

  async createNote(userId: string, data: CreateNoteForm): Promise<UserNote> {
    const localId = `note-${Date.now()}`
    const newNote: UserNote = {
      id: localId,
      userId,
      title: data.title,
      content: data.content,
      targetType: data.targetType,
      targetId: data.targetId || 'general',
      isPinned: Boolean(data.isPinned),
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    try {
      const serverNote = await api.post<UserNote>('/users/notes', data)
      if (serverNote && serverNote.id) {
        newNote.id = serverNote.id
      }
    } catch {}

    const existing = (await storage.get<UserNote[]>(STORAGE_KEYS.USER_NOTES)) || []
    const updated = [newNote, ...existing]
    await storage.set(STORAGE_KEYS.USER_NOTES, updated)
    return newNote
  },

  async updateNote(id: string, data: UpdateNoteForm): Promise<void> {
    try {
      await api.put(`/users/notes/${id}`, data)
    } catch {}

    const existing = (await storage.get<UserNote[]>(STORAGE_KEYS.USER_NOTES)) || []
    const updated = existing.map((n) => {
      if (n.id === id) {
        return {
          ...n,
          title: data.title !== undefined ? data.title : n.title,
          content: data.content !== undefined ? data.content : n.content,
          isPinned: data.isPinned !== undefined ? data.isPinned : n.isPinned,
          status: data.status !== undefined ? data.status : n.status,
          updatedAt: new Date().toISOString(),
        }
      }
      return n
    })
    await storage.set(STORAGE_KEYS.USER_NOTES, updated)
  },

  async deleteNote(id: string): Promise<void> {
    try {
      await api.delete(`/users/notes/${id}`)
    } catch {}

    const existing = (await storage.get<UserNote[]>(STORAGE_KEYS.USER_NOTES)) || []
    const updated = existing.filter((n) => n.id !== id)
    await storage.set(STORAGE_KEYS.USER_NOTES, updated)
  },
}
