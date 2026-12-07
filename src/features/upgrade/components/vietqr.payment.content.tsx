// Component hiển thị thẻ thanh toán VietQR đầy đủ với bộ đếm thời gian hết hạn thực từ máy chủ, sao chép và lưu ảnh QR
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Clipboard,
  StyleSheet,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { File, Paths } from 'expo-file-system'
import { Asset, requestPermissionsAsync } from 'expo-media-library'
import { useTranslation } from 'react-i18next'
import {
  Copy,
  Check,
  Download,
  Clock,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
} from 'lucide-react-native'
import type { PaymentOrderResponse } from '@/features/upgrade/services/subscription.service'
import { getPayableAmount } from '@/features/upgrade/lib/payment.order'
import { theme } from '@/styles/theme'
import { showToast } from '@/components/ui/feedback/feedback.service'

interface VietQrPaymentContentProps {
  order: PaymentOrderResponse
  instructionText: string
  waitingText: string
  itemLabel?: string
  itemTitle?: string
  isExpiredFromServer?: boolean
  isRecreating?: boolean
  isCheckingStatus?: boolean
  onRecreateOrder?: () => void
  onCheckStatus?: () => void
  onExpired?: () => void
}

function computeRemainingSeconds(expiresAt?: string): number | null {
  if (!expiresAt) return null
  const expiryMs = new Date(expiresAt).getTime()
  if (Number.isNaN(expiryMs)) return null
  return Math.max(0, Math.floor((expiryMs - Date.now()) / 1000))
}

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function VietQrPaymentContent({
  order,
  instructionText,
  waitingText,
  itemLabel,
  itemTitle,
  isExpiredFromServer = false,
  isRecreating = false,
  isCheckingStatus = false,
  onRecreateOrder,
  onCheckStatus,
  onExpired,
}: VietQrPaymentContentProps) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === 'en' ? 'en-US' : 'vi-VN'
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [isSavingQr, setIsSavingQr] = useState(false)
  const [hasSavedQr, setHasSavedQr] = useState(false)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() =>
    computeRemainingSeconds(order.expires_at),
  )
  const hasNotifiedExpiredRef = useRef(false)
  const onExpiredRef = useRef(onExpired)
  onExpiredRef.current = onExpired

  useEffect(() => {
    hasNotifiedExpiredRef.current = false
    setHasSavedQr(false)
    const initial = computeRemainingSeconds(order.expires_at)
    setRemainingSeconds(initial)

    if (initial === null) return
    if (initial <= 0) {
      hasNotifiedExpiredRef.current = true
      onExpiredRef.current?.()
      return
    }

    const timer = setInterval(() => {
      const next = computeRemainingSeconds(order.expires_at)
      setRemainingSeconds(next)
      if (next !== null && next <= 0) {
        clearInterval(timer)
        if (!hasNotifiedExpiredRef.current) {
          hasNotifiedExpiredRef.current = true
          onExpiredRef.current?.()
        }
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [order.order_code, order.expires_at])

  const expiryClockText = useMemo(() => {
    if (!order.expires_at) return ''
    const expiryDate = new Date(order.expires_at)
    if (Number.isNaN(expiryDate.getTime())) return ''
    return expiryDate.toLocaleTimeString(locale, {
      hour: '2-digit',
      minute: '2-digit',
    })
  }, [order.expires_at, locale])

  const isExpired = isExpiredFromServer || (remainingSeconds !== null && remainingSeconds <= 0)
  const isExpiringSoon = !isExpired && remainingSeconds !== null && remainingSeconds <= 120

  const handleCopy = (value: string, field: string, toastMessage: string) => {
    if (!value) return
    Clipboard.setString(value)
    setCopiedField(field)
    showToast({ type: 'success', message: toastMessage })
    setTimeout(() => {
      setCopiedField((prev) => (prev === field ? null : prev))
    }, 2000)
  }

  const isUnderpaid = order.status === 'UNDERPAID'
  const receivedAmount = order.received_amount ?? 0
  const payableAmount = getPayableAmount(order)

  const handleCopyAll = () => {
    const bankName = order.bank_info?.bank_name || ''
    const accountNumber = order.bank_info?.account_number || ''
    const accountName = order.bank_info?.account_name || ''
    const summary = [
      `${t('upgrade.bankLabel')} ${bankName}`,
      `${t('upgrade.accountNumberLabel')} ${accountNumber}`,
      `${t('upgrade.accountNameLabel')} ${accountName}`,
      `${t('upgrade.amountLabel')} ${payableAmount}`,
      `${t('upgrade.memoLabel')} ${order.order_code}`,
    ].join('\n')

    handleCopy(summary, 'all', t('paymentQr.copiedAllSuccess'))
  }

  const handleSaveQr = async () => {
    if (!order.qr_url || isSavingQr) return
    setIsSavingQr(true)
    try {
      const permission = await requestPermissionsAsync(true)
      if (!permission.granted) {
        showToast({
          type: 'warning',
          message: t('paymentQr.saveQrPermissionDenied'),
        })
        return
      }

      const safeOrderCode = order.order_code.replace(/[^a-zA-Z0-9_-]/g, '')
      const targetFile = new File(Paths.cache, `vietqr_${safeOrderCode || Date.now()}.png`)
      const downloaded = await File.downloadFileAsync(order.qr_url, targetFile, {
        idempotent: true,
      })
      await Asset.create(downloaded.uri)

      setHasSavedQr(true)
      showToast({
        type: 'success',
        message: t('paymentQr.saveQrSuccess'),
      })
      setTimeout(() => setHasSavedQr(false), 2500)
    } catch {
      showToast({
        type: 'error',
        message: t('paymentQr.saveQrError'),
      })
    } finally {
      setIsSavingQr(false)
    }
  }

  return (
    <View style={styles.root}>
      <Text style={styles.instruction}>{instructionText}</Text>

      {isUnderpaid ? (
        <View style={styles.underpaidBanner}>
          <View style={styles.underpaidHeader}>
            <AlertTriangle size={15} color="#B45309" />
            <Text style={styles.underpaidTitle}>
              {t('paymentQr.underpaidTitle', { defaultValue: 'Đơn hàng thanh toán chưa đủ tiền' })}
            </Text>
          </View>
          <Text style={styles.underpaidDesc}>
            {t('paymentQr.underpaidDesc', {
              received: `${receivedAmount.toLocaleString(locale)} ${t('common.currency')}`,
              remaining: `${payableAmount.toLocaleString(locale)} ${t('common.currency')}`,
              defaultValue: `Đã nhận ${receivedAmount.toLocaleString(locale)} ${t('common.currency')}, còn thiếu ${payableAmount.toLocaleString(locale)} ${t('common.currency')}. Vui lòng quét mã QR mới bên dưới để chuyển nốt số tiền còn thiếu.`,
            })}
          </Text>
        </View>
      ) : null}

      {remainingSeconds !== null ? (
        <View
          style={[
            styles.expiryBanner,
            isExpired
              ? styles.expiryBannerExpired
              : isExpiringSoon
                ? styles.expiryBannerWarning
                : styles.expiryBannerActive,
          ]}
        >
          {isExpired ? (
            <AlertCircle size={14} color="#E11D48" />
          ) : (
            <Clock size={14} color={isExpiringSoon ? '#D97706' : theme.colors.primary} />
          )}
          <Text
            style={[
              styles.expiryText,
              {
                color: isExpired
                  ? '#BE123C'
                  : isExpiringSoon
                    ? '#B45309'
                    : theme.colors.primary,
              },
            ]}
          >
            {isExpired
              ? t('paymentQr.expiredTitle')
              : t('paymentQr.expiresIn', {
                  time: formatCountdown(remainingSeconds),
                  at: expiryClockText,
                })}
          </Text>
        </View>
      ) : null}

      <View style={styles.qrFrame}>
        {order.qr_url ? (
          <View style={styles.qrImageWrapper}>
            <ExpoImage
              source={{ uri: order.qr_url }}
              style={[styles.qrImage, isExpired ? styles.qrImageDimmed : null]}
              contentFit="contain"
              transition={150}
            />
            {isExpired ? (
              <View style={styles.expiredOverlay}>
                <AlertCircle size={28} color="#E11D48" />
                <Text style={styles.expiredOverlayTitle}>{t('paymentQr.expiredTitle')}</Text>
                {onRecreateOrder ? (
                  <TouchableOpacity
                    onPress={onRecreateOrder}
                    disabled={isRecreating}
                    activeOpacity={0.85}
                    style={styles.recreateBtn}
                  >
                    {isRecreating ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <RefreshCw size={13} color="#ffffff" />
                        <Text style={styles.recreateBtnText}>{t('paymentQr.recreateQr')}</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.qrPlaceholder}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        )}
      </View>

      {!isExpired ? (
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            onPress={handleSaveQr}
            disabled={isSavingQr || !order.qr_url}
            activeOpacity={0.8}
            style={[
              styles.quickActionBtn,
              hasSavedQr ? styles.quickActionBtnSuccess : styles.quickActionBtnPrimary,
            ]}
          >
            {isSavingQr ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : hasSavedQr ? (
              <Check size={15} color="#059669" strokeWidth={2.5} />
            ) : (
              <Download size={15} color={theme.colors.primary} strokeWidth={2.3} />
            )}
            <Text
              style={[
                styles.quickActionText,
                { color: hasSavedQr ? '#059669' : theme.colors.primary },
              ]}
            >
              {isSavingQr
                ? t('paymentQr.savingQr')
                : hasSavedQr
                  ? t('paymentQr.savedQr')
                  : t('paymentQr.saveQr')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleCopyAll}
            activeOpacity={0.8}
            style={[
              styles.quickActionBtn,
              copiedField === 'all' ? styles.quickActionBtnSuccess : styles.quickActionBtnNeutral,
            ]}
          >
            {copiedField === 'all' ? (
              <Check size={15} color="#059669" strokeWidth={2.5} />
            ) : (
              <Copy size={15} color={theme.colors.textSecondary} strokeWidth={2.2} />
            )}
            <Text
              style={[
                styles.quickActionText,
                { color: copiedField === 'all' ? '#059669' : theme.colors.textPrimary },
              ]}
            >
              {copiedField === 'all' ? t('paymentQr.copiedAll') : t('paymentQr.copyAll')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.infoCard}>
        {itemTitle ? (
          <View style={styles.itemRow}>
            {itemLabel ? <Text style={styles.itemLabel}>{itemLabel}</Text> : null}
            <Text style={styles.itemTitle} numberOfLines={2}>
              {itemTitle}
            </Text>
          </View>
        ) : null}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('upgrade.bankLabel')}</Text>
          <Text style={styles.infoValue} numberOfLines={1}>
            {order.bank_info?.bank_name}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('upgrade.accountNumberLabel')}</Text>
          <TouchableOpacity
            onPress={() =>
              handleCopy(
                order.bank_info?.account_number || '',
                'account',
                t('paymentQr.copiedAccount'),
              )
            }
            activeOpacity={0.75}
            style={styles.copyChip}
          >
            <Text style={styles.copyChipMono}>{order.bank_info?.account_number}</Text>
            {copiedField === 'account' ? (
              <Check size={13} color="#059669" strokeWidth={2.5} />
            ) : (
              <Copy size={13} color={theme.colors.textSecondary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('upgrade.accountNameLabel')}</Text>
          <Text style={styles.infoValueBold} numberOfLines={1}>
            {order.bank_info?.account_name}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('upgrade.amountLabel')}</Text>
          <TouchableOpacity
            onPress={() =>
              handleCopy(String(payableAmount || 0), 'amount', t('paymentQr.copiedAmount'))
            }
            activeOpacity={0.75}
            style={styles.copyChipPrimary}
          >
            <Text style={styles.copyChipAmount}>
              {payableAmount.toLocaleString(locale)} {t('common.currency')}
            </Text>
            {copiedField === 'amount' ? (
              <Check size={13} color="#059669" strokeWidth={2.5} />
            ) : (
              <Copy size={13} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.memoRow}>
          <View style={styles.memoLabelCol}>
            <Text style={styles.infoLabel}>{t('upgrade.memoLabel')}</Text>
            <Text style={styles.exactMemoHint}>{t('paymentQr.exactMemoHint')}</Text>
          </View>
          <TouchableOpacity
            onPress={() => handleCopy(order.order_code, 'memo', t('paymentQr.copiedMemo'))}
            activeOpacity={0.75}
            style={styles.copyChipMemo}
          >
            <Text style={styles.copyChipMemoText}>{order.order_code}</Text>
            {copiedField === 'memo' ? (
              <Check size={13} color="#059669" strokeWidth={2.5} />
            ) : (
              <Copy size={13} color="#EA580C" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {isExpired ? (
        <View style={styles.expiredFooter}>
          <Text style={styles.expiredFooterText}>{t('paymentQr.expiredDesc')}</Text>
          {onRecreateOrder ? (
            <TouchableOpacity
              onPress={onRecreateOrder}
              disabled={isRecreating}
              activeOpacity={0.85}
              style={styles.recreateFullBtn}
            >
              {isRecreating ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <RefreshCw size={15} color="#ffffff" />
                  <Text style={styles.recreateFullBtnText}>{t('paymentQr.recreateQr')}</Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <View style={styles.footerActions}>
          {onCheckStatus ? (
            <TouchableOpacity
              onPress={onCheckStatus}
              disabled={isCheckingStatus}
              activeOpacity={0.8}
              style={styles.manualCheckBtn}
            >
              {isCheckingStatus ? (
                <ActivityIndicator size="small" color={theme.colors.primary} />
              ) : (
                <RefreshCw size={14} color={theme.colors.primary} />
              )}
              <Text style={styles.manualCheckBtnText}>
                {isCheckingStatus
                  ? t('paymentQr.checkingStatus', { defaultValue: 'Đang kiểm tra...' })
                  : t('paymentQr.checkStatus', { defaultValue: 'Tôi đã chuyển khoản — Kiểm tra ngay' })}
              </Text>
            </TouchableOpacity>
          ) : null}
          <View style={styles.waitingRow}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={styles.waitingText}>{waitingText}</Text>
          </View>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    gap: 12,
  },
  instruction: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
  },
  expiryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  expiryBannerActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  expiryBannerWarning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  expiryBannerExpired: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  expiryText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  qrFrame: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImageWrapper: {
    position: 'relative',
    width: 224,
    height: 266,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: {
    width: 224,
    height: 266,
  },
  qrImageDimmed: {
    opacity: 0.16,
  },
  qrPlaceholder: {
    width: 224,
    height: 266,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiredOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  expiredOverlayTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#BE123C',
  },
  recreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  recreateBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  quickActionsRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1.2,
  },
  quickActionBtnPrimary: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  quickActionBtnNeutral: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  quickActionBtnSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#6EE7B7',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '800',
  },
  infoCard: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 9,
  },
  itemRow: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  itemLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 2,
  },
  itemTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 17,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  infoLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  infoValue: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  infoValueBold: {
    flex: 1,
    textAlign: 'right',
    fontSize: 11.5,
    fontWeight: '800',
    color: '#0F172A',
    textTransform: 'uppercase',
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  copyChipMono: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  copyChipPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  copyChipAmount: {
    fontSize: 13,
    fontWeight: '900',
    color: theme.colors.primary,
  },
  memoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  memoLabelCol: {
    flex: 1,
  },
  exactMemoHint: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#E11D48',
    marginTop: 1,
  },
  copyChipMemo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  copyChipMemoText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#C2410C',
  },
  waitingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  waitingText: {
    flex: 1,
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
  },
  expiredFooter: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  expiredFooterText: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 16,
  },
  recreateFullBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 14,
  },
  recreateFullBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#ffffff',
  },
  underpaidBanner: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  underpaidHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  underpaidTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#B45309',
  },
  underpaidDesc: {
    fontSize: 11.5,
    lineHeight: 16,
    fontWeight: '600',
    color: '#78350F',
  },
  footerActions: {
    width: '100%',
    gap: 8,
  },
  manualCheckBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  manualCheckBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: theme.colors.primary,
  },
})
