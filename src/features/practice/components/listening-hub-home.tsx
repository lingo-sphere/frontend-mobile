/**
 * @file listening-hub-home.tsx
 * @description Listening Hub Portal & Dashboard luyện nghe TOEIC 6 phân hệ trên Mobile
 */

import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import {
  Headphones,
  TrendingUp,
  Clock,
  Camera,
  MessageSquare,
  Users,
  Mic,
  PenTool,
  Grid,
  ChevronRight,
  Flame,
  Play,
  AlertCircle,
  Timer,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { ListeningTabType } from '@/features/practice/types/listening-practice'

interface ListeningHubHomeProps {
  onSelectTab: (tab: ListeningTabType) => void
  onStartSession?: (minutes: number) => void
}

export function ListeningHubHome({
  onSelectTab,
  onStartSession,
}: ListeningHubHomeProps) {
  const listeningModules = [
    {
      id: 'PART_1' as ListeningTabType,
      title: 'Part 1: Mô tả hình ảnh',
      titleEn: 'Photographs',
      desc: 'Nghe 4 phát biểu (A, B, C, D) và chọn câu mô tả bức tranh chính xác nhất.',
      icon: Camera,
      badge: 'TOEIC',
      badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
      iconBg: 'bg-blue-500/10',
      iconColor: '#2563eb',
    },
    {
      id: 'PART_2' as ListeningTabType,
      title: 'Part 2: Hỏi & Đáp',
      titleEn: 'Question & Response',
      desc: 'Nghe 1 câu hỏi và chọn câu phản hồi hợp lý nhất trong 3 đáp án (A, B, C).',
      icon: MessageSquare,
      badge: 'TOEIC',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
      iconBg: 'bg-emerald-500/10',
      iconColor: '#10b981',
    },
    {
      id: 'PART_3' as ListeningTabType,
      title: 'Part 3: Hội thoại ngắn',
      titleEn: 'Conversations',
      desc: 'Nghe đoạn đối thoại 2-3 người và trả lời chùm 3 câu hỏi trắc nghiệm.',
      icon: Users,
      badge: 'TOEIC',
      badgeColor: 'bg-purple-500/10 text-purple-600 border-purple-500/20',
      iconBg: 'bg-purple-500/10',
      iconColor: '#9333ea',
    },
    {
      id: 'PART_4' as ListeningTabType,
      title: 'Part 4: Bài nói ngắn',
      titleEn: 'Short Talks',
      desc: 'Nghe bài nói độc thoại (thông báo, bài phát biểu) và trả lời 3 câu hỏi.',
      icon: Mic,
      badge: 'TOEIC',
      badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
      iconBg: 'bg-amber-500/10',
      iconColor: '#d97706',
    },
    {
      id: 'DICTATION' as ListeningTabType,
      title: 'Nghe chép chính tả',
      titleEn: 'Dictation Practice',
      desc: 'Luyện nghe chép từng phân đoạn câu, tăng độ nhạy âm thanh và chính tả.',
      icon: PenTool,
      badge: 'Kỹ Năng',
      badgeColor: 'bg-rose-500/10 text-rose-600 border-rose-500/20',
      iconBg: 'bg-rose-500/10',
      iconColor: '#e11d48',
    },
    {
      id: 'TOPIC' as ListeningTabType,
      title: 'Luyện theo chủ đề',
      titleEn: 'Context & Topics',
      desc: 'Luyện nghe phản xạ theo ngữ cảnh thực tế (Sân bay, Nhà hàng, Công sở...).',
      icon: Grid,
      badge: 'Bối Cảnh',
      badgeColor: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20',
      iconBg: 'bg-indigo-500/10',
      iconColor: '#4f46e5',
    },
  ]

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-20"
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Welcome Card */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-1.5 bg-primary/10 px-3 py-1.5 rounded-full border border-primary/20">
            <Headphones size={14} color={theme.colors.primary} />
            <Text className="text-xs font-black text-primary uppercase tracking-wider">
              Listening Master AI
            </Text>
          </View>
          <View className="flex-row items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
            <Flame size={13} color="#f59e0b" />
            <Text className="text-[11px] font-bold text-amber-600">Streak 5 ngày</Text>
          </View>
        </View>

        <Text className="text-xl font-black text-textPrimary leading-7 mb-1.5">
          Trung Tâm Luyện Nghe TOEIC
        </Text>
        <Text className="text-xs text-textSecondary leading-5 mb-4">
          Luyện toàn diện 4 Part TOEIC Listening chuẩn quốc tế, nghe chép chính tả phân đoạn và phản xạ bối cảnh giao tiếp.
        </Text>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-primary py-3.5 px-5 rounded-2xl shadow-sm gap-2"
          onPress={() => onSelectTab('PART_1')}
          activeOpacity={0.85}
        >
          <Play size={16} color="#ffffff" fill="#ffffff" />
          <Text className="text-xs font-black text-primaryForeground">
            Bắt đầu luyện Part 1 (Tranh ảnh)
          </Text>
          <ChevronRight size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* 4 KPIs Cards */}
      <View className="grid grid-cols-2 gap-3 mb-4">
        <View className="flex-row gap-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-primary/10 items-center justify-center mb-2">
              <Headphones size={16} color={theme.colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary">28</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">Bài nghe đã xong</Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-emerald-500/10 items-center justify-center mb-2">
              <TrendingUp size={16} color="#10b981" />
            </View>
            <Text className="text-2xl font-black text-emerald-600">82.5%</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">Độ chính xác TB</Text>
          </View>
        </View>

        <View className="flex-row gap-3 mt-3">
          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-amber-500/10 items-center justify-center mb-2">
              <Clock size={16} color="#f59e0b" />
            </View>
            <Text className="text-2xl font-black text-textPrimary">45m</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">Thời gian nghe</Text>
          </View>

          <View className="flex-1 bg-surface p-3.5 rounded-2xl border border-border/70 shadow-xs">
            <View className="w-8 h-8 rounded-xl bg-rose-500/10 items-center justify-center mb-2">
              <AlertCircle size={16} color="#f43f5e" />
            </View>
            <Text className="text-base font-black text-rose-600" numberOfLines={1}>Part 3</Text>
            <Text className="text-[11px] font-semibold text-textTertiary mt-0.5">Cần chú ý nhất</Text>
          </View>
        </View>
      </View>

      {/* Phiên luyện nghe bấm giờ theo Preset (Timed Presets) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center gap-1.5">
            <Timer size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">Phiên Luyện Nghe Bấm Giờ</Text>
          </View>
          <View className="bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
            <Text className="text-[10px] font-bold text-primary">Phòng Thi Thật</Text>
          </View>
        </View>
        <Text className="text-xs text-textSecondary leading-5 mb-3.5">
          Chọn thời gian bạn có sẵn, hệ thống sẽ tự động ghép các bài tập phù hợp và kích hoạt đồng hồ đếm ngược.
        </Text>

        <View className="flex-row gap-2.5">
          {[
            { mins: 10, label: '10 Phút', sub: 'Khởi động' },
            { mins: 20, label: '20 Phút', sub: 'Tiêu chuẩn' },
            { mins: 30, label: '30 Phút', sub: 'Thực chiến' },
          ].map((preset) => (
            <TouchableOpacity
              key={preset.mins}
              className="flex-1 bg-surfaceSubtle py-3 px-2 rounded-2xl border border-border/70 items-center"
              onPress={() => onStartSession?.(preset.mins)}
              activeOpacity={0.8}
            >
              <Text className="text-sm font-black text-primary">{preset.label}</Text>
              <Text className="text-[10px] font-semibold text-textTertiary mt-0.5">{preset.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Lưới 6 Phân Hệ Luyện Nghe */}
      <Text className="text-sm font-black text-textPrimary mb-3 px-1">
        6 Phân Hệ Luyện Nghe TOEIC & Kỹ Năng
      </Text>

      <View className="gap-3">
        {listeningModules.map((item) => {
          const IconComp = item.icon
          return (
            <TouchableOpacity
              key={item.id}
              className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs flex-row items-center justify-between"
              onPress={() => onSelectTab(item.id)}
              activeOpacity={0.8}
            >
              <View className="flex-row items-start gap-3.5 flex-1 mr-3">
                <View className={`w-12 h-12 rounded-2xl ${item.iconBg} items-center justify-center shrink-0`}>
                  <IconComp size={22} color={item.iconColor} />
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center gap-2 mb-1">
                    <Text className="text-xs font-black text-textPrimary leading-5">
                      {item.title}
                    </Text>
                    <View className={`px-1.5 py-0.5 rounded-md border ${item.badgeColor}`}>
                      <Text className="text-[9px] font-extrabold">{item.badge}</Text>
                    </View>
                  </View>
                  <Text className="text-[11px] text-textSecondary leading-4" numberOfLines={2}>
                    {item.desc}
                  </Text>
                </View>
              </View>

              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          )
        })}
      </View>
    </ScrollView>
  )
}

