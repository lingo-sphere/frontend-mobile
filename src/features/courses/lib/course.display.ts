// Hiển thị giá và điểm đánh giá khóa học theo cùng quy tắc với Web.
export interface RatedCourse {
  rating?: number | null
  rating_avg?: number | null
  rating_count?: number | null
}

/** Backend gửi `rating` + `rating_count` (không có `rating_avg`); chưa có lượt đánh giá thì là 0, không phải 5 sao. */
export function courseRatingValue(course: RatedCourse): number {
  const count = Number(course.rating_count ?? 0)
  if (!count) return 0
  const value = Number(course.rating ?? course.rating_avg ?? 0)
  return Number.isFinite(value) ? Math.max(0, Math.min(5, Math.round(value * 10) / 10)) : 0
}

export interface PricedCourse {
  price?: number | null
  discount_price?: number | null
}

/** `discount_price` chỉ có hiệu lực khi lớn hơn 0 và thấp hơn giá gốc. */
export function courseEffectivePrice(course: PricedCourse) {
  const original = Number(course.price ?? 0)
  const discount = Number(course.discount_price ?? 0)
  const discounted = discount > 0 && discount < original
  const price = discounted ? discount : original
  return { price, original, discounted, saving: discounted ? original - discount : 0, isFree: price <= 0 }
}
