// Quản lý Query Key tập trung cho phân hệ khóa học trên ứng dụng di động
import type { CourseQueryParams } from '@/features/courses/services/course.service'

export const courseKeys = {
  all: ['courses'] as const,
  lists: () => [...courseKeys.all, 'list'] as const,
  list: (params?: CourseQueryParams | Record<string, unknown>) => [...courseKeys.lists(), params ?? {}] as const,
  details: () => [...courseKeys.all, 'detail'] as const,
  detail: (id: string) => [...courseKeys.details(), id] as const,
  bestsellers: (category?: string) => [...courseKeys.all, 'bestsellers', category ?? 'all'] as const,
  enrollments: () => [...courseKeys.all, 'enrollments'] as const,
  enrollmentStatus: (id: string) => [...courseKeys.detail(id), 'enrollment-status'] as const,
  myNotes: () => [...courseKeys.all, 'my-notes'] as const,
  notes: (id: string) => [...courseKeys.detail(id), 'notes'] as const,
}
