// Quản lý tìm kiếm và lọc bài Speaking theo ngữ cảnh, Part, dạng bài và độ khó.
import { useMemo, useState } from 'react'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'
import type {
  SpeakingCefrFilter,
  SpeakingLevelFilter,
  SpeakingPartFilter,
  SpeakingTypeFilter,
} from '@/features/practice/lib/speaking.catalog'
import {
  matchesPracticeContext,
  usePracticeContextsQuery,
} from '@/features/practice/components/context.filter'

export function useSpeakingExerciseFilters(
  exercises: BackendSpeakingExercise[],
) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedContext, setSelectedContext] = useState('')
  const [selectedPart, setSelectedPart] = useState<SpeakingPartFilter>('ALL')
  const [selectedType, setSelectedType] = useState<SpeakingTypeFilter>('ALL')
  const [selectedLevel, setSelectedLevel] = useState<SpeakingLevelFilter>('ALL')
  const [selectedCefr, setSelectedCefr] = useState<SpeakingCefrFilter>('ALL')
  const { data: allContexts = [] } = usePracticeContextsQuery('SPEAKING')
  const activeFilterCount =
    Number(Boolean(selectedContext)) +
    Number(selectedPart !== 'ALL') +
    Number(selectedType !== 'ALL') +
    Number(selectedLevel !== 'ALL') +
    Number(selectedCefr !== 'ALL')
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
      if (
        selectedContext &&
        !matchesPracticeContext(exercise as any, selectedContext, allContexts)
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
      if (
        selectedCefr !== 'ALL' &&
        (exercise.cefr_level || '').toUpperCase() !== selectedCefr
      )
        return false
      return true
    })
  }, [
    exercises,
    searchQuery,
    selectedContext,
    allContexts,
    selectedPart,
    selectedType,
    selectedLevel,
    selectedCefr,
  ])

  function resetFilters() {
    setSearchQuery('')
    setSelectedContext('')
    setSelectedPart('ALL')
    setSelectedType('ALL')
    setSelectedLevel('ALL')
    setSelectedCefr('ALL')
  }

  return {
    searchQuery,
    setSearchQuery,
    selectedContext,
    setSelectedContext,
    selectedPart,
    setSelectedPart,
    selectedType,
    setSelectedType,
    selectedLevel,
    setSelectedLevel,
    selectedCefr,
    setSelectedCefr,
    activeFilterCount,
    hasFilters,
    filteredExercises,
    resetFilters,
  }
}
