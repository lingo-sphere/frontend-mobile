// Màn hình Trung tâm thông báo hệ thống hiển thị nhắc nhở học tập và ưu đãi
import React, { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Bell,
  CheckCheck,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { notificationService } from '@/features/notifications/services/notification.service'
import {
  getCategoryLabel,
  type Notification,
  type NotificationCategory,
} from '@/features/notifications/types/notification.types'

export default function NotificationsScreen() {
  const { t, i18n } = useTranslation()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTab, setSelectedTab] = useState('ALL')

  const categoryTabs = useMemo(
    () => [
      { key: 'ALL', label: t('notifications.all') },
      { key: 'UNREAD', label: t('notifications.unread') },
      { key: 'COURSE', label: t('notifications.course'), cat: 'COURSE' as NotificationCategory },
      { key: 'EXAM', label: t('notifications.exam'), cat: 'EXAM' as NotificationCategory },
      { key: 'SYSTEM', label: t('notifications.system'), cat: 'SYSTEM' as NotificationCategory },
    ],
    [t],
  )

  const fetchNotifications = async () => {
    try {
      setIsLoading(true)
      const data = await notificationService.getMyNotifications()
      setNotifications(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchNotifications()
  }, [])

  const handleMarkAsRead = async (item: Notification) => {
    if (!item.is_read) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, is_read: true } : n)),
      )
      await notificationService.markAsRead(item._id)
    }

    if (item.action_url) {
      if (item.action_url.startsWith('/course/')) {
        router.push(item.action_url as `/course/${string}`)
      } else if (item.action_url.startsWith('/toeic')) {
        router.push('/toeic')
      } else if (item.action_url.startsWith('/vocabulary')) {
        router.push('/(tabs)/vocabulary')
      }
    }
  }

  const handleMarkAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
    await notificationService.markAllAsRead()
  }

  const filteredNotifications = notifications.filter((n) => {
    if (selectedTab === 'ALL') return true
    if (selectedTab === 'UNREAD') return !n.is_read
    return n.notification_category === selectedTab
  })

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const getLocalizedCategoryLabel = (category: NotificationCategory) => {
    const keyMap: Record<NotificationCategory, string> = {
      AUTH: 'notifications.catAuth',
      SUBSCRIPTION: 'notifications.catSubscription',
      USER: 'notifications.catUser',
      VOCABULARY: 'notifications.catVocabulary',
      PRACTICE: 'notifications.catPractice',
      EXAM: 'notifications.catExam',
      COURSE: 'notifications.catCourse',
      AI: 'notifications.catAi',
      GAMIFICATION: 'notifications.catGamification',
      MARKETING: 'notifications.catMarketing',
      SYSTEM: 'notifications.catSystem',
    }
    return keyMap[category] ? t(keyMap[category]) : getCategoryLabel(category)
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('notifications.title')}</Text>
          <Text className="text-xs text-textSecondary font-medium">
            {t('notifications.newNotificationsCount', { count: unreadCount })}
          </Text>
        </View>
        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            className="w-10 h-10 rounded-full bg-primarySoft border border-primary/20 items-center justify-center"
            activeOpacity={0.7}
          >
            <CheckCheck size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <View className="flex-row px-4 py-3 bg-surface gap-2 border-b border-primary/10">
        {categoryTabs.map((tab) => {
          const isSelected = selectedTab === tab.key
          return (
            <TouchableOpacity
              key={tab.key}
              className={`px-3.5 py-1.5 rounded-full border transition-all ${
                isSelected
                  ? 'bg-primary border-primary shadow-sm'
                  : 'bg-surfaceSubtle border-primary/10'
              }`}
              onPress={() => setSelectedTab(tab.key)}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-bold ${
                  isSelected ? 'text-white' : 'text-textSecondary'
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('notifications.loading')}</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-3">
            <Bell size={32} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-bold text-textPrimary">{t('notifications.emptyTitle')}</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-relaxed max-w-[280px]">
            {t('notifications.emptyDescSub')}
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredNotifications}
          keyExtractor={(item) => item._id}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={fetchNotifications}
              colors={[theme.colors.primary]}
            />
          }
          contentContainerClassName="p-4 gap-3"
          renderItem={({ item }) => {
            const formattedDate = item.created_at
              ? new Date(item.created_at).toLocaleDateString(
                  i18n.language === 'en' ? 'en-US' : 'vi-VN',
                  {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  },
                )
              : t('notifications.recent')

            const itemTitle =
              i18n.language === 'en'
                ? item.title || item.title_vi
                : item.title_vi || item.title

            const itemContent =
              i18n.language === 'en'
                ? item.content || item.content_vi
                : item.content_vi || item.content

            return (
              <TouchableOpacity
                className={`rounded-2xl p-4 border gap-2 shadow-sm ${
                  !item.is_read
                    ? 'border-primary bg-primarySoft/40'
                    : 'bg-surface border-primary/10'
                }`}
                onPress={() => handleMarkAsRead(item)}
                activeOpacity={0.8}
              >
                <View className="flex-row items-center justify-between mb-0.5">
                  <View className="bg-primarySoft px-2.5 py-0.5 rounded-lg border border-primary/20">
                    <Text className="text-[11px] font-bold text-primary">
                      {getLocalizedCategoryLabel(item.notification_category)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[11px] font-medium text-textSecondary">{formattedDate}</Text>
                    {!item.is_read ? <View className="w-2 h-2 rounded-full bg-primary" /> : null}
                  </View>
                </View>

                <Text className="text-sm font-bold text-textPrimary leading-snug">{itemTitle}</Text>
                <Text className="text-xs text-textSecondary leading-relaxed">{itemContent}</Text>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
