// Quản lý danh sách khóa truy vấn TanStack Query cho tiến độ học tập.
export const progressKeys = {
  all: ['progress'] as const,
  courses: () => [...progressKeys.all, 'courses'] as const,
  courseDetail: (courseId: string) => [...progressKeys.all, 'courses', courseId, 'detail'] as const,
  growthChart: (courseId: string) => [...progressKeys.all, 'growth-chart', courseId] as const,
  testAttempts: () => [...progressKeys.all, 'test-attempts'] as const,
  examProfile: () => [...progressKeys.all, 'exam-profile'] as const,
  examHistory: () => [...progressKeys.all, 'exam-history'] as const,
  gamification: () => [...progressKeys.all, 'gamification'] as const,
  vocabProgress: () => [...progressKeys.all, 'vocab-progress'] as const,

  // Skills Analytics Keys
  skillsSummary: (period: string) => [...progressKeys.all, 'skills-summary', period] as const,
  practiceDashboard: (period: string) => [...progressKeys.all, 'practice-dashboard', period] as const,
  skillsWeaknesses: (limit: number) => [...progressKeys.all, 'skills-weaknesses', limit] as const,
  vocabDashboard: () => [...progressKeys.all, 'vocab-dashboard'] as const,
}
