// Hệ thống quản lý và kích hoạt phản hồi người dùng toàn cục (Toast, Alert, Confirm Dialog)
import type React from 'react'

export type ToastType = 'success' | 'error' | 'warning' | 'info'

export interface ToastPayload {
  id?: string
  type?: ToastType
  title?: string
  message: string
  durationMs?: number
}

export type AlertType = 'success' | 'error' | 'warning' | 'info' | 'confirm'

export interface AlertPayload {
  type?: AlertType
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  variant?: 'primary' | 'destructive'
  icon?: React.ReactNode
  buttonLayout?: 'row' | 'column'
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
}

type ToastListener = (payload: ToastPayload | null) => void
type AlertListener = (payload: AlertPayload | null) => void

class FeedbackManager {
  private toastListeners: Set<ToastListener> = new Set()
  private alertListeners: Set<AlertListener> = new Set()

  public subscribeToast(listener: ToastListener): () => void {
    this.toastListeners.add(listener)
    return () => {
      this.toastListeners.delete(listener)
    }
  }

  public subscribeAlert(listener: AlertListener): () => void {
    this.alertListeners.add(listener)
    return () => {
      this.alertListeners.delete(listener)
    }
  }

  public showToast(payload: ToastPayload) {
    const enriched: ToastPayload = {
      id: payload.id || String(Date.now()),
      type: payload.type || 'info',
      durationMs: payload.durationMs ?? 2600,
      title: payload.title,
      message: payload.message,
    }
    this.toastListeners.forEach((listener) => listener(enriched))
  }

  public hideToast() {
    this.toastListeners.forEach((listener) => listener(null))
  }

  public showAlert(payload: AlertPayload) {
    const enriched: AlertPayload = {
      type: payload.type || 'info',
      variant: payload.variant || (payload.type === 'error' ? 'destructive' : 'primary'),
      confirmText: payload.confirmText || 'Đồng ý',
      ...payload,
    }
    this.alertListeners.forEach((listener) => listener(enriched))
  }

  public showConfirm(payload: Omit<AlertPayload, 'type'>) {
    this.showAlert({
      ...payload,
      type: 'confirm',
      cancelText: payload.cancelText || 'Hủy',
      confirmText: payload.confirmText || 'Xác nhận',
    })
  }

  public hideAlert() {
    this.alertListeners.forEach((listener) => listener(null))
  }
}

export const feedbackService = new FeedbackManager()

export const showToast = (payload: ToastPayload) => feedbackService.showToast(payload)
export const hideToast = () => feedbackService.hideToast()

export const showAlert = (payload: AlertPayload) => feedbackService.showAlert(payload)
export const showConfirm = (payload: Omit<AlertPayload, 'type'>) => feedbackService.showConfirm(payload)
export const hideAlert = () => feedbackService.hideAlert()
