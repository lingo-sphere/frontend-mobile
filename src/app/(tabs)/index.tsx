// Màn hình tổng quan trang chủ phong cách FinPay hiển thị chuỗi streak, trình độ và tiến độ học tập
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import {
  Flame,
  Award,
  Sparkles,
  BookOpen,
  Layers,
  ShieldCheck,
  ChevronRight,
  Crown,
  FileText,
  Bell,
  ShoppingCart,
  TrendingUp,
  Compass,
  FileEdit,
  Languages,
  MessageCircle,
  Play,
  CheckCircle2,
  ArrowRight,
  Star,
  Clock,
  Headphones,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery, useEnrolledCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { useLeaderboardQuery } from '@/features/leaderboard/hooks/use.leaderboard.query'
import { userService } from '@/features/user/services/user.service'
import { useTheme } from '@/contexts/theme.context'

export default function DashboardScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const { user, isAuthenticated, checkAuth } = useAuthStore()

  const { data: courses = [], isLoading: coursesLoading, refetch: refetchCourses } = useAllCoursesQuery({ limit: 4 })
  const { data: enrolledCourses = [], refetch: refetchEnrolled } = useEnrolledCoursesQuery(isAuthenticated)
  const { data: leaderboard = [], isLoading: lbLoading, refetch: refetchLb } = useLeaderboardQuery('weekly')

  const [refreshing, setRefreshing] = useState(false)
  const [freezeLoading, setFreezeLoading] = useState(false)
  const [freezeSuccess, setFreezeSuccess] = useState<string | null>(null)
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>({
    vocab: false,
    listening: false,
    quiz: false,
  })

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([checkAuth(), refetchCourses(), refetchEnrolled(), refetchLb()])
    setRefreshing(false)
  }

  const handleStreakFreeze = async () => {
    setFreezeLoading(true)
    try {
      await userService.useStreakFreeze()
      setFreezeSuccess(t('dashboard.freezeSuccess'))
      await checkAuth()
    } catch {
      setFreezeSuccess(t('dashboard.freezeFailed'))
    } finally {
      setFreezeLoading(false)
    }
  }

  const streakCount = user?.streak_count ?? 0
  const isPremium = Boolean(user?.is_premium)

  const continueCourseData = useMemo(() => {
    if (enrolledCourses && enrolledCourses.length > 0) {
      const enrollment = enrolledCourses[0]
      const courseObj = enrollment.course
      const courseId = enrollment.course_id || courseObj?._id || ''
      return {
        id: courseId,
        title: courseObj?.title || t('dashboard.studyContinue'),
        description: courseObj?.description || t('dashboard.continueCourseTitle'),
        progress: enrollment.progress_percent ?? 0,
      }
    }
    if (courses && courses.length > 0) {
      const course = courses[0]
      return {
        id: course._id,
        title: course.title,
        description: course.description || t('courses.screenSubtitle'),
        progress: 0,
      }
    }
    return null
  }, [enrolledCourses, courses, t])

  const completedGoalsCount = Object.values(completedTasks).filter(Boolean).length

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.primary }} edges={['top']}>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScrollView
          contentContainerStyle={{ paddingBottom: 130 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ffffff" colors={[colors.primary]} />
          }
        >
          <View style={{ backgroundColor: colors.primary, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 48 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}>
                <TouchableOpacity
                  onPress={() => router.push('/(tabs)/profile')}
                  activeOpacity={0.8}
                  style={{ marginRight: 12, position: 'relative' }}
                >
                  {user?.avatar_url ? (
                    <ExpoImage
                      source={{ uri: user.avatar_url }}
                      style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.85)' }}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: 'rgba(255, 255, 255, 0.2)',
                        borderWidth: 2,
                        borderColor: 'rgba(255, 255, 255, 0.85)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 18, fontWeight: '900', color: '#ffffff' }}>
                        {user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'L'}
                      </Text>
                    </View>
                  )}
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: '#10B981',
                      borderWidth: 2,
                      borderColor: colors.primary,
                    }}
                  />
                </TouchableOpacity>

                <View style={{ flex: 1 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      marginBottom: 4,
                      backgroundColor: 'rgba(255, 255, 255, 0.18)',
                      alignSelf: 'flex-start',
                      paddingHorizontal: 10,
                      paddingVertical: 3,
                      borderRadius: 9999,
                      borderWidth: 1,
                      borderColor: 'rgba(255, 255, 255, 0.25)',
                    }}
                  >
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' }} />
                    <Text style={{ fontSize: 10, fontWeight: '800', color: '#ffffff', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                      {t('dashboard.readyToLearn')}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 19, fontWeight: '900', color: '#ffffff', letterSpacing: -0.3 }} numberOfLines={1}>
                    {user?.full_name ? t('dashboard.greetingWithUser', { name: user.full_name }) : t('dashboard.greetingDefault')}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity
                  onPress={() => router.push('/community')}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.25)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.7}
                >
                  <MessageCircle size={19} color="#ffffff" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push('/notifications')}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.25)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                  activeOpacity={0.7}
                >
                  <Bell size={19} color="#ffffff" />
                  <View
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: '#FF3B5C',
                      borderWidth: 1.5,
                      borderColor: '#ffffff',
                    }}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => router.push(user ? '/cart' : '/(auth)/login')}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(255, 255, 255, 0.18)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.25)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  activeOpacity={0.7}
                >
                  <ShoppingCart size={19} color="#ffffff" />
                </TouchableOpacity>
                {isPremium && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#FBBF24',
                      paddingHorizontal: 8,
                      paddingVertical: 5,
                      borderRadius: 14,
                    }}
                  >
                    <Crown size={12} color="#78350F" />
                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#78350F', marginLeft: 4 }}>VIP</Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          <View style={{ paddingHorizontal: 20, marginTop: -32, marginBottom: 20 }}>
            <View style={{ position: 'relative' }}>
              <View
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 18,
                  right: 18,
                  height: 100,
                  backgroundColor: '#FF3B5C',
                  opacity: 0.75,
                  borderRadius: 24,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  top: 7,
                  left: 10,
                  right: 10,
                  height: 100,
                  backgroundColor: '#4F46E5',
                  opacity: 0.9,
                  borderRadius: 24,
                }}
              />

              <View
                style={{
                  backgroundColor: isDark ? '#1E1B4B' : '#0F172A',
                  borderRadius: 24,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : 'rgba(255, 255, 255, 0.15)',
                  elevation: 8,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.2,
                  shadowRadius: 16,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 12,
                        backgroundColor: 'rgba(255, 255, 255, 0.12)',
                        borderWidth: 1,
                        borderColor: 'rgba(255, 255, 255, 0.2)',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#93C5FD' }}>
                        TOEIC {user?.level || 'A1'}
                      </Text>
                    </View>
                    {user?.placement_test_score ? (
                      <View
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12,
                          backgroundColor: 'rgba(16, 185, 129, 0.2)',
                          borderWidth: 1,
                          borderColor: 'rgba(16, 185, 129, 0.4)',
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: '#34D399' }}>
                          {user.placement_test_score} PTS
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push('/leaderboard')}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#94A3B8' }}>{t('dashboard.viewAllLeaderboard')}</Text>
                    <ChevronRight size={14} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 18,
                        backgroundColor: 'rgba(249, 115, 22, 0.18)',
                        borderWidth: 1,
                        borderColor: 'rgba(249, 115, 22, 0.35)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Flame size={24} color="#FB923C" />
                    </View>
                    <View>
                      <Text style={{ fontSize: 24, fontWeight: '900', color: '#ffffff', letterSpacing: -0.5 }}>
                        {streakCount}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#FB923C' }}>
                        {t('dashboard.dayStreakTitle')}
                      </Text>
                    </View>
                  </View>

                  <View style={{ width: 1, height: 36, backgroundColor: 'rgba(255, 255, 255, 0.15)' }} />

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 18,
                        backgroundColor: 'rgba(43, 53, 206, 0.25)',
                        borderWidth: 1,
                        borderColor: 'rgba(99, 102, 241, 0.4)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Award size={24} color="#818CF8" />
                    </View>
                    <View>
                      <Text style={{ fontSize: 24, fontWeight: '900', color: '#ffffff', letterSpacing: -0.5 }}>
                        {user?.level || 'A1'}
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: '600', color: '#818CF8' }}>
                        {t('dashboard.levelTitle')}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>

          <View style={{ paddingHorizontal: 20 }}>
            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.2 }}>
                {t('dashboard.quickUtilitiesTitle')}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 20 }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  paddingVertical: 14,
                  paddingHorizontal: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/progress')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(16, 185, 129, 0.2)',
                  }}
                >
                  <TrendingUp size={20} color="#10B981" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                  {t('nav.progress')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  paddingVertical: 14,
                  paddingHorizontal: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/roadmap')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                    backgroundColor: 'rgba(43, 53, 206, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(43, 53, 206, 0.2)',
                  }}
                >
                  <Compass size={20} color={colors.primary} />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                  {t('dashboard.roadmap')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  paddingVertical: 14,
                  paddingHorizontal: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/notes')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(245, 158, 11, 0.2)',
                  }}
                >
                  <FileEdit size={20} color="#F59E0B" />
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                  {t('dashboard.notes')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  flex: 1,
                  alignItems: 'center',
                  backgroundColor: colors.surface,
                  paddingVertical: 14,
                  paddingHorizontal: 8,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/ai/translate')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 16,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 8,
                    backgroundColor: 'rgba(139, 92, 246, 0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(139, 92, 246, 0.2)',
                    position: 'relative',
                  }}
                >
                  <Languages size={20} color="#8B5CF6" />
                  <View
                    style={{
                      position: 'absolute',
                      top: -3,
                      right: -3,
                      backgroundColor: '#8B5CF6',
                      paddingHorizontal: 4,
                      paddingVertical: 1,
                      borderRadius: 9999,
                    }}
                  >
                    <Text style={{ fontSize: 7, fontWeight: '900', color: '#ffffff' }}>AI</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                  {t('dashboard.aiTranslate')}
                </Text>
              </TouchableOpacity>
            </View>

            <View
              style={{
                backgroundColor: isDark ? 'rgba(56, 189, 248, 0.1)' : '#F0F9FF',
                borderRadius: 20,
                padding: 16,
                marginBottom: 20,
                borderWidth: 1,
                borderColor: isDark ? 'rgba(56, 189, 248, 0.25)' : '#BAE6FD',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 12 }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: '#ffffff',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: 12,
                    borderWidth: 1,
                    borderColor: '#BAE6FD',
                  }}
                >
                  <ShieldCheck size={22} color="#0284C7" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: '#0369A1' }}>
                    {t('dashboard.streakFreezeTitle')}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#0284C7', marginTop: 2 }}>
                    {t('dashboard.streakFreezeDesc')}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={{
                  backgroundColor: '#ffffff',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#7DD3FC',
                }}
                onPress={handleStreakFreeze}
                disabled={freezeLoading}
                activeOpacity={0.8}
              >
                {freezeLoading ? (
                  <ActivityIndicator size="small" color="#0284C7" />
                ) : (
                  <Text style={{ fontSize: 12, fontWeight: '900', color: '#0369A1' }}>{t('dashboard.freezeButton')}</Text>
                )}
              </TouchableOpacity>
            </View>

            {freezeSuccess && (
              <View
                style={{
                  backgroundColor: colors.successSoft,
                  borderWidth: 1,
                  borderColor: colors.success,
                  borderRadius: 16,
                  padding: 12,
                  marginBottom: 20,
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.success, textAlign: 'center' }}>
                  {freezeSuccess}
                </Text>
              </View>
            )}

            {!user?.placement_test_score && (
              <TouchableOpacity
                style={{
                  backgroundColor: isDark ? '#1E1B4B' : '#0F172A',
                  borderRadius: 24,
                  padding: 20,
                  marginBottom: 20,
                  borderWidth: 1,
                  borderColor: 'rgba(99, 102, 241, 0.4)',
                }}
                onPress={() => router.push('/placement-test' as never)}
                activeOpacity={0.9}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: 'rgba(99, 102, 241, 0.2)',
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 9999,
                      borderWidth: 1,
                      borderColor: 'rgba(99, 102, 241, 0.35)',
                    }}
                  >
                    <Sparkles size={12} color="#A5B4FC" />
                    <Text style={{ fontSize: 10, fontWeight: '900', color: '#C7D2FE', letterSpacing: 0.5, textTransform: 'uppercase' }}>
                      {t('dashboard.diagnosticBadge')}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} color="#94A3B8" />
                    <Text style={{ fontSize: 12, fontWeight: '500', color: '#CBD5E1' }}>{t('dashboard.diagnosticTime')}</Text>
                  </View>
                </View>
                <Text style={{ fontSize: 17, fontWeight: '900', color: '#ffffff', marginBottom: 6, lineHeight: 22 }}>
                  {t('dashboard.diagnosticTitle')}
                </Text>
                <Text style={{ fontSize: 12, color: '#94A3B8', lineHeight: 18, marginBottom: 14 }}>
                  {t('dashboard.diagnosticDesc')}
                </Text>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 12,
                    borderTopWidth: 1,
                    borderTopColor: 'rgba(255, 255, 255, 0.12)',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#818CF8' }}>
                    {t('dashboard.diagnosticSub')}
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: colors.primary,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 12,
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#ffffff' }}>{t('dashboard.startDiagnostic')}</Text>
                    <ArrowRight size={14} color="#ffffff" />
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {continueCourseData && (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 24,
                  padding: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  marginBottom: 20,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 12,
                        backgroundColor: colors.primarySoft,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Play size={14} color={colors.primary} />
                    </View>
                    <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      {t('dashboard.continueCourseTitle')}
                    </Text>
                  </View>
                  <View
                    style={{
                      backgroundColor: colors.primarySoft,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 9999,
                      borderWidth: 1,
                      borderColor: 'rgba(43, 53, 206, 0.15)',
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '900', color: colors.primary }}>
                      {t('dashboard.percentCompleted', { percent: continueCourseData.progress })}
                    </Text>
                  </View>
                </View>

                <Text style={{ fontSize: 16, fontWeight: '900', color: colors.textPrimary, marginBottom: 4, lineHeight: 22 }} numberOfLines={2}>
                  {continueCourseData.title}
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 14, lineHeight: 18 }} numberOfLines={2}>
                  {continueCourseData.description}
                </Text>

                <View style={{ width: '100%', height: 8, borderRadius: 9999, backgroundColor: colors.surfaceSubtle, overflow: 'hidden', marginBottom: 16 }}>
                  <View
                    style={{
                      height: '100%',
                      backgroundColor: colors.primary,
                      borderRadius: 9999,
                      width: `${Math.max(continueCourseData.progress, 5)}%`,
                    }}
                  />
                </View>

                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    backgroundColor: colors.primary,
                    paddingVertical: 14,
                    borderRadius: 16,
                  }}
                  onPress={() => {
                    if (continueCourseData.id) {
                      router.push({ pathname: '/course/[courseId]', params: { courseId: continueCourseData.id } })
                    }
                  }}
                  activeOpacity={0.88}
                >
                  <Text style={{ fontSize: 14, fontWeight: '900', color: '#ffffff' }}>{t('dashboard.studyNow')}</Text>
                  <ArrowRight size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>
            )}

            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 24,
                padding: 20,
                borderWidth: 1,
                borderColor: colors.borderLight,
                marginBottom: 20,
                elevation: 2,
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: isDark ? 0.2 : 0.04,
                shadowRadius: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 12,
                      backgroundColor: 'rgba(16, 185, 129, 0.12)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={18} color="#10B981" />
                  </View>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary }}>
                    {t('dashboard.dailyTasksSub')}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 9999,
                    borderWidth: 1,
                    borderColor: 'rgba(16, 185, 129, 0.25)',
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: '900', color: '#059669' }}>
                    {t('dashboard.goalsCompleted', { count: completedGoalsCount, total: 3 })}
                  </Text>
                </View>
              </View>

              <View style={{ width: '100%', height: 6, borderRadius: 9999, backgroundColor: colors.surfaceSubtle, overflow: 'hidden', marginBottom: 14 }}>
                <View
                  style={{
                    height: '100%',
                    backgroundColor: '#10B981',
                    borderRadius: 9999,
                    width: `${(completedGoalsCount / 3) * 100}%`,
                  }}
                />
              </View>

              <View style={{ gap: 10 }}>
                {[
                  { key: 'vocab', title: t('dashboard.taskVocab'), time: t('dashboard.minutesUnit', { count: 10 }), icon: Layers, iconColor: '#F59E0B', iconBg: 'rgba(245, 158, 11, 0.12)' },
                  { key: 'listening', title: t('dashboard.taskListening'), time: t('dashboard.minutesUnit', { count: 15 }), icon: Headphones, iconColor: '#0284C7', iconBg: 'rgba(2, 132, 199, 0.12)' },
                  { key: 'quiz', title: t('dashboard.taskQuiz'), time: t('dashboard.minutesUnit', { count: 10 }), icon: FileText, iconColor: '#8B5CF6', iconBg: 'rgba(139, 92, 246, 0.12)' },
                ].map((task) => {
                  const isDone = completedTasks[task.key]
                  const TaskIcon = task.icon
                  return (
                    <View
                      key={task.key}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: 12,
                        borderRadius: 18,
                        backgroundColor: isDone ? 'rgba(16, 185, 129, 0.08)' : colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: isDone ? 'rgba(16, 185, 129, 0.25)' : colors.borderLight,
                      }}
                    >
                      <TouchableOpacity
                        style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}
                        onPress={() => setCompletedTasks((prev) => ({ ...prev, [task.key]: !prev[task.key] }))}
                        activeOpacity={0.7}
                      >
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: 11,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 10,
                            backgroundColor: isDone ? '#10B981' : colors.surface,
                            borderWidth: 1.5,
                            borderColor: isDone ? '#10B981' : colors.border,
                          }}
                        >
                          {isDone && <CheckCircle2 size={14} color="#ffffff" />}
                        </View>

                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 12,
                            backgroundColor: task.iconBg,
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginRight: 10,
                          }}
                        >
                          <TaskIcon size={16} color={task.iconColor} />
                        </View>

                        <View style={{ flex: 1 }}>
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '800',
                              color: isDone ? colors.textDisabled : colors.textPrimary,
                              textDecorationLine: isDone ? 'line-through' : 'none',
                            }}
                            numberOfLines={1}
                          >
                            {task.title}
                          </Text>
                          <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 2 }}>{task.time}</Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 6,
                          borderRadius: 10,
                          backgroundColor: isDone ? 'rgba(16, 185, 129, 0.15)' : colors.surface,
                          borderWidth: 1,
                          borderColor: isDone ? 'rgba(16, 185, 129, 0.3)' : colors.borderLight,
                        }}
                        onPress={() => {
                          if (task.key === 'vocab') {
                            router.push('/(tabs)/vocabulary')
                          } else if (task.key === 'listening') {
                            router.push('/toeic')
                          } else {
                            router.push('/(tabs)/practice')
                          }
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '800', color: isDone ? '#059669' : colors.primary }}>
                          {isDone ? '✓' : t('dashboard.doNow')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )
                })}
              </View>
            </View>

            <View style={{ marginBottom: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.2 }}>
                {t('dashboard.smartPracticeTitle')}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10, marginBottom: 20 }}>
              <TouchableOpacity
                style={{
                  width: '48%',
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/(tabs)/vocabulary')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(245, 158, 11, 0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  <Layers size={20} color="#F59E0B" />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>
                  {t('dashboard.vocabFlashcardTitle')}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }} numberOfLines={2}>
                  {t('dashboard.vocabFlashcardDesc')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  width: '48%',
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/(tabs)/courses')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(43, 53, 206, 0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  <BookOpen size={20} color={colors.primary} />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>
                  {t('dashboard.coursesCardTitle')}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }} numberOfLines={2}>
                  {t('dashboard.coursesCardDesc')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  width: '48%',
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/(tabs)/practice')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(139, 92, 246, 0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  <Sparkles size={20} color="#8B5CF6" />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>
                  {t('dashboard.aiSkillsTitle')}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }} numberOfLines={2}>
                  {t('dashboard.aiSkillsDesc')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={{
                  width: '48%',
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  padding: 16,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
                onPress={() => router.push('/toeic')}
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 16,
                    backgroundColor: 'rgba(2, 132, 199, 0.12)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                  }}
                >
                  <FileText size={20} color="#0284C7" />
                </View>
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>
                  {t('dashboard.toeicRoomTitle')}
                </Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, lineHeight: 16 }} numberOfLines={2}>
                  {t('dashboard.toeicRoomDesc')}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.2 }}>
                {t('dashboard.recommendedCourses')}
              </Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            {coursesLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : courses.length > 0 ? (
              courses.slice(0, 3).map((item) => (
                <TouchableOpacity
                  key={item._id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: colors.surface,
                    padding: 16,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: colors.borderLight,
                    marginBottom: 10,
                    elevation: 2,
                    shadowColor: '#000000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: isDark ? 0.2 : 0.04,
                    shadowRadius: 6,
                  }}
                  activeOpacity={0.7}
                  onPress={() => {
                    const cId = item._id
                    if (cId) {
                      router.push({
                        pathname: '/course/[courseId]',
                        params: { courseId: cId },
                      })
                    }
                  }}
                >
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <View
                        style={{
                          backgroundColor: colors.primarySoft,
                          paddingHorizontal: 10,
                          paddingVertical: 2,
                          borderRadius: 8,
                        }}
                      >
                        <Text style={{ fontSize: 10, fontWeight: '900', color: colors.primary }}>
                          {item.category || 'TOEIC'}
                        </Text>
                      </View>
                      {item.target_score ? (
                        <Text style={{ fontSize: 10, fontWeight: '800', color: '#10B981' }}>
                          {t('courses.targetScoreBadge', { score: item.target_score })}
                        </Text>
                      ) : null}
                    </View>
                    <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary, lineHeight: 20, marginBottom: 6 }} numberOfLines={2}>
                      {item.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        {t('courses.lessonsCount', { count: item.total_lessons })}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Star size={12} color="#F59E0B" fill="#F59E0B" />
                        <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textPrimary }}>
                          {item.rating_avg || 5}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        {t('dashboard.studentsCount', { count: item.students_count || 0 })}
                      </Text>
                    </View>
                  </View>
                  <ChevronRight size={18} color={colors.textDisabled} />
                </TouchableOpacity>
              ))
            ) : (
              <Text style={{ fontSize: 12, color: colors.textDisabled, textAlign: 'center', marginVertical: 12 }}>
                {t('dashboard.noCourses')}
              </Text>
            )}

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '900', color: colors.textPrimary, letterSpacing: -0.2 }}>
                {t('dashboard.weeklyLeaderboardTitle')}
              </Text>
              <TouchableOpacity onPress={() => router.push('/leaderboard')}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: colors.primary }}>{t('common.viewAll')}</Text>
              </TouchableOpacity>
            </View>

            {lbLoading ? (
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 20 }} />
            ) : leaderboard.length > 0 ? (
              <View
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                  padding: 8,
                  marginBottom: 16,
                  elevation: 2,
                  shadowColor: '#000000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: isDark ? 0.2 : 0.04,
                  shadowRadius: 6,
                }}
              >
                {leaderboard.slice(0, 3).map((entry, idx) => (
                  <TouchableOpacity
                    key={entry.user_id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 14,
                      borderTopWidth: idx !== 0 ? 1 : 0,
                      borderTopColor: colors.borderLight,
                    }}
                    activeOpacity={0.8}
                    onPress={() => router.push('/leaderboard')}
                  >
                    <View
                      style={{
                        width: 28,
                        height: 28,
                        borderRadius: 10,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 12,
                        backgroundColor:
                          idx === 0
                            ? 'rgba(245, 158, 11, 0.2)'
                            : idx === 1
                              ? colors.surfaceSubtle
                              : idx === 2
                                ? 'rgba(249, 115, 22, 0.2)'
                                : colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor:
                          idx === 0
                            ? '#F59E0B'
                            : idx === 1
                              ? colors.border
                              : idx === 2
                                ? '#FB923C'
                                : 'transparent',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '900',
                          color:
                            idx === 0
                              ? '#B45309'
                              : idx === 1
                                ? colors.textPrimary
                                : idx === 2
                                  ? '#C2410C'
                                  : colors.textSecondary,
                        }}
                      >
                        {idx + 1}
                      </Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 13, fontWeight: '800', color: colors.textPrimary }} numberOfLines={1}>
                      {entry.full_name}
                    </Text>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        backgroundColor: 'rgba(249, 115, 22, 0.1)',
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 9999,
                        borderWidth: 1,
                        borderColor: 'rgba(249, 115, 22, 0.25)',
                      }}
                    >
                      <Flame size={12} color="#EA580C" />
                      <Text style={{ fontSize: 11, fontWeight: '800', color: '#EA580C' }}>
                        {entry.current_streak ?? entry.streak_days ?? 1} {t('common.streakDays')}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: colors.textDisabled, textAlign: 'center', marginVertical: 12 }}>
                {t('dashboard.noLeaderboardData')}
              </Text>
            )}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}
