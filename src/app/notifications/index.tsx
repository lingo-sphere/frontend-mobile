// Màn hình Trung tâm thông báo hệ thống hiển thị nhắc nhở học tập và ưu đãi
import { useState, useEffect, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ScrollView,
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
  GraduationCap,
  FileText,
  Sparkles,
  Layers,
  CreditCard,
  Shield,
  Tag,
  User,
  ChevronRight,
  Clock,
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
      { key: 'AI', label: t('notifications.catAi'), cat: 'AI' as NotificationCategory },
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

    const rawUrl = (item.action_url || '').trim()
    if (item.notification_type === 'PRACTICE_REVIEW_RESOLVED' && item.source_id) {
      const screen = item.data?.skill === 'SPEAKING' ? 'speaking-result' : 'writing-result'
      router.push(`/practice/${screen}?submission_id=${encodeURIComponent(item.source_id)}` as import('expo-router').Href)
      return
    }
    let cleanUrl = rawUrl
    if (cleanUrl.startsWith('undefined')) {
      cleanUrl = cleanUrl.replace(/^undefined/, '')
    }
    if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
      const match = cleanUrl.match(/https?:\/\/[^\/]+(\/.*)?/)
      cleanUrl = match?.[1] || ''
    }

    if (cleanUrl.includes('/course/')) {
      const courseMatch = cleanUrl.match(/\/course\/([a-zA-Z0-9_-]+)/)
      if (courseMatch?.[1]) {
        router.push(`/course/${courseMatch[1]}` as `/course/${string}`)
        return
      }
    }

    if (cleanUrl === '/courses' || cleanUrl.startsWith('/courses/')) {
      router.push('/(tabs)/courses')
      return
    }

    if (cleanUrl.startsWith('/toeic') || cleanUrl.startsWith('/exams')) {
      router.push('/toeic')
      return
    }

    if (cleanUrl.startsWith('/vocabulary')) {
      if (cleanUrl.includes('notebook')) {
        router.push('/vocabulary/notebook')
      } else if (cleanUrl.includes('review')) {
        router.push('/vocabulary/srs-review')
      } else {
        router.push('/(tabs)/vocabulary')
      }
      return
    }

    if (
      cleanUrl.startsWith('/practice') ||
      cleanUrl.startsWith('/reading') ||
      cleanUrl.startsWith('/grammar')
    ) {
      if (cleanUrl.startsWith('/practice/grammar') || cleanUrl.startsWith('/grammar')) {
        router.push('/practice/grammar')
      } else if (cleanUrl.startsWith('/practice/listening') || cleanUrl.startsWith('/listening')) {
        router.push('/practice/listening')
      } else if (cleanUrl.startsWith('/practice/writing') || cleanUrl.startsWith('/writing')) {
        router.push('/practice/writing')
      } else {
        router.push('/(tabs)/practice')
      }
      return
    }

    if (cleanUrl.startsWith('/cart')) {
      router.push('/cart')
      return
    }

    if (cleanUrl.startsWith('/ai')) {
      router.push('/ai/chat')
      return
    }

    if (
      item.source_id &&
      (item.notification_category === 'COURSE' || item.source_service === 'COURSE')
    ) {
      router.push(`/course/${item.source_id}` as `/course/${string}`)
      return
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

  const getCategoryMeta = (category: NotificationCategory) => {
    switch (category) {
      case 'COURSE':
        return {
          icon: GraduationCap,
          iconColor: '#059669',
          iconBg: 'bg-emerald-500/10 border-emerald-500/20',
          badgeBg: 'bg-emerald-50 border-emerald-200',
          badgeText: 'text-emerald-700',
        }
      case 'EXAM':
        return {
          icon: FileText,
          iconColor: '#0284c7',
          iconBg: 'bg-sky-500/10 border-sky-500/20',
          badgeBg: 'bg-sky-50 border-sky-200',
          badgeText: 'text-sky-700',
        }
      case 'AI':
        return {
          icon: Sparkles,
          iconColor: '#9333ea',
          iconBg: 'bg-purple-500/10 border-purple-500/20',
          badgeBg: 'bg-purple-50 border-purple-200',
          badgeText: 'text-purple-700',
        }
      case 'VOCABULARY':
        return {
          icon: Layers,
          iconColor: '#ea580c',
          iconBg: 'bg-orange-500/10 border-orange-500/20',
          badgeBg: 'bg-orange-50 border-orange-200',
          badgeText: 'text-orange-700',
        }
      case 'SUBSCRIPTION':
        return {
          icon: CreditCard,
          iconColor: '#ca8a04',
          iconBg: 'bg-amber-500/10 border-amber-500/20',
          badgeBg: 'bg-amber-50 border-amber-200',
          badgeText: 'text-amber-800',
        }
      case 'AUTH':
        return {
          icon: Shield,
          iconColor: '#e11d48',
          iconBg: 'bg-rose-500/10 border-rose-500/20',
          badgeBg: 'bg-rose-50 border-rose-200',
          badgeText: 'text-rose-700',
        }
      case 'MARKETING':
        return {
          icon: Tag,
          iconColor: '#d97706',
          iconBg: 'bg-amber-500/10 border-amber-500/20',
          badgeBg: 'bg-amber-50 border-amber-200',
          badgeText: 'text-amber-700',
        }
      case 'USER':
        return {
          icon: User,
          iconColor: '#475569',
          iconBg: 'bg-slate-500/10 border-slate-500/20',
          badgeBg: 'bg-slate-100 border-slate-200',
          badgeText: 'text-slate-700',
        }
      case 'SYSTEM':
      default:
        return {
          icon: Bell,
          iconColor: '#d97706',
          iconBg: 'bg-amber-500/10 border-amber-500/20',
          badgeBg: 'bg-amber-50 border-amber-200',
          badgeText: 'text-amber-700',
        }
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-slate-100 bg-surface shadow-xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl items-center justify-center bg-surfaceSubtle border border-slate-200/70"
          activeOpacity={0.7}
        >
          <ArrowLeft size={19} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 ml-3.5">
          <Text className="text-lg font-black text-slate-900 tracking-tight">{t('notifications.title')}</Text>
          <View className="flex-row items-center gap-1.5 mt-0.5">
            {unreadCount > 0 && <View className="w-2 h-2 rounded-full bg-emerald-500" />}
            <Text className="text-xs font-bold text-slate-500">
              {unreadCount > 0
                ? t('notifications.newNotificationsCount', { count: unreadCount })
                : t('notifications.emptyDesc')}
            </Text>
          </View>
        </View>

        {unreadCount > 0 ? (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            className="w-10 h-10 rounded-2xl bg-emerald-50 border border-emerald-200 items-center justify-center shadow-xs"
            activeOpacity={0.7}
            accessibilityLabel={t('notifications.markAllRead')}
          >
            <CheckCheck size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        ) : (
          <View className="w-10" />
        )}
      </View>

      <View className="bg-surface border-b border-slate-100">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="px-4 py-3 gap-2"
        >
          {categoryTabs.map((tab) => {
            const isSelected = selectedTab === tab.key
            return (
              <TouchableOpacity
                key={tab.key}
                className={`px-4 py-2 rounded-2xl border transition-all flex-row items-center gap-1.5 ${
                  isSelected
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surface border-slate-200 shadow-xs'
                }`}
                onPress={() => setSelectedTab(tab.key)}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-xs font-black ${
                    isSelected ? 'text-white' : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </Text>
                {tab.key === 'UNREAD' && unreadCount > 0 && (
                  <View
                    className={`px-1.5 py-0.2 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-emerald-600'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-black ${
                        isSelected ? 'text-primary' : 'text-white'
                      }`}
                    >
                      {unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-bold text-slate-500">{t('notifications.loading')}</Text>
        </View>
      ) : filteredNotifications.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <View className="w-20 h-20 rounded-3xl bg-emerald-50 border border-emerald-200 items-center justify-center mb-4 shadow-xs">
            <Bell size={36} color={theme.colors.primary} />
          </View>
          <Text className="text-lg font-black text-slate-900">{t('notifications.emptyTitle')}</Text>
          <Text className="text-xs text-slate-500 text-center mt-2 leading-relaxed max-w-[280px]">
            {t('notifications.emptyDescSub')}
          </Text>
          <TouchableOpacity
            onPress={fetchNotifications}
            className="mt-6 bg-primary px-5 py-2.5 rounded-2xl shadow-xs"
            activeOpacity={0.8}
          >
            <Text className="text-xs font-black text-white">{t('dashboard.litUp')}</Text>
          </TouchableOpacity>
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
          contentContainerClassName="p-4 gap-3 pb-24"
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

            const meta = getCategoryMeta(item.notification_category)
            const IconComponent = meta.icon

            return (
              <TouchableOpacity
                className={`rounded-3xl p-4 border shadow-xs ${
                  !item.is_read
                    ? 'bg-emerald-50/20 border-emerald-200/90'
                    : 'bg-surface border-slate-100'
                }`}
                onPress={() => handleMarkAsRead(item)}
                activeOpacity={0.8}
              >
                <View className="flex-row items-start">
                  <View
                    className={`w-11 h-11 rounded-2xl items-center justify-center mr-3.5 border ${meta.iconBg}`}
                  >
                    <IconComponent size={21} color={meta.iconColor} />
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center justify-between mb-1.5">
                      <View className={`px-2.5 py-0.5 rounded-lg border ${meta.badgeBg}`}>
                        <Text className={`text-[10px] font-black uppercase ${meta.badgeText}`}>
                          {getLocalizedCategoryLabel(item.notification_category)}
                        </Text>
                      </View>
                      <View className="flex-row items-center gap-1.5">
                        <Clock size={11} color="#94a3b8" />
                        <Text className="text-[11px] font-bold text-slate-400">{formattedDate}</Text>
                        {!item.is_read && (
                          <View className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-100 ml-1" />
                        )}
                      </View>
                    </View>

                    <Text className="text-sm font-black text-slate-900 leading-snug mb-1" numberOfLines={2}>
                      {itemTitle}
                    </Text>
                    <Text className="text-xs text-slate-600 leading-relaxed" numberOfLines={3}>
                      {itemContent}
                    </Text>

                    {(item.action_url || item.source_id) && (
                      <View className="mt-2.5 pt-2 border-t border-slate-100 flex-row items-center justify-between">
                        <Text className="text-xs font-black text-primary">{t('notifications.viewDetails')}</Text>
                        <ChevronRight size={14} color={theme.colors.primary} />
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}
