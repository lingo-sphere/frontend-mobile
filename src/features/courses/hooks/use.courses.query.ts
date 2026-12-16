// Custom hook quản lý truy vấn khóa học bằng TanStack Query cho ứng dụng di động
import { useMemo, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient, queryOptions } from '@tanstack/react-query'
import { courseService, type CourseQueryParams } from '@/features/courses/services/course.service'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { hasCourseAccessPrivileges } from '@/features/auth/lib/premium.status'

export const courseQueries = {
  list: (params?: CourseQueryParams, enabled = true) =>
    queryOptions({
      queryKey: courseKeys.list(params),
      queryFn: () => courseService.getAllCourses(params),
      enabled,
      staleTime: 30 * 1000,
    }),
  detail: (courseId: string, enabled = true, refetchInterval: number | false = false) =>
    queryOptions({
      queryKey: courseKeys.detail(courseId),
      queryFn: () => courseService.getCourseById(courseId),
      enabled: Boolean(courseId) && enabled,
      staleTime: refetchInterval ? 5 * 1000 : 30 * 1000,
      refetchOnWindowFocus: true,
      refetchInterval,
      refetchIntervalInBackground: false,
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
  enrollmentStatus: (courseId: string, enabled = true) =>
    queryOptions({
      queryKey: courseKeys.enrollmentStatus(courseId),
      queryFn: () => courseService.getEnrollmentStatus(courseId),
      enabled: Boolean(courseId) && enabled,
      staleTime: 60 * 1000,
    }),
  myNotes: (enabled = true) =>
    queryOptions({
      queryKey: courseKeys.myNotes(),
      queryFn: () => courseService.getMyNotes(),
      enabled,
      staleTime: 30 * 1000,
    }),
}

export function useAllCoursesQuery(params?: CourseQueryParams, enabled = true) {
  return useQuery(courseQueries.list(params, enabled))
}

export function useCourseDetailQuery(
  courseId: string,
  enabled = true,
  refetchInterval: number | false = false,
) {
  return useQuery(courseQueries.detail(courseId, enabled, refetchInterval))
}

export function useEnrolledCoursesQuery(enabled = true) {
  return useQuery(courseQueries.enrollments(enabled))
}

export const useMyEnrollmentsQuery = useEnrolledCoursesQuery

export function useCourseEnrollmentStatusQuery(courseId: string, enabled = true) {
  return useQuery(courseQueries.enrollmentStatus(courseId, enabled))
}

export function useUserEnrollments(enabled = true) {
  const currentUser = useAuthStore((s) => s.user)
  const isQueryEnabled = Boolean(currentUser) && enabled
  const { data: enrollments, isLoading, refetch } = useEnrolledCoursesQuery(isQueryEnabled)

  const enrolledCourseIds = useMemo(() => {
    if (!Array.isArray(enrollments)) return []
    const ids: string[] = []
    enrollments.forEach((e) => {
      if (e.course_id) ids.push(String(e.course_id))
      const c = e.course as { _id?: string; id?: string; slug?: string } | undefined
      if (c?._id) ids.push(String(c._id))
      if (c?.id) ids.push(String(c.id))
      if (c?.slug) ids.push(String(c.slug))
    })
    return Array.from(new Set(ids))
  }, [enrollments])

  const isEnrolled = useCallback(
    (courseIdOrSlug: string) => {
      if (!courseIdOrSlug || !currentUser) return false
      if (hasCourseAccessPrivileges(currentUser)) {
        return true
      }
      return enrolledCourseIds.includes(String(courseIdOrSlug))
    },
    [enrolledCourseIds, currentUser],
  )

  return {
    enrollments,
    enrolledCourseIds,
    isEnrolled,
    isLoading,
    refetch,
  }
}

export function useMyNotesQuery(enabled = true) {
  return useQuery(courseQueries.myNotes(enabled))
}

export function useDeleteCourseNoteMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (noteId: string) => courseService.deleteCourseNote(noteId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: courseKeys.myNotes() })
      queryClient.invalidateQueries({ queryKey: courseKeys.all })
    },
  })
}
