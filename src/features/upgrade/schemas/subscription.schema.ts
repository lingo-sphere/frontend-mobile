// Lược đồ xác thực dữ liệu các gói VIP và thanh toán VietQR cho ứng dụng di động
import { z } from 'zod'

export interface SubscriptionPlanDto {
  _id?: string
  id?: string
  name?: string
  name_vi?: string | null
  name_en?: string | null
  slug: string
  description?: string
  tier: number
  plan_type?: string
  price: number
  original_price?: number | null
  discount?: string | null
  currency?: string
  duration_days?: number
  discount_price?: number
  billing_cycle?: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'LIFETIME' | string | null
  features?: string[]
  is_active?: boolean
  is_popular?: boolean
  badge?: string | null
}

export const BankInfoSchema = z.object({
  bank_name: z.string(),
  bank_code: z.string(),
  account_number: z.string(),
  account_name: z.string(),
}).passthrough()

export const PaymentOrderResponseSchema = z.object({
  order_code: z.string(),
  amount: z.number(),
  billing_cycle: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY', 'LIFETIME', 'ONCE']).or(z.string()),
  qr_url: z.string(),
  bank_info: BankInfoSchema,
  expires_at: z.string(),
  status: z.enum(['PENDING', 'PAID', 'UNDERPAID', 'EXPIRED', 'CANCELLED']).optional(),
  received_amount: z.number().optional(),
  remaining_amount: z.number().optional(),
}).passthrough()

export const PaymentOrderStatusResponseSchema = z.object({
  order_code: z.string(),
  status: z.enum(['PENDING', 'PAID', 'UNDERPAID', 'EXPIRED', 'CANCELLED']),
  amount: z.number(),
  billing_cycle: z.string(),
  received_amount: z.number().optional(),
  remaining_amount: z.number().optional(),
  qr_url: z.string().optional(),
  paid_at: z.string().optional(),
  expires_at: z.string().optional(),
}).passthrough()

export type BankInfo = z.infer<typeof BankInfoSchema>
export type PaymentOrderResponse = z.infer<typeof PaymentOrderResponseSchema>
export type PaymentOrderStatusResponse = z.infer<typeof PaymentOrderStatusResponseSchema>
