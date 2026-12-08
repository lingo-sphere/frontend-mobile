// Đọc phiên bản native và thông tin Expo runtime đang chạy trên thiết bị.
import { Platform } from 'react-native'
import Constants from 'expo-constants'
import * as Application from 'expo-application'
import * as Updates from 'expo-updates'

export function getAppVersion() {
  const isExpoGo = Constants.executionEnvironment === 'storeClient'
  const useConfigVersion = isExpoGo || Platform.OS === 'web'
  return {
    name: Constants.expoConfig?.name ?? 'LingoSphere',
    version: useConfigVersion
      ? Constants.expoConfig?.version ?? null
      : Application.nativeApplicationVersion ??
        Constants.expoConfig?.version ??
        null,
    build: useConfigVersion ? null : Application.nativeBuildVersion,
    runtime: Updates.runtimeVersion,
    channel: Updates.channel,
  }
}
