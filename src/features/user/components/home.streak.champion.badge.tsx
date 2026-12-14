// Huy hiệu trung tâm hiển thị avatar học viên giữ chuỗi streak dài nhất hệ thống kèm bảng vàng Top 5 trên trang chủ di động
import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, Modal, ScrollView } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import { Image as ExpoImage } from 'expo-image'
import { Clock, Crown, Flame, Trophy, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import type { LeaderboardEntry } from '@/features/user/schemas/user.schema'
import { resolveMediaUrl } from '@/lib/media.utils'

type LeaderboardTab = 'streak' | 'study_time'

export interface HomeStreakChampionBadgeProps {
  champion: LeaderboardEntry | null
  leaders: LeaderboardEntry[]
  studyTimeLeaders?: LeaderboardEntry[]
  currentUserId?: string
  cardBackgroundColor: string
}

function getInitial(name?: string | null): string {
  const clean = (name || '').trim()
  return clean ? clean.charAt(0).toUpperCase() : 'L'
}

function formatStudyMinutes(totalMinutes: number, isVi: boolean): string {
  const mins = Math.max(0, Math.round(totalMinutes || 0))
  const hours = Math.floor(mins / 60)
  const rem = mins % 60
  if (hours <= 0) {
    return isVi ? `${mins} phút` : `${mins}m`
  }
  if (rem === 0) {
    return isVi ? `${hours} giờ` : `${hours}h`
  }
  return isVi ? `${hours}g ${rem}p` : `${hours}h ${rem}m`
}

function getCurrentMonthLabel(isVi: boolean, monthKey?: string): string {
  if (monthKey && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [year, month] = monthKey.split('-')
    return isVi ? `Tháng ${Number(month)}/${year}` : `${month}/${year}`
  }
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()
  return isVi ? `Tháng ${month}/${year}` : `${String(month).padStart(2, '0')}/${year}`
}

export function HomeStreakChampionBadge({
  champion,
  leaders,
  studyTimeLeaders = [],
  currentUserId,
  cardBackgroundColor,
}: HomeStreakChampionBadgeProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')

  const [modalVisible, setModalVisible] = useState(false)
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('streak')
  const [failedUris, setFailedUris] = useState<Record<string, boolean>>({})
  const pulse = useSharedValue(0)

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    )
  }, [pulse])

  const haloAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.12 }],
    opacity: 0.35 + pulse.value * 0.37,
  }))

  if (!champion) {
    return (
      <View
        style={{
          width: 1,
          height: 36,
          backgroundColor: 'rgba(255, 255, 255, 0.15)',
        }}
      />
    )
  }

  const championAvatarUri = resolveMediaUrl(champion.avatar_url)
  const championStreak = champion.current_streak ?? champion.streak_days ?? 0
  const isCurrentUserChampion = Boolean(currentUserId && champion.user_id === currentUserId)
  const studyTimeChampion = studyTimeLeaders[0] ?? null
  const studyTimeChampionAvatarUri = studyTimeChampion
    ? resolveMediaUrl(studyTimeChampion.avatar_url)
    : ''
  const studyTimeChampionMinutes = studyTimeChampion?.study_minutes ?? 0
  const isCurrentUserStudyChampion = Boolean(
    currentUserId && studyTimeChampion && studyTimeChampion.user_id === currentUserId,
  )
  const topEntries = (activeTab === 'streak' ? leaders : studyTimeLeaders).slice(0, 10)
  const monthLabel = getCurrentMonthLabel(isVi, studyTimeLeaders[0]?.month_key)

  const openModalOnTab = (tab: LeaderboardTab) => {
    setActiveTab(tab)
    setModalVisible(true)
  }

  return (
    <>
      <View
        style={{
          flex: 2,
          flexDirection: 'row',
          alignItems: 'center',
        }}
      >
        <View
          style={{
            width: 1,
            height: 48,
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
          }}
        />

        <TouchableOpacity
          onPress={() => openModalOnTab('streak')}
          activeOpacity={0.85}
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 4,
          }}
        >
          <View style={{ position: 'relative', alignItems: 'center', justifyContent: 'center', paddingTop: 10, paddingBottom: 8 }}>
            <Animated.View
              style={[
                {
                  position: 'absolute',
                  top: 6,
                  width: 62,
                  height: 62,
                  borderRadius: 31,
                  backgroundColor: 'rgba(251, 191, 36, 0.24)',
                },
                haloAnimatedStyle,
              ]}
            />

            <View
              style={{
                position: 'absolute',
                top: -2,
                zIndex: 10,
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: '#FBBF24',
                borderWidth: 2,
                borderColor: cardBackgroundColor,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.45,
                shadowRadius: 4,
                elevation: 4,
              }}
            >
              <Crown size={11} color="#78350F" fill="#78350F" strokeWidth={2.2} />
            </View>

            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                padding: 2.5,
                backgroundColor: '#FBBF24',
                shadowColor: '#F59E0B',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.4,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: 24.5,
                  padding: 1.5,
                  backgroundColor: cardBackgroundColor,
                  overflow: 'hidden',
                }}
              >
                {championAvatarUri && !failedUris[championAvatarUri] ? (
                  <ExpoImage
                    source={{ uri: championAvatarUri }}
                    style={{ width: '100%', height: '100%', borderRadius: 23 }}
                    contentFit="cover"
                    onError={() =>
                      setFailedUris((prev) => ({ ...prev, [championAvatarUri]: true }))
                    }
                  />
                ) : (
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 23,
                      backgroundColor: '#B45309',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: 17, fontWeight: '900', color: '#FEF3C7' }}>
                      {getInitial(champion.full_name)}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View
              style={{
                position: 'absolute',
                bottom: 0,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
                backgroundColor: '#F59E0B',
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: cardBackgroundColor,
              }}
            >
              <Flame size={9} color="#78350F" fill="#78350F" />
              <Text style={{ fontSize: 9, fontWeight: '900', color: '#451A03' }}>
                {championStreak}
              </Text>
            </View>
          </View>

          <Text
            style={{
              fontSize: 9,
              fontWeight: '900',
              color: '#FDE68A',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              textAlign: 'center',
              marginTop: 3,
            }}
            numberOfLines={1}
          >
            {isVi ? 'Top 1 chuỗi' : 'Top Streak'}
          </Text>
          <Text
            style={{
              fontSize: 10.5,
              fontWeight: '700',
              color: 'rgba(255, 255, 255, 0.9)',
              textAlign: 'center',
              marginTop: 1,
            }}
            numberOfLines={1}
          >
            {isCurrentUserChampion
              ? isVi
                ? 'Bạn dẫn đầu'
                : 'You lead'
              : champion.full_name}
          </Text>
        </TouchableOpacity>

        <View
          style={{
            width: 1,
            height: 48,
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
          }}
        />

        <TouchableOpacity
          onPress={() => openModalOnTab('study_time')}
          activeOpacity={0.85}
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 4,
          }}
        >
          <View
            style={{
              position: 'relative',
              alignItems: 'center',
              justifyContent: 'center',
              paddingTop: 10,
              paddingBottom: 8,
            }}
          >
            <View
              style={{
                position: 'absolute',
                top: 6,
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: 'rgba(56, 189, 248, 0.16)',
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: -2,
                zIndex: 10,
                width: 22,
                height: 22,
                borderRadius: 11,
                backgroundColor: '#38BDF8',
                borderWidth: 2,
                borderColor: cardBackgroundColor,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#0284C7',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.4,
                shadowRadius: 4,
                elevation: 4,
              }}
            >
              <Clock size={11} color="#082F49" strokeWidth={2.4} />
            </View>

            <View
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                padding: 2.5,
                backgroundColor: studyTimeChampion ? '#38BDF8' : 'rgba(56, 189, 248, 0.35)',
                shadowColor: '#0284C7',
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.35,
                shadowRadius: 8,
                elevation: 5,
              }}
            >
              <View
                style={{
                  flex: 1,
                  borderRadius: 24.5,
                  padding: 1.5,
                  backgroundColor: cardBackgroundColor,
                  overflow: 'hidden',
                }}
              >
                {studyTimeChampion &&
                studyTimeChampionAvatarUri &&
                !failedUris[studyTimeChampionAvatarUri] ? (
                  <ExpoImage
                    source={{ uri: studyTimeChampionAvatarUri }}
                    style={{ width: '100%', height: '100%', borderRadius: 23 }}
                    contentFit="cover"
                    onError={() =>
                      setFailedUris((prev) => ({ ...prev, [studyTimeChampionAvatarUri]: true }))
                    }
                  />
                ) : (
                  <View
                    style={{
                      flex: 1,
                      borderRadius: 23,
                      backgroundColor: '#0369A1',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {studyTimeChampion ? (
                      <Text style={{ fontSize: 17, fontWeight: '900', color: '#E0F2FE' }}>
                        {getInitial(studyTimeChampion.full_name)}
                      </Text>
                    ) : (
                      <Clock size={20} color="#BAE6FD" />
                    )}
                  </View>
                )}
              </View>
            </View>

            <View
              style={{
                position: 'absolute',
                bottom: 0,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
                backgroundColor: '#0EA5E9',
                paddingHorizontal: 6,
                paddingVertical: 2,
                borderRadius: 999,
                borderWidth: 1.5,
                borderColor: cardBackgroundColor,
              }}
            >
              <Text style={{ fontSize: 8.5, fontWeight: '900', color: '#F0F9FF' }} numberOfLines={1}>
                {studyTimeChampion
                  ? formatStudyMinutes(studyTimeChampionMinutes, isVi)
                  : isVi
                    ? '0p'
                    : '0m'}
              </Text>
            </View>
          </View>

          <Text
            style={{
              fontSize: 9,
              fontWeight: '900',
              color: '#BAE6FD',
              letterSpacing: 0.4,
              textTransform: 'uppercase',
              textAlign: 'center',
              marginTop: 3,
            }}
            numberOfLines={1}
          >
            {isVi ? 'Top 1 tháng' : 'Top Month'}
          </Text>
          <Text
            style={{
              fontSize: 10.5,
              fontWeight: '700',
              color: 'rgba(255, 255, 255, 0.9)',
              textAlign: 'center',
              marginTop: 1,
            }}
            numberOfLines={1}
          >
            {studyTimeChampion
              ? isCurrentUserStudyChampion
                ? isVi
                  ? 'Bạn dẫn đầu'
                  : 'You lead'
                : studyTimeChampion.full_name
              : isVi
                ? 'Chưa có'
                : 'No data'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={modalVisible}
        transparent statusBarTranslucent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            justifyContent: 'flex-end',
          }}
        >
          <View
            style={{
              backgroundColor: '#0F172A',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              paddingHorizontal: 20,
              paddingTop: 18,
              paddingBottom: 32,
              borderTopWidth: 1,
              borderColor: 'rgba(251, 191, 36, 0.3)',
              maxHeight: '72%',
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 14,
                    backgroundColor: 'rgba(251, 191, 36, 0.16)',
                    borderWidth: 1,
                    borderColor: 'rgba(251, 191, 36, 0.4)',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Trophy size={18} color="#FBBF24" />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#ffffff' }} numberOfLines={1}>
                    {activeTab === 'streak'
                      ? isVi
                        ? 'Bảng Vàng Chuỗi Ngày Học'
                        : 'Streak Champions'
                      : isVi
                        ? 'Bảng Vàng Thời Gian Học'
                        : 'Monthly Study Time'}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 1 }} numberOfLines={1}>
                    {activeTab === 'streak'
                      ? isVi
                        ? 'Những học viên duy trì chuỗi dài nhất hệ thống'
                        : 'Learners with the longest active streaks'
                      : isVi
                        ? `${monthLabel} • Tự động làm mới đầu mỗi tháng`
                        : `${monthLabel} • Resets automatically every month`}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                activeOpacity={0.8}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <X size={16} color="#E2E8F0" />
              </TouchableOpacity>
            </View>

            <View
              style={{
                flexDirection: 'row',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                borderRadius: 16,
                padding: 4,
                gap: 6,
                marginBottom: 14,
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.08)',
              }}
            >
              <TouchableOpacity
                onPress={() => setActiveTab('streak')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: 12,
                  backgroundColor:
                    activeTab === 'streak' ? 'rgba(249, 115, 22, 0.22)' : 'transparent',
                  borderWidth: 1,
                  borderColor:
                    activeTab === 'streak' ? 'rgba(251, 146, 60, 0.45)' : 'transparent',
                }}
              >
                <Flame
                  size={14}
                  color={activeTab === 'streak' ? '#FB923C' : '#94A3B8'}
                  fill={activeTab === 'streak' ? '#FB923C' : 'transparent'}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: activeTab === 'streak' ? '#FDE68A' : '#94A3B8',
                  }}
                >
                  {isVi ? 'Chuỗi ngày học' : 'Streak'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('study_time')}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: 12,
                  backgroundColor:
                    activeTab === 'study_time' ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                  borderWidth: 1,
                  borderColor:
                    activeTab === 'study_time' ? 'rgba(56, 189, 248, 0.45)' : 'transparent',
                }}
              >
                <Clock
                  size={14}
                  color={activeTab === 'study_time' ? '#38BDF8' : '#94A3B8'}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    color: activeTab === 'study_time' ? '#BAE6FD' : '#94A3B8',
                  }}
                >
                  {isVi ? 'Thời gian học' : 'Study Time'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {topEntries.length === 0 ? (
                <View
                  style={{
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 28,
                    paddingHorizontal: 16,
                    borderRadius: 18,
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                    borderWidth: 1,
                    borderColor: 'rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <Clock size={24} color="#64748B" />
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#E2E8F0', marginTop: 10 }}>
                    {isVi ? 'Chưa có dữ liệu tháng này' : 'No study time recorded this month'}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#94A3B8', textAlign: 'center', marginTop: 4 }}>
                    {isVi
                      ? 'Hoàn thành bài học hoặc luyện tập hôm nay để lên bảng vàng tháng này!'
                      : 'Complete a lesson or practice session today to join this month’s board!'}
                  </Text>
                </View>
              ) : (
                topEntries.map((entry, idx) => {
                  const uri = resolveMediaUrl(entry.avatar_url)
                  const streak = entry.current_streak ?? entry.streak_days ?? 0
                  const studyMinutes = entry.study_minutes ?? 0
                  const isMe = Boolean(currentUserId && entry.user_id === currentUserId)
                  const isFirst = idx === 0
                  const rankColor =
                    idx === 0 ? '#FBBF24' : idx === 1 ? '#CBD5E1' : idx === 2 ? '#FB923C' : '#64748B'

                  return (
                    <View
                      key={`${activeTab}-${entry.user_id || String(idx)}`}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: 12,
                        borderRadius: 18,
                        backgroundColor: isFirst
                          ? 'rgba(251, 191, 36, 0.12)'
                          : 'rgba(255, 255, 255, 0.05)',
                        borderWidth: 1,
                        borderColor: isFirst
                          ? 'rgba(251, 191, 36, 0.4)'
                          : isMe
                            ? 'rgba(99, 102, 241, 0.5)'
                            : 'rgba(255, 255, 255, 0.08)',
                      }}
                    >
                      <View
                        style={{
                          width: 26,
                          alignItems: 'center',
                          marginRight: 10,
                        }}
                      >
                        {isFirst ? (
                          <Crown size={18} color="#FBBF24" fill="#FBBF24" />
                        ) : (
                          <Text style={{ fontSize: 13, fontWeight: '900', color: rankColor }}>
                            #{idx + 1}
                          </Text>
                        )}
                      </View>

                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 21,
                          borderWidth: 2,
                          borderColor: rankColor,
                          overflow: 'hidden',
                          marginRight: 12,
                          backgroundColor: '#1E293B',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {uri && !failedUris[uri] ? (
                          <ExpoImage
                            source={{ uri }}
                            style={{ width: '100%', height: '100%' }}
                            contentFit="cover"
                            onError={() => setFailedUris((prev) => ({ ...prev, [uri]: true }))}
                          />
                        ) : (
                          <Text style={{ fontSize: 15, fontWeight: '900', color: '#F8FAFC' }}>
                            {getInitial(entry.full_name)}
                          </Text>
                        )}
                      </View>

                      <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text
                            style={{ fontSize: 13, fontWeight: '800', color: '#ffffff', flexShrink: 1 }}
                            numberOfLines={1}
                          >
                            {entry.full_name}
                          </Text>
                          {isMe ? (
                            <View
                              style={{
                                paddingHorizontal: 6,
                                paddingVertical: 1.5,
                                borderRadius: 6,
                                backgroundColor: 'rgba(99, 102, 241, 0.3)',
                              }}
                            >
                              <Text style={{ fontSize: 9, fontWeight: '900', color: '#C7D2FE' }}>
                                {isVi ? 'Bạn' : 'You'}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>

                      {activeTab === 'streak' ? (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 12,
                            backgroundColor: isFirst
                              ? 'rgba(245, 158, 11, 0.25)'
                              : 'rgba(249, 115, 22, 0.16)',
                            borderWidth: 1,
                            borderColor: isFirst
                              ? 'rgba(251, 191, 36, 0.45)'
                              : 'rgba(249, 115, 22, 0.3)',
                          }}
                        >
                          <Flame size={13} color="#FB923C" fill="#FB923C" />
                          <Text style={{ fontSize: 12, fontWeight: '900', color: '#FDE68A' }}>
                            {streak} {isVi ? 'ngày' : 'd'}
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 4,
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 12,
                            backgroundColor: isFirst
                              ? 'rgba(245, 158, 11, 0.22)'
                              : 'rgba(56, 189, 248, 0.16)',
                            borderWidth: 1,
                            borderColor: isFirst
                              ? 'rgba(251, 191, 36, 0.45)'
                              : 'rgba(56, 189, 248, 0.35)',
                          }}
                        >
                          <Clock size={13} color={isFirst ? '#FBBF24' : '#38BDF8'} />
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: '900',
                              color: isFirst ? '#FDE68A' : '#BAE6FD',
                            }}
                          >
                            {formatStudyMinutes(studyMinutes, isVi)}
                          </Text>
                        </View>
                      )}
                    </View>
                  )
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
