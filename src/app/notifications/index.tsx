// Màn hình Trung tâm thông báo hệ thống hiển thị nhắc nhở học tập và ưu đãi
import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  BookOpen,
  Award,
  Sparkles,
  Shield,
  Info,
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Thông báo</Text>
          <Text style={styles.headerSubtitle}>{unreadCount} thông báo mới</Text>
        </View>
        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            style={styles.markAllBtn}
            activeOpacity={0.7}
          >
            <CheckCheck size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <View style={styles.tabsRow}>
        {CATEGORY_TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabChip,
              selectedTab === tab.key && styles.tabChipActive,
            ]}
            onPress={() => setSelectedTab(tab.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.tabChipText,
                selectedTab === tab.key && styles.tabChipTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.centerText}>Đang tải thông báo...</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View style={styles.emptyBox}>
          <Bell size={54} color={theme.colors.textTertiary} />
          <Text style={styles.emptyTitle}>Chưa có thông báo nào</Text>
          <Text style={styles.emptyDesc}>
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
          contentContainerStyle={styles.listContent}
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
                style={[styles.card, !item.is_read && styles.cardUnread]}
                onPress={() => handleMarkAsRead(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardTopRow}>
                  <View style={styles.catBadge}>
                    <Text style={styles.catBadgeText}>
                      {getCategoryLabel(item.notification_category)}
                    </Text>
                  </View>
                  <Text style={styles.dateText}>{formattedDate}</Text>
                  {!item.is_read ? <View style={styles.unreadDot} /> : null}
                </View>

                <Text style={styles.titleText}>{item.title_vi || item.title}</Text>
                <Text style={styles.contentText}>{item.content_vi || item.content}</Text>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  markAllBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: theme.colors.card,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tabChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  tabChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  tabChipTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    gap: 10,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    gap: 6,
  },
  cardUnread: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  catBadge: {
    backgroundColor: theme.colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  dateText: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    flex: 1,
    textAlign: 'right',
    marginRight: 6,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.primary,
  },
  titleText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  contentText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 16,
  },
  emptyDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
})
