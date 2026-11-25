// Dịch vụ API xử lý gói nâng cấp VIP Premium và tạo đơn thanh toán VietQR trên di động
import { api } from '@/services/api.client'
import {
  PaymentOrderResponseSchema,
  PaymentOrderStatusResponseSchema,
  type BankInfo,
  type PaymentOrderResponse,
  type PaymentOrderStatusResponse,
  type SubscriptionPlanDto,
} from '@/features/upgrade/schemas/subscription.schema'

export type { BankInfo, PaymentOrderResponse, PaymentOrderStatusResponse, SubscriptionPlanDto }

export interface CreateOrderPayload {
  plan_slug?: string
  billing_cycle?: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'LIFETIME' | 'ONCE' | string
  amount?: number
  order_type?: 'SUBSCRIPTION' | 'COURSE'
  course_ids?: string[]
  voucher_code?: string
}

export const subscriptionService = {
  async getPlans(): Promise<SubscriptionPlanDto[]> {
    return api.get<SubscriptionPlanDto[]>('/users/subscriptions/plans')
  },

  async createPaymentOrder(payload: CreateOrderPayload): Promise<PaymentOrderResponse> {
    return api.post<PaymentOrderResponse>(
      '/users/subscriptions/orders',
      payload,
      PaymentOrderResponseSchema,
    )
  },

  async getPaymentOrderStatus(orderCode: string): Promise<PaymentOrderStatusResponse> {
    return api.get<PaymentOrderStatusResponse>(
      `/users/subscriptions/orders/${orderCode}/status`,
      undefined,
      PaymentOrderStatusResponseSchema,
    )
  },

  async simulatePayment(orderCode: string): Promise<{ success: boolean; message: string; order_code: string }> {
    return api.post<{ success: boolean; message: string; order_code: string }>(
      `/users/subscriptions/orders/${orderCode}/simulate`,
    )
  },

  async getMySubscription(): Promise<Record<string, unknown>> {
    return api.get<Record<string, unknown>>('/users/subscriptions/my')
  },

  async cancelSubscription(reason?: string): Promise<Record<string, unknown>> {
    return api.post<Record<string, unknown>>('/users/subscriptions/cancel', { reason })
  },
}
