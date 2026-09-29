// Màn hình Trung tâm thông báo hệ thống hiển thị nhắc nhở học tập và ưu đãi
import React, { useState, useEffect } from 'react'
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

const CATEGORY_TABS: Array<{ key: string; label: string; cat?: NotificationCategory }> = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'UNREAD', label: 'Chưa đọc' },
  { key: 'COURSE', label: 'Khóa học', cat: 'COURSE' },
  { key: 'EXAM', label: 'Bài thi', cat: 'EXAM' },
  { key: 'SYSTEM', label: 'Hệ thống', cat: 'SYSTEM' },
]

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedTab, setSelectedTab] = useState('ALL')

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
          <Text className="text-lg font-bold text-textPrimary">Thông báo</Text>
          <Text className="text-xs text-textSecondary font-medium">{unreadCount} thông báo mới</Text>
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
        {CATEGORY_TABS.map((tab) => {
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
          <Text className="mt-3 text-sm font-medium text-textSecondary">Đang tải thông báo...</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-3">
            <Bell size={32} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-bold text-textPrimary">Chưa có thông báo nào</Text>
          <Text className="text-xs text-textSecondary text-center mt-1.5 leading-relaxed max-w-[280px]">
            Các cập nhật bài học, lời nhắc ôn tập và sự kiện thi thử sẽ hiển thị tại đây.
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
              ? new Date(item.created_at).toLocaleDateString('vi-VN', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Mới đây'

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
                      {getCategoryLabel(item.notification_category)}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <Text className="text-[11px] font-medium text-textSecondary">{formattedDate}</Text>
                    {!item.is_read ? <View className="w-2 h-2 rounded-full bg-primary" /> : null}
                  </View>
                </View>

                <Text className="text-sm font-bold text-textPrimary leading-snug">{item.title_vi || item.title}</Text>
                <Text className="text-xs text-textSecondary leading-relaxed">{item.content_vi || item.content}</Text>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
