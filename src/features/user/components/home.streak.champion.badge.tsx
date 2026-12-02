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
import { Crown, Flame, Trophy, X } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import type { LeaderboardEntry } from '@/features/user/schemas/user.schema'
import { resolveMediaUrl } from '@/lib/media.utils'

export interface HomeStreakChampionBadgeProps {
  champion: LeaderboardEntry | null
  leaders: LeaderboardEntry[]
  currentUserId?: string
  cardBackgroundColor: string
}

function getInitial(name?: string | null): string {
  const clean = (name || '').trim()
  return clean ? clean.charAt(0).toUpperCase() : 'L'
}

export function HomeStreakChampionBadge({
  champion,
  leaders,
  currentUserId,
  cardBackgroundColor,
}: HomeStreakChampionBadgeProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'

  const [modalVisible, setModalVisible] = useState(false)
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
  const topFive = leaders.slice(0, 5)

  return (
    <>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginHorizontal: 6,
        }}
      >
        <View
          style={{
            width: 1,
            height: 44,
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            marginRight: 10,
          }}
        />

        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          activeOpacity={0.85}
          style={{ alignItems: 'center', width: 92 }}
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
              fontSize: 8.5,
              fontWeight: '900',
              color: '#FDE68A',
              letterSpacing: 0.5,
              textTransform: 'uppercase',
              marginTop: 2,
            }}
            numberOfLines={1}
          >
            {isVi ? 'Top 1 chuỗi' : 'Top Streak'}
          </Text>
          <Text
            style={{
              fontSize: 10,
              fontWeight: '700',
              color: 'rgba(255, 255, 255, 0.88)',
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
            height: 44,
            backgroundColor: 'rgba(255, 255, 255, 0.12)',
            marginLeft: 10,
          }}
        />
      </View>

      <Modal
        visible={modalVisible}
        transparent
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
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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
                  }}
                >
                  <Trophy size={18} color="#FBBF24" />
                </View>
                <View>
                  <Text style={{ fontSize: 16, fontWeight: '900', color: '#ffffff' }}>
                    {isVi ? 'Bảng Vàng Chuỗi Ngày Học' : 'Streak Champions'}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 1 }}>
                    {isVi
                      ? 'Những học viên duy trì chuỗi dài nhất hệ thống'
                      : 'Learners with the longest active streaks'}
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
                }}
              >
                <X size={16} color="#E2E8F0" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {topFive.map((entry, idx) => {
                const uri = resolveMediaUrl(entry.avatar_url)
                const streak = entry.current_streak ?? entry.streak_days ?? 0
                const isMe = Boolean(currentUserId && entry.user_id === currentUserId)
                const isFirst = idx === 0
                const rankColor =
                  idx === 0 ? '#FBBF24' : idx === 1 ? '#CBD5E1' : idx === 2 ? '#FB923C' : '#64748B'

                return (
                  <View
                    key={entry.user_id || String(idx)}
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
                      <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>
                        Lv.{entry.level ?? 1} • {entry.xp} XP
                      </Text>
                    </View>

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
                  </View>
                )
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  )
}
