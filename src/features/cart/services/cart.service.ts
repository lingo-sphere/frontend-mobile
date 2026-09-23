// Dịch vụ API xử lý thêm bớt và quản lý giỏ hàng khóa học trên di động
import { api } from '@/services/api.client'
import { API_CONFIG } from '@/config/api.config'
import type { Cart } from '@/features/cart/types/cart.types'

export const cartService = {
  async getCart(): Promise<Cart> {
    return api.get<Cart>(API_CONFIG.ENDPOINTS.CART.GET)
  },

  async addToCart(courseId: string): Promise<Cart> {
    return api.post<Cart>(API_CONFIG.ENDPOINTS.CART.ADD, { course_id: courseId })
  },

  async removeFromCart(courseId: string): Promise<Cart> {
    return api.delete<Cart>(API_CONFIG.ENDPOINTS.CART.REMOVE(courseId))
  },

  async clearCart(): Promise<Cart> {
    return api.delete<Cart>(API_CONFIG.ENDPOINTS.CART.CLEAR)
  },
}
