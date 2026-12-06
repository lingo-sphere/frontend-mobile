// Tiện ích thuần xử lý trạng thái đơn hàng thanh toán VietQR (thanh toán đủ, thiếu tiền UNDERPAID, hết hạn).
import type {
  PaymentOrderResponse,
  PaymentOrderStatusResponse,
} from '@/features/upgrade/schemas/subscription.schema'

/** Cập nhật thông tin đơn hàng khi backend trả về UNDERPAID để hiện số tiền đã nhận, còn thiếu và QR mới. */
export function mergePaymentOrderStatus(
  prev: PaymentOrderResponse | null,
  statusRes: PaymentOrderStatusResponse,
): PaymentOrderResponse | null {
  if (!prev) return prev
  const received = statusRes.received_amount ?? prev.received_amount ?? 0
  const remaining =
    statusRes.remaining_amount ??
    (statusRes.status === 'UNDERPAID'
      ? Math.max(0, prev.amount - received)
      : prev.remaining_amount)

  return {
    ...prev,
    status: statusRes.status,
    received_amount: received,
    remaining_amount: remaining,
    qr_url: statusRes.qr_url || prev.qr_url,
    expires_at: statusRes.expires_at || prev.expires_at,
  }
}

/** Số tiền cần chuyển thực tế (nếu UNDERPAID thì chỉ cần chuyển nốt phần remaining_amount). */
export function getPayableAmount(
  order: Pick<PaymentOrderResponse, 'amount' | 'status' | 'received_amount' | 'remaining_amount'>,
): number {
  if (order.status === 'UNDERPAID') {
    if (typeof order.remaining_amount === 'number' && order.remaining_amount >= 0) {
      return order.remaining_amount
    }
    return Math.max(0, order.amount - (order.received_amount ?? 0))
  }
  return order.amount
}

/** Xác định thanh toán giỏ hàng miễn phí (tổng <= 0đ) để ghi danh trực tiếp thay vì tạo đơn VietQR. */
export function isFreeCourseCheckout(amount: number): boolean {
  return !Number.isFinite(amount) || amount <= 0
}

/** Kiểm tra trạng thái đơn VietQR theo yêu cầu thủ công và điều phối UI/toast thống nhất giữa Cart, Upgrade và Course Detail. */
export async function checkPaymentOrderOnce(params: {
  order: PaymentOrderResponse
  locale: string
  currencyLabel: string
  translate: (key: string, options?: Record<string, unknown>) => string
  fetchStatus: (orderCode: string) => Promise<PaymentOrderStatusResponse>
  onPaid: () => Promise<void> | void
  onUpdateOrder: (
    updater: (prev: PaymentOrderResponse | null) => PaymentOrderResponse | null,
  ) => void
  onExpired: () => void
  onNotify: (toast: { type: 'warning' | 'info' | 'error'; title?: string; message: string }) => void
}): Promise<void> {
  const { order, locale, currencyLabel, translate, fetchStatus, onPaid, onUpdateOrder, onExpired, onNotify } = params
  try {
    const statusRes = await fetchStatus(order.order_code)
    if (statusRes.status === 'PAID') {
      await onPaid()
    } else if (statusRes.status === 'UNDERPAID') {
      onUpdateOrder((prev) => mergePaymentOrderStatus(prev, statusRes))
      const received = statusRes.received_amount ?? 0
      const remaining = statusRes.remaining_amount ?? Math.max(0, order.amount - received)
      onNotify({
        type: 'warning',
        title: translate('paymentQr.underpaidTitle', { defaultValue: 'Đơn hàng thanh toán chưa đủ tiền' }),
        message: translate('paymentQr.underpaidDesc', {
          received: `${received.toLocaleString(locale)} ${currencyLabel}`,
          remaining: `${remaining.toLocaleString(locale)} ${currencyLabel}`,
          defaultValue: `Đã nhận ${received.toLocaleString(locale)} ${currencyLabel}, còn thiếu ${remaining.toLocaleString(locale)} ${currencyLabel}. Vui lòng quét mã QR mới bên dưới để chuyển nốt số tiền còn thiếu.`,
        }),
      })
    } else if (statusRes.status === 'EXPIRED' || statusRes.status === 'CANCELLED') {
      onExpired()
    } else {
      onNotify({
        type: 'info',
        message: translate('paymentQr.pendingToast', {
          defaultValue: 'Chưa nhận được giao dịch. Nếu vừa chuyển khoản, vui lòng đợi 15–30 giây rồi thử lại.',
        }),
      })
    }
  } catch {
    onNotify({
      type: 'error',
      message: translate('paymentQr.checkStatusError', {
        defaultValue: 'Không thể kiểm tra trạng thái thanh toán lúc này.',
      }),
    })
  }
}
