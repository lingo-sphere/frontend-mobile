// Dịch vụ API xử lý dữ liệu và thao tác khóa học cho ứng dụng di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { Course, CourseEnrollment, PaginatedResult } from '@/types/api.types'
import { CourseSchema, PaginatedCoursesSchema } from '@/features/courses/schemas/course.schema'

export interface CourseQueryParams {
  category?: string
  level?: string
  search?: string
  limit?: number
  is_published?: boolean
}

export const courseService = {
  async getAllCourses(params?: CourseQueryParams): Promise<Course[]> {
    const res = await api.get<PaginatedResult<Course>>(
      API_CONFIG.ENDPOINTS.COURSES.LIST,
      {
        is_published: true,
        ...params,
      },
      PaginatedCoursesSchema,
    )
    return res.result
  },

  async getBestsellers(params?: { category?: string }): Promise<Course[]> {
    return api.get<Course[]>(API_CONFIG.ENDPOINTS.COURSES.BESTSELLERS, params)
  },

  async getCourseById(id: string): Promise<Course> {
    return api.get<Course>(API_CONFIG.ENDPOINTS.COURSES.BY_ID(id), undefined, CourseSchema)
  },

  async getMyEnrolledCourses(): Promise<CourseEnrollment[]> {
    return api.get<CourseEnrollment[]>(API_CONFIG.ENDPOINTS.COURSES.MY_ENROLLED)
  },

  async enrollCourse(courseId: string): Promise<{ success: boolean; message?: string }> {
    return api.post<{ success: boolean; message?: string }>(API_CONFIG.ENDPOINTS.COURSES.ENROLL(courseId))
  },
}
