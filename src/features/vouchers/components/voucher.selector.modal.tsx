// Modal lựa chọn và áp dụng thẻ ưu đãi giảm giá học viên trên mobile
import { useState } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { Ticket, X, Check, Tag, Sparkles, Clock, AlertCircle } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useMyVouchersQuery } from '@/features/vouchers/hooks/use.vouchers.query'
import { voucherService } from '@/features/vouchers/services/voucher.service'
import type { UserVoucher } from '@/features/vouchers/types/voucher'
import { showToast } from '@/components/ui/feedback/feedback.service'

export interface VoucherSelectorModalProps {
  open: boolean
  onClose: () => void
  orderType: 'COURSE' | 'SUBSCRIPTION'
  totalAmount: number
  selectedVoucher: UserVoucher | null
  onApplyVoucher: (voucher: UserVoucher | null, discountAmount: number) => void
}

export function VoucherSelectorModal({
  open,
  onClose,
  orderType,
  totalAmount,
  selectedVoucher,
  onApplyVoucher,
}: VoucherSelectorModalProps) {
  const { t } = useTranslation()
  const { data: vouchers = [], isLoading } = useMyVouchersQuery(open)
  const [inputCode, setInputCode] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const availableVouchers = vouchers.filter((v) => {
    if (v.status !== 'AVAILABLE') return false
    if (v.applicable_to && v.applicable_to.length > 0 && !v.applicable_to.includes(orderType)) {
      return false
    }
    if (v.expires_at && new Date(v.expires_at).getTime() < Date.now()) {
      return false
    }
    return true
  })

  const handleSelectVoucher = async (v: UserVoucher) => {
    try {
      setIsValidating(true)
      setErrorMessage(null)
      const res = await voucherService.validateVoucher(v.code, orderType, totalAmount)
      onApplyVoucher(res.voucher, res.discountAmount)
      showToast({
        type: 'success',
        message: `Đã áp dụng giảm giá ${res.voucher.discount_percent}% (${res.discountAmount.toLocaleString('vi-VN')} đ)`,
      })
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Thẻ ưu đãi không hợp lệ'
      setErrorMessage(msg)
    } finally {
      setIsValidating(false)
    }
  }

  const handleApplyCustomCode = async () => {
    const code = inputCode.trim().toUpperCase()
    if (!code) return
    try {
      setIsValidating(true)
      setErrorMessage(null)
      const res = await voucherService.validateVoucher(code, orderType, totalAmount)
      onApplyVoucher(res.voucher, res.discountAmount)
      showToast({
        type: 'success',
        message: `Đã áp dụng giảm giá ${res.voucher.discount_percent}% (${res.discountAmount.toLocaleString('vi-VN')} đ)`,
      })
      setInputCode('')
      onClose()
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ hoặc đã hết hạn'
      setErrorMessage(msg)
    } finally {
      setIsValidating(false)
    }
  }

  const handleRemoveVoucher = () => {
    onApplyVoucher(null, 0)
    onClose()
  }

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-end">
        <View className="bg-surface rounded-t-3xl border-t border-border/80 max-h-[85%] p-5">
          <View className="flex-row items-center justify-between pb-3 border-b border-border/60">
            <View className="flex-row items-center gap-2">
              <View className="w-9 h-9 rounded-xl bg-primary/10 items-center justify-center">
                <Ticket size={20} color={theme.colors.primary} />
              </View>
              <View>
                <Text className="text-base font-black text-textPrimary">Thẻ ưu đãi học viên</Text>
                <Text className="text-xs text-textTertiary">Chọn ưu đãi tốt nhất cho đơn hàng của bạn</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={onClose}
              className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center"
            >
              <X size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center gap-2 mt-4">
            <TextInput
              value={inputCode}
              onChangeText={(text) => {
                setInputCode(text)
                setErrorMessage(null)
              }}
              placeholder="Nhập mã ưu đãi..."
              placeholderTextColor={theme.colors.textTertiary}
              autoCapitalize="characters"
              className="flex-1 px-4 py-2.5 rounded-xl bg-surfaceSubtle border border-border text-sm font-bold text-textPrimary"
            />
            <TouchableOpacity
              onPress={handleApplyCustomCode}
              disabled={!inputCode.trim() || isValidating}
              className={`px-4 py-2.5 rounded-xl ${
                !inputCode.trim() || isValidating ? 'bg-primary/40' : 'bg-primary'
              }`}
            >
              <Text className="text-xs font-black text-white">Áp dụng</Text>
            </TouchableOpacity>
          </View>

          {errorMessage && (
            <View className="flex-row items-center gap-1.5 mt-2.5 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20">
              <AlertCircle size={14} color="#f43f5e" />
              <Text className="text-xs text-rose-500 font-medium flex-1">{errorMessage}</Text>
            </View>
          )}

          {selectedVoucher && (
            <View className="flex-row items-center justify-between mt-3 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <View className="flex-row items-center gap-2">
                <Sparkles size={16} color="#10b981" />
                <Text className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  Đang chọn: {selectedVoucher.code} (-{selectedVoucher.discount_percent}%)
                </Text>
              </View>
              <TouchableOpacity onPress={handleRemoveVoucher}>
                <Text className="text-xs font-bold text-rose-500">Hủy</Text>
              </TouchableOpacity>
            </View>
          )}

          <ScrollView className="mt-4 max-h-80" showsVerticalScrollIndicator={false}>
            {isLoading ? (
              <View className="py-8 items-center justify-center">
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text className="text-xs text-textTertiary mt-2 font-medium">Đang tải thẻ ưu đãi...</Text>
              </View>
            ) : availableVouchers.length === 0 ? (
              <View className="py-8 items-center justify-center">
                <Tag size={32} color={theme.colors.textTertiary} />
                <Text className="text-xs text-textSecondary font-bold mt-2">Chưa có thẻ ưu đãi khả dụng</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5 text-center px-4">
                  Duy trì chuỗi học 5 ngày, 10 ngày để nhận thêm thẻ giảm giá 20% - 50%!
                </Text>
              </View>
            ) : (
              <View className="gap-2.5 pb-4">
                {availableVouchers.map((v) => {
                  const isSelected = selectedVoucher?._id === v._id || selectedVoucher?.code === v.code
                  const expiryText = v.expires_at ? new Date(v.expires_at).toLocaleDateString('vi-VN') : ''
                  return (
                    <TouchableOpacity
                      key={v._id || v.code}
                      onPress={() => handleSelectVoucher(v)}
                      disabled={isValidating}
                      activeOpacity={0.7}
                      className={`p-3.5 rounded-2xl border ${
                        isSelected
                          ? 'bg-primary/5 border-primary shadow-xs'
                          : 'bg-surfaceSubtle border-border/80'
                      }`}
                    >
                      <View className="flex-row items-start justify-between">
                        <View className="flex-1 mr-2">
                          <View className="flex-row items-center gap-1.5">
                            <View className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
                              <Text className="text-[10px] font-black text-rose-600 dark:text-rose-400">
                                -{v.discount_percent}%
                              </Text>
                            </View>
                            <Text className="text-xs font-black text-textPrimary">{v.code}</Text>
                          </View>
                          <Text className="text-xs font-bold text-textPrimary mt-1">{v.title}</Text>
                          {v.description ? (
                            <Text className="text-[11px] text-textTertiary mt-0.5">{v.description}</Text>
                          ) : null}
                          {expiryText ? (
                            <View className="flex-row items-center gap-1 mt-1.5">
                              <Clock size={11} color={theme.colors.textTertiary} />
                              <Text className="text-[10px] text-textTertiary font-medium">Hạn dùng: {expiryText}</Text>
                            </View>
                          ) : null}
                        </View>
                        {isSelected ? (
                          <View className="w-6 h-6 rounded-full bg-primary items-center justify-center">
                            <Check size={14} color="#ffffff" />
                          </View>
                        ) : (
                          <View className="px-2.5 py-1 rounded-xl bg-surface border border-border">
                            <Text className="text-[11px] font-bold text-primary">Dùng ngay</Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  )
                })}
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
