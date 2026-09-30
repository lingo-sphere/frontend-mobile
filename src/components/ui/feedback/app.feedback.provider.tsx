// Component bọc toàn cục cung cấp giao diện phản hồi người dùng (Toast và Alert Dialog)
import React from 'react'
import { AppToast } from '@/components/ui/feedback/app.toast'
import { AppAlertDialog } from '@/components/ui/feedback/app.alert.dialog'

export interface AppFeedbackProviderProps {
  children: React.ReactNode
}

export function AppFeedbackProvider({ children }: AppFeedbackProviderProps) {
  return (
    <>
      {children}
      <AppToast />
      <AppAlertDialog />
    </>
  )
}
