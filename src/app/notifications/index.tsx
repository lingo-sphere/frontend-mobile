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
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">Thông báo</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">{unreadCount} thông báo mới</Text>
        </View>
        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            className="w-10 h-10 rounded-full bg-[#ecfdf5] items-center justify-center"
            activeOpacity={0.7}
          >
            <CheckCheck size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <View className="flex-row px-4 py-2.5 bg-white gap-2 border-b border-[#f1f5f9]">
        {CATEGORY_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            className={`px-3 py-1.5 rounded-2xl border ${
              selectedTab === tab.key
                ? 'bg-[#059669] border-[#059669]'
                : 'bg-[#f8fafc] border-[#e2e8f0]'
            }`}
            onPress={() => setSelectedTab(tab.key)}
            activeOpacity={0.7}
          >
            <Text
              className={`text-xs font-semibold ${
                selectedTab === tab.key ? 'text-white font-bold' : 'text-[#64748b]'
              }`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải thông báo...</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Bell size={54} color={theme.colors.textTertiary} />
          <Text className="text-lg font-bold text-[#0f172a] mt-4">Chưa có thông báo nào</Text>
          <Text className="text-[13px] text-[#64748b] text-center mt-1.5 leading-[18px]">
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
          contentContainerClassName="p-4 gap-2.5"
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
                className={`rounded-2xl p-3.5 border gap-1.5 ${
                  !item.is_read
                    ? 'border-[#059669] bg-[#ecfdf5]'
                    : 'bg-white border-[#e2e8f0]'
                }`}
                onPress={() => handleMarkAsRead(item)}
                activeOpacity={0.8}
              >
                <View className="flex-row items-center justify-between mb-1">
                  <View className="bg-[#f8fafc] px-2 py-0.5 rounded-md">
                    <Text className="text-[11px] font-bold text-[#059669]">
                      {getCategoryLabel(item.notification_category)}
                    </Text>
                  </View>
                  <Text className="text-[11px] text-[#94a3b8] flex-1 text-right mr-1.5">{formattedDate}</Text>
                  {!item.is_read ? <View className="w-2 h-2 rounded-full bg-[#059669]" /> : null}
                </View>

                <Text className="text-sm font-bold text-[#0f172a]">{item.title_vi || item.title}</Text>
                <Text className="text-[13px] text-[#64748b] leading-[18px]">{item.content_vi || item.content}</Text>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
