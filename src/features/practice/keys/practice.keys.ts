// Quản lý Query Keys tập trung cho module kỹ năng luyện tập Practice
export const practiceKeys = {
  all: ['practice'] as const,
  listening: (params?: { part?: number; level?: string } | Record<string, unknown>) =>
    [...practiceKeys.all, 'listening', params ?? {}] as const,
  listeningDetail: (id: string) => [...practiceKeys.all, 'listening', id] as const,
  listeningPart1: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'listening', 'part1', params ?? {}] as const,
  listeningPart2: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'listening', 'part2', params ?? {}] as const,
  listeningPart3: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'listening', 'part3', params ?? {}] as const,
  listeningPart4: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'listening', 'part4', params ?? {}] as const,
  dictationExercises: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'dictation', 'exercises', params ?? {}] as const,
  speaking: (params?: { part?: number; type?: string; level?: string } | Record<string, unknown>) =>
    [...practiceKeys.all, 'speaking', params ?? {}] as const,
  speakingDetail: (id: string) => [...practiceKeys.all, 'speaking', id] as const,
  speakingAttempts: (limit?: number) => [...practiceKeys.all, 'speaking', 'attempts', limit ?? 20] as const,
  speakingProfile: () => [...practiceKeys.all, 'speaking', 'profile'] as const,
  writing: () => [...practiceKeys.all, 'writing'] as const,
  writingExercises: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'writing', 'exercises', params ?? {}] as const,
  writingDetail: (id: string) => [...practiceKeys.all, 'writing', 'detail', id] as const,
  writingSubmissions: (exerciseId?: string) =>
    [...practiceKeys.all, 'writing', 'submissions', exerciseId ?? 'all'] as const,
  writingSubmissionDetail: (id: string) =>
    [...practiceKeys.all, 'writing', 'submission', id] as const,
  writingComparison: (id: string) =>
    [...practiceKeys.all, 'writing', 'comparison', id] as const,
  writingRecommendations: (userId: string, limit?: number) =>
    [...practiceKeys.all, 'writing', 'recommendations', userId, limit ?? 4] as const,
  mistakes: (params?: unknown) => [...practiceKeys.all, 'mistakes', params ?? {}] as const,
  mistakesDue: () => [...practiceKeys.all, 'mistakes', 'due'] as const,
  topicDrill: (tag: string, limit?: number) => [...practiceKeys.all, 'topic-drill', tag, limit ?? 10] as const,
  phonemeMastery: (userId: string) => [...practiceKeys.all, 'phoneme-mastery', userId] as const,
  pronunciationRecommendations: (userId: string) => [...practiceKeys.all, 'pronunciation-recommendations', userId] as const,
  pronunciationAnalytics: (userId: string) => [...practiceKeys.all, 'pronunciation-analytics', userId] as const,
  grammarLevels: (userId?: string) => [...practiceKeys.all, 'grammar', 'levels', userId ?? ''] as const,
  grammarTopics: (level?: string, userId?: string) =>
    [...practiceKeys.all, 'grammar', 'topics', level ?? 'all', userId ?? ''] as const,
  grammarSession: (sessionId: string) => [...practiceKeys.all, 'grammar', 'session', sessionId] as const,
  readingPassages: (params?: Record<string, unknown>) =>
    [...practiceKeys.all, 'reading', 'passages', params ?? {}] as const,
  readingPassageDetail: (id: string) => [...practiceKeys.all, 'reading', 'passage', id] as const,
  readingQuestions: (passageId: string) => [...practiceKeys.all, 'reading', 'questions', passageId] as const,
  readingAttempts: (userId: string) => [...practiceKeys.all, 'reading', 'attempts', userId] as const,
  readingAIExplanation: (attemptId: string) => [...practiceKeys.all, 'reading', 'ai-explanation', attemptId] as const,
}
