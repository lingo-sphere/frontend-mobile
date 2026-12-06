// Tiện ích thuần tính giá hiệu lực và lọc khóa học đề xuất trong giỏ hàng đồng bộ với Web.
import type { Course } from '@/types/api.types'

export interface CartPricedItem {
  price?: number | null
  discount_price?: number | null
}

/** Giá hiệu lực của item trong giỏ: ưu tiên giá giảm nếu > 0 và < giá gốc; nếu giá gốc <= 0 thì fallback về discount_price như Web. */
export function getCartItemEffectivePrice(item: CartPricedItem): number {
  const rawPrice = Number(item.price || 0)
  const rawDiscount = Number(item.discount_price || 0)
  if (rawDiscount > 0 && rawDiscount < rawPrice) return rawDiscount
  return rawPrice > 0 ? rawPrice : Math.max(0, rawDiscount)
}

/** Lọc tối đa `limit` khóa học đề xuất chưa mua, chưa có trong giỏ và đã phát hành. */
export function filterRecommendedCourses(
  courses: Course[],
  currentCartCourseIds: string[],
  isEnrolled: (courseId: string) => boolean,
  limit = 3,
): Course[] {
  const inCart = new Set(currentCartCourseIds)
  return courses
    .filter((course) => {
      const id = course._id
      if (!id) return false
      if (inCart.has(id)) return false
      if (isEnrolled(id)) return false
      return course.is_published !== false
    })
    .slice(0, limit)
}
