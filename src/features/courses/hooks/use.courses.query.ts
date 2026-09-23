// Custom hook quản lý truy vấn khóa học bằng TanStack Query cho ứng dụng di động
import { useQuery, queryOptions } from '@tanstack/react-query'
import { courseService, type CourseQueryParams } from '@/features/courses/services/course.service'
import { courseKeys } from '@/features/courses/keys/course.keys'

export const courseQueries = {
  list: (params?: CourseQueryParams, enabled = true) =>
    queryOptions({
      queryKey: courseKeys.list(params),
      queryFn: () => courseService.getAllCourses(params),
      enabled,
      staleTime: 30 * 1000,
    }),
  detail: (courseId: string, enabled = true) =>
    queryOptions({
      queryKey: courseKeys.detail(courseId),
      queryFn: () => courseService.getCourseById(courseId),
      enabled: Boolean(courseId) && enabled,
      staleTime: 30 * 1000,
    }),
  bestsellers: (category?: string, enabled = true) =>
    queryOptions({
      queryKey: courseKeys.bestsellers(category),
      queryFn: () => courseService.getBestsellers(category ? { category } : undefined),
      enabled,
      staleTime: 60 * 1000,
    }),
  enrollments: (enabled = true) =>
    queryOptions({
      queryKey: courseKeys.enrollments(),
      queryFn: () => courseService.getMyEnrolledCourses(),
      enabled,
      staleTime: 2 * 60 * 1000,
    }),
}

export function useAllCoursesQuery(params?: CourseQueryParams, enabled = true) {
  return useQuery(courseQueries.list(params, enabled))
}

export function useCourseDetailQuery(courseId: string, enabled = true) {
  return useQuery(courseQueries.detail(courseId, enabled))
}

export function useEnrolledCoursesQuery(enabled = true) {
  return useQuery(courseQueries.enrollments(enabled))
}

export const useMyEnrollmentsQuery = useEnrolledCoursesQuery
