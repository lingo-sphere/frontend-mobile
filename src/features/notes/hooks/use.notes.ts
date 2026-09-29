// Custom hook quản lý trạng thái tải và thao tác ghi chú của học viên.
import { useState, useEffect, useMemo, useCallback } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { notesService } from '@/features/notes/services/notes.service'
import type { UserNote, NoteTargetType, CreateNoteForm } from '@/features/notes/types/notes'

export function useNotes() {
  const user = useAuthStore((state) => state.user)
  const [notes, setNotes] = useState<UserNote[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [selectedType, setSelectedType] = useState<NoteTargetType | 'ALL'>('ALL')
  const [searchQuery, setSearchQuery] = useState<string>('')

  const loadNotes = useCallback(async () => {
    if (!user?.user_id) {
      setNotes([])
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    try {
      const data = await notesService.getNotes(user.user_id)
      setNotes(data)
    } finally {
      setIsLoading(false)
    }
  }, [user?.user_id])

  useEffect(() => {
    loadNotes()
  }, [loadNotes])

  const filteredNotes = useMemo(() => {
    return notes
      .filter((note) => {
        const matchesType = selectedType === 'ALL' || note.targetType === selectedType
        const matchesSearch =
          searchQuery === '' ||
          (note.title && note.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
          note.content.toLowerCase().includes(searchQuery.toLowerCase())
        return matchesType && matchesSearch
      })
      .sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1
        if (!a.isPinned && b.isPinned) return 1
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      })
  }, [notes, selectedType, searchQuery])

  const addNote = async (form: CreateNoteForm) => {
    if (!user?.user_id) return
    const created = await notesService.createNote(user.user_id, form)
    setNotes((prev) => [created, ...prev])
  }

  const togglePin = async (note: UserNote) => {
    const newPinned = !note.isPinned
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, isPinned: newPinned } : n))
    )
    await notesService.updateNote(note.id, { isPinned: newPinned })
  }

  const removeNote = async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id))
    await notesService.deleteNote(id)
  }

  return {
    notes: filteredNotes,
    rawNotesCount: notes.length,
    isLoading,
    selectedType,
    setSelectedType,
    searchQuery,
    setSearchQuery,
    refresh: loadNotes,
    addNote,
    togglePin,
    removeNote,
  }
}
