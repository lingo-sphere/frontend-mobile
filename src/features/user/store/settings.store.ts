// Nguồn cấu hình tài khoản dùng chung cho giao diện, thông báo và âm thanh Mobile.
import { useSyncExternalStore } from 'react'
import { SettingsController } from '@/features/user/store/settings.controller'
import { userService } from '@/features/user/services/user.service'
import {
  settingsFromServer,
  settingsToServer,
} from '@/features/user/lib/user.settings'
import { getQueryClient } from '@/config/query.config'

export const settingsStore: SettingsController = new SettingsController({
  load: async () => settingsFromServer(await userService.getMySettings()),
  save: (patch) =>
    userService.updateMySettings({
      ...settingsToServer(patch),
      expected_user_id: settingsStore.getSnapshot().userId,
    }),
  onSaved: (patch) => {
    const queryClient = getQueryClient()
    if (patch.dailyGoal !== undefined) {
      void queryClient.invalidateQueries({ queryKey: ['user', 'profile'] })
      void queryClient.invalidateQueries({ queryKey: ['user', 'daily-goals'] })
    }
    if (patch.examNotification !== undefined) {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] })
    }
  },
})

export function useSettings() {
  return useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getSnapshot,
    settingsStore.getSnapshot,
  )
}
