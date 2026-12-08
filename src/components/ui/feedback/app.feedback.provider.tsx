// Component bọc toàn cục cung cấp giao diện phản hồi người dùng (Toast, Alert Dialog, Session Kickout Modal, App Update Modal, OTA Update và Streak Modal)
import React from 'react'
import { LearningSoundEffects } from '@/components/ui/feedback/learning.sound.effects'
import { AppToast } from '@/components/ui/feedback/app.toast'
import { AppAlertDialog } from '@/components/ui/feedback/app.alert.dialog'
import { SessionKickoutModal } from '@/components/ui/feedback/session.kickout.modal'
import { AppUpdateModal } from '@/components/ui/feedback/app.update.modal'
import { OtaUpdateChecker } from '@/components/ui/feedback/ota.update.checker'
import { StreakCelebrationModal } from '@/components/ui/feedback/streak.celebration.modal'
import { CartFlyOverlay } from '@/components/ui/cart.fly.overlay'
import { WishlistFlyOverlay } from '@/components/ui/wishlist.fly.overlay'

export interface AppFeedbackProviderProps {
  children: React.ReactNode
}

export function AppFeedbackProvider({ children }: AppFeedbackProviderProps) {
  return (
    <>
      {children}
      <CartFlyOverlay />
      <WishlistFlyOverlay />
      <LearningSoundEffects />
      <AppToast />
      <AppAlertDialog />
      <SessionKickoutModal />
      <AppUpdateModal />
      <OtaUpdateChecker />
      <StreakCelebrationModal />
    </>
  )
}
