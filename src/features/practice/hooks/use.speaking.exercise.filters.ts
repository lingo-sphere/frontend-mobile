// Quản lý tìm kiếm và lọc bài Speaking theo ngữ cảnh, chủ điểm ngữ pháp, dạng bài, CEFR và độ khó.
import { useMemo, useState } from 'react'
import type { LucideIcon } from 'lucide-react-native'
import type { BackendSpeakingExercise } from '@/features/practice/types/speaking'
import {
  getSpeakingAppearance,
  speakingTypes,
  type SpeakingCefrFilter,
  type SpeakingLevelFilter,
  type SpeakingTypeFilter,
} from '@/features/practice/lib/speaking.catalog'
import {
  matchesPracticeContext,
  usePracticeContextsQuery,
} from '@/features/practice/components/context.filter'
import { matchesPracticeGrammar } from '@/features/practice/components/grammar.filter'

export interface UseSpeakingExerciseFiltersOptions {
  initialContextId?: string
  initialGrammarId?: string
  initialTypeFilter?: string
  onContextChange?: (value: string) => void
  onGrammarChange?: (value: string) => void
}

export function useSpeakingExerciseFilters(
  exercises: BackendSpeakingExercise[],
  options?: UseSpeakingExerciseFiltersOptions,
) {
  const [searchQuery, setSearchQuery] = useState('')
  const [localContext, setLocalContext] = useState(options?.initialContextId || '')
  const [localGrammar, setLocalGrammar] = useState(options?.initialGrammarId || '')
  const [rawSelectedType, setSelectedType] = useState<SpeakingTypeFilter>(
    (options?.initialTypeFilter as SpeakingTypeFilter) || '',
  )
  const [selectedLevel, setSelectedLevel] = useState<SpeakingLevelFilter>('ALL')
  const [selectedCefr, setSelectedCefr] = useState<SpeakingCefrFilter>('ALL')
  const { data: allContexts = [] } = usePracticeContextsQuery('SPEAKING')

  const selectedContext = options?.onContextChange
    ? options.initialContextId || ''
    : localContext
  const selectedGrammar = options?.onGrammarChange
    ? options.initialGrammarId || ''
    : localGrammar

  const setSelectedContext = (value: string) => {
    setLocalContext(value)
    options?.onContextChange?.(value)
  }

  const setSelectedGrammar = (value: string) => {
    setLocalGrammar(value)
    options?.onGrammarChange?.(value)
  }

  const contextGrammarExercises = useMemo(() => {
    return exercises.filter((exercise) => {
      if (
        selectedContext &&
        (allContexts.length > 0 || selectedContext !== (options?.initialContextId || '')) &&
        !matchesPracticeContext(
          exercise as Parameters<typeof matchesPracticeContext>[0],
          selectedContext,
          allContexts,
        )
      ) {
        return false
      }
      if (
        selectedGrammar &&
        !matchesPracticeGrammar(
          exercise as Parameters<typeof matchesPracticeGrammar>[0],
          selectedGrammar,
        )
      ) {
        return false
      }
      return true
    })
  }, [exercises, selectedContext, options?.initialContextId, allContexts, selectedGrammar])

  const availableTypes = useMemo(() => {
    const counts = new Map<string, number>()
    for (const exercise of contextGrammarExercises) {
      if (!exercise.exercise_type) continue
      counts.set(
        exercise.exercise_type,
        (counts.get(exercise.exercise_type) || 0) + 1,
      )
    }
    const knownIds = new Set<string>(speakingTypes.map((item) => item.id))
    const items: Array<{ id: string; vi: string; en: string; icon: LucideIcon; count: number }> = speakingTypes
      .filter((item) => (counts.get(item.id) || 0) > 0)
      .map((item) => ({
        id: item.id,
        vi: item.vi,
        en: item.en,
        icon: item.icon,
        count: counts.get(item.id) || 0,
      }))
    for (const [id, count] of counts.entries()) {
      if (knownIds.has(id) || count <= 0) continue
      const appearance = getSpeakingAppearance(id)
      items.push({
        id,
        vi: appearance.vi,
        en: appearance.en,
        icon: appearance.icon,
        count,
      })
    }
    return items
  }, [contextGrammarExercises])

  const selectedType = useMemo(() => {
    if (
      rawSelectedType &&
      availableTypes.some((item) => item.id === rawSelectedType)
    ) {
      return rawSelectedType
    }
    return availableTypes[0]?.id ?? ''
  }, [rawSelectedType, availableTypes])

  const activeFilterCount =
    Number(Boolean(selectedContext)) +
    Number(Boolean(selectedGrammar)) +
    Number(selectedLevel !== 'ALL') +
    Number(selectedCefr !== 'ALL')
  const hasFilters = activeFilterCount > 0 || searchQuery.length > 0

  const filteredExercises = useMemo(() => {
    const query = searchQuery.toLowerCase().trim()
    return contextGrammarExercises.filter((exercise) => {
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
      if (selectedType && exercise.exercise_type !== selectedType) return false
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
    contextGrammarExercises,
    searchQuery,
    selectedType,
    selectedLevel,
    selectedCefr,
  ])

  function resetFilters() {
    setSearchQuery('')
    setSelectedContext('')
    setSelectedGrammar('')
    setSelectedLevel('ALL')
    setSelectedCefr('ALL')
  }

  return {
    searchQuery,
    setSearchQuery,
    selectedContext,
    setSelectedContext,
    selectedGrammar,
    setSelectedGrammar,
    availableTypes,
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
