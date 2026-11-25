// Quản lý Query Key tập trung cho phân hệ giỏ hàng trên ứng dụng di động
export const cartKeys = {
  all: ['cart'] as const,
  mine: () => [...cartKeys.all, 'mine'] as const,
}
