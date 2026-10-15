// Component bọc toàn cục cung cấp giao diện phản hồi người dùng (Toast, Alert Dialog, Session Kickout Modal, App Update Modal và OTA Update)
import React from 'react'
import { AppToast } from '@/components/ui/feedback/app.toast'
import { AppAlertDialog } from '@/components/ui/feedback/app.alert.dialog'
import { SessionKickoutModal } from '@/components/ui/feedback/session.kickout.modal'
import { AppUpdateModal } from '@/components/ui/feedback/app.update.modal'
import { OtaUpdateChecker } from '@/components/ui/feedback/ota.update.checker'

export interface AppFeedbackProviderProps {
  children: React.ReactNode
}

export function AppFeedbackProvider({ children }: AppFeedbackProviderProps) {
  return (
    <>
      {children}
      <AppToast />
      <AppAlertDialog />
      <SessionKickoutModal />
      <AppUpdateModal />
      <OtaUpdateChecker />
    </>
  )
}
