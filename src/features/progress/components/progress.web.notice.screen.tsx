// Trang hướng dẫn sang web khi truy cập trực tiếp đường dẫn báo cáo tiến độ trên mobile.
import { Text, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Monitor } from 'lucide-react-native'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import {
  openProgressWeb,
  getProgressWebUrl,
} from '@/features/progress/services/progress.web.notice'

export function ProgressWebNoticeScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const progressWebUrl = getProgressWebUrl()
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View className="flex-1 items-center justify-center gap-4 px-6">
        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-primarySoft">
          <Monitor size={32} color={colors.primary} />
        </View>
        <Text
          accessibilityRole="header"
          className="text-center text-xl font-bold text-textPrimary"
        >
          {t('progressWebNotice.title')}
        </Text>
        <Text className="text-center text-base leading-6 text-textSecondary">
          {t(
            progressWebUrl
              ? 'progressWebNotice.message'
              : 'progressWebNotice.linkUnavailable',
          )}
        </Text>
        {progressWebUrl && (
          <TouchableOpacity
            accessibilityRole="link"
            accessibilityLabel={t('progressWebNotice.openWeb')}
            onPress={() => void openProgressWeb()}
            className="min-h-12 items-center justify-center rounded-xl bg-primarySoft px-4 py-3"
          >
            <Text className="text-center text-sm font-bold text-primary underline">
              {progressWebUrl}
            </Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() =>
            router.canGoBack()
              ? router.back()
              : router.replace('/(tabs)/profile')
          }
          className="mt-2 min-h-12 items-center justify-center rounded-xl bg-primary px-6 py-3"
        >
          <Text className="text-sm font-bold text-white">
            {t('progressWebNotice.back')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}
