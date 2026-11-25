// Hook TanStack Query truy vấn danh sách thẻ ưu đãi giảm giá của học viên trên mobile
import { useQuery } from '@tanstack/react-query'
import { voucherService } from '@/features/vouchers/services/voucher.service'
import type { UserVoucher } from '@/features/vouchers/types/voucher'

export const voucherKeys = {
  all: ['vouchers'] as const,
  my: () => [...voucherKeys.all, 'my'] as const,
}

export function useMyVouchersQuery(enabled: boolean = true) {
  return useQuery<UserVoucher[]>({
    queryKey: voucherKeys.my(),
    queryFn: () => voucherService.getMyVouchers(),
    enabled,
    staleTime: 60 * 1000,
  })
}
