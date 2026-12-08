// Cho phép người dùng xác nhận chuyển cấu hình cũ của thiết bị sang đúng tài khoản hiện tại.
import { useEffect, useState } from 'react'
import { View, Text } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useTranslation } from 'react-i18next'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { settingsStore, useSettings } from '@/features/user/store/settings.store'
import type { SettingsUiState } from '@/features/user/lib/user.settings'

const LEGACY_KEY = 'lingosphere_local_settings'
type LegacyPreferences = Pick<SettingsUiState, 'autoPlayAudio' | 'examNotification'>

export function SettingsLegacyImport() {
  const { t } = useTranslation()
  const snapshot = useSettings()
  const [legacy, setLegacy] = useState<Partial<LegacyPreferences> | null>(null)
  const [requestedFor, setRequestedFor] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    void AsyncStorage.getItem(LEGACY_KEY).then((raw) => {
      if (!raw || !active) return
      const value: unknown = JSON.parse(raw)
      if (!value || typeof value !== 'object') return
      const preferences: Partial<LegacyPreferences> = {}
      if ('autoPlayAudio' in value && typeof value.autoPlayAudio === 'boolean') preferences.autoPlayAudio = value.autoPlayAudio
      if ('examNotification' in value && typeof value.examNotification === 'boolean') preferences.examNotification = value.examNotification
      if (Object.keys(preferences).length > 0) setLegacy(preferences)
    }).catch(() => undefined)
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (!legacy || !requestedFor || requestedFor !== snapshot.userId || snapshot.saving || snapshot.status !== 'ready') return
    if (Object.entries(legacy).some(([key, value]) => snapshot.data?.[key as keyof LegacyPreferences] !== value)) return
    let active = true
    void AsyncStorage.removeItem(LEGACY_KEY).then(() => { if (active) setLegacy(null) }).catch(() => undefined)
    return () => { active = false }
  }, [legacy, requestedFor, snapshot])
  if (!legacy) return null
  return <View className="bg-surface border border-border rounded-2xl p-4 gap-3">
    <Text className="text-xs text-textSecondary leading-5">{t('systemSettings.legacyDescription')}</Text>
    <AnimatedPressable disabled={snapshot.status !== 'ready' || snapshot.saving}
      onPress={() => { setRequestedFor(snapshot.userId); settingsStore.update(legacy) }}>
      <Text className="text-xs font-bold text-primary">{t('systemSettings.importLegacy')}</Text>
    </AnimatedPressable>
  </View>
}
