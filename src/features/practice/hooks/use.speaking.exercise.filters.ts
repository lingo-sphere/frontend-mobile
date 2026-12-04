// Quản lý tìm kiếm và lọc bài Speaking theo Part, dạng bài và độ khó.
import { useMemo, useState } from 'react'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'
import type {
  SpeakingLevelFilter,
  SpeakingPartFilter,
  SpeakingTypeFilter,
} from '@/features/practice/lib/speaking.catalog'

export function useSpeakingExerciseFilters(
  exercises: BackendSpeakingExercise[],
) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPart, setSelectedPart] = useState<SpeakingPartFilter>('ALL')
  const [selectedType, setSelectedType] = useState<SpeakingTypeFilter>('ALL')
  const [selectedLevel, setSelectedLevel] = useState<SpeakingLevelFilter>('ALL')
  const activeFilterCount =
    Number(selectedPart !== 'ALL') +
    Number(selectedType !== 'ALL') +
    Number(selectedLevel !== 'ALL')
  const hasFilters = activeFilterCount > 0 || searchQuery.length > 0

  const filteredExercises = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return exercises.filter((exercise) => {
      if (
        query &&
        ![
          exercise.title,
          exercise.title_vi,
          exercise.prompt_text_en,
          exercise.description_vi || exercise.description,
        ].some((value) => value?.toLowerCase().includes(query))
      )
        return false
      if (selectedPart !== 'ALL' && (exercise.toeic_part ?? 1) !== selectedPart)
        return false
      if (selectedType !== 'ALL' && exercise.exercise_type !== selectedType)
        return false
      if (
        selectedLevel !== 'ALL' &&
        (exercise.difficulty_level || 'MEDIUM').toUpperCase() !== selectedLevel
      )
        return false
      return true
    })
  }, [exercises, searchQuery, selectedPart, selectedType, selectedLevel])

  function resetFilters() {
    setSearchQuery('')
    setSelectedPart('ALL')
    setSelectedType('ALL')
    setSelectedLevel('ALL')
  }

  return {
    searchQuery,
    setSearchQuery,
    selectedPart,
    setSelectedPart,
    selectedType,
    setSelectedType,
    selectedLevel,
    setSelectedLevel,
    activeFilterCount,
    hasFilters,
    filteredExercises,
    resetFilters,
  }
}
