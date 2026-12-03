import { type ZodType } from 'zod'
import i18n from '@/i18n/i18n.config'
import { api } from '@/services/api.client'
import {
  writingSrsListSchema,
  writingSrsDetailSchema,
  writingSrsStartSchema,
  writingSrsSyncSchema,
  writingReviewSessionSchema,
  type WritingSrsFilter,
} from '@/features/practice/types/writing.srs'
const parse = <T>(schema: ZodType<T>, value: unknown): T => {
  const parsed = schema.safeParse(value)
  if (!parsed.success)
    throw new Error(
      i18n.language.startsWith('vi')
        ? 'Dữ liệu sổ tay chưa hợp lệ. Hãy thử lại.'
        : 'The notebook response is invalid. Please retry.',
    )
  return parsed.data
}
const base = '/practice/writing/srs'
const pathId = (id: string) => encodeURIComponent(id)
export const writingSrsService = {
  async list(filters: WritingSrsFilter) {
    return parse(writingSrsListSchema, await api.get<unknown>(base, filters))
  },
  async detail(id: string) {
    return parse(
      writingSrsDetailSchema,
      await api.get<unknown>(`${base}/targets/${pathId(id)}`),
    )
  },
  async sync() {
    return parse(
      writingSrsSyncSchema,
      await api.post<unknown>(`${base}/sync`, {}),
    )
  },
  async start(id: string, mode: 'REWRITE' | 'TRANSFER', exercise_id?: string) {
    return parse(
      writingSrsStartSchema,
      await api.post<unknown>(`${base}/targets/${pathId(id)}/start`, {
        mode,
        exercise_id,
      }),
    )
  },
  async pause(id: string, paused: boolean) {
    return api.patch(`${base}/targets/${pathId(id)}/pause`, { paused })
  },
  async session(id: string) {
    return parse(
      writingReviewSessionSchema,
      await api.get<unknown>(`${base}/sessions/${pathId(id)}`),
    )
  },
  async hint(id: string) {
    return parse(
      writingReviewSessionSchema,
      await api.post<unknown>(`${base}/sessions/${pathId(id)}/hint`, {}),
    )
  },
}
