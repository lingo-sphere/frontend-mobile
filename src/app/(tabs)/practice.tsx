// Màn hình trung tâm luyện tập 4 kỹ năng nghe nói đọc viết và tiện ích học tập cho ứng dụng di động
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  Headphones,
  Mic,
  PenTool,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  BookOpenCheck,
  Award,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'

const PRACTICE_MODULES = [
  {
    id: 'listening',
    title: 'Nghe chép chính tả (Dictation)',
    desc: 'Luyện tai nghe chi tiết từng câu, tua ngắt đoạn âm thanh chuẩn ETS',
    icon: Headphones,
    color: theme.colors.primary,
    bgColor: theme.colors.primarySoft,
    tag: 'Listening',
  },
  {
    id: 'speaking',
    title: 'Luyện Nói & Chấm phát âm AI',
    desc: 'Ghi âm câu nói, Gemini AI phân tích ngữ điệu và phát hiện từ phát âm sai',
    icon: Mic,
    color: theme.colors.ai,
    bgColor: theme.colors.aiSoft,
    tag: 'Speaking AI',
  },
  {
    id: 'writing',
    title: 'Luyện Viết câu & Đoạn văn',
    desc: 'Thực hành viết theo chủ đề gợi ý, nhận gợi ý sửa lỗi ngữ pháp tức thì',
    icon: PenTool,
    color: theme.colors.streak,
    bgColor: theme.colors.streakSoft,
    tag: 'Writing AI',
  },
  {
    id: 'journal',
    title: 'Nhật ký tiếng Anh hàng ngày',
    desc: 'Viết ngắn 3-5 câu mỗi ngày để duy trì thói quen tư duy bằng tiếng Anh',
    icon: BookMarked,
    color: theme.colors.success,
    bgColor: theme.colors.successSoft,
    tag: 'Daily Habit',
  },
  {
    id: 'mistakes',
    title: 'Sổ tay lỗi sai (Mistake Vault)',
    desc: 'Lưu trữ tự động các câu hỏi bạn từng làm sai để luyện tập lại đến khi thuộc',
    icon: CheckCircle2,
    color: theme.colors.warning,
    bgColor: theme.colors.warningSoft,
    tag: 'Review',
  },
  {
    id: 'toeic',
    title: 'Phòng thi TOEIC Online',
    desc: 'Luyện đề thi thử 120 phút chuẩn ETS 200 câu, bảng câu hỏi và tính điểm 990',
    icon: Award,
    color: theme.colors.primary,
    bgColor: theme.colors.primarySoft,
    tag: 'ETS 990',
  },
  {
    id: 'grammar',
    title: 'Ngữ pháp TOEIC trọng điểm',
    desc: 'Tổng hợp các chủ điểm ngữ pháp hay xuất hiện nhất trong Part 5 & Part 6',
    icon: BookOpenCheck,
    color: theme.colors.info,
    bgColor: theme.colors.infoSoft,
    tag: 'Grammar',
  },
]

export default function PracticeScreen() {
  const handlePressModule = (id: string) => {
    if (id === 'toeic') {
      router.push('/toeic')
    } else if (id === 'listening') {
      router.push('/practice/listening')
    } else if (id === 'speaking') {
      router.push('/practice/speaking')
    } else if (id === 'writing') {
      router.push('/practice/writing')
    } else if (id === 'journal') {
      router.push('/practice/journal')
    } else if (id === 'grammar') {
      router.push('/practice/grammar')
    } else if (id === 'mistakes') {
      router.push('/practice/mistakes')
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-6 pt-4 pb-12">
        <View className="mb-4">
          <Text className="text-[22px] font-bold text-textPrimary">Luyện Tập 4 Kỹ Năng</Text>
          <Text className="text-[13px] text-textSecondary mt-0.5 leading-[18px]">
            Hệ thống bài tập thực hành đa chiều giúp bạn phản xạ tiếng Anh tự nhiên
          </Text>
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-aiSoft rounded-xl p-4 border border-[#e9d5ff] mb-6"
          onPress={() => router.push('/ai/chat')}
          activeOpacity={0.85}
        >
          <Sparkles size={24} color={theme.colors.ai} />
          <View className="flex-1 ml-2.5">
            <Text className="text-sm font-bold text-ai">Gia sư AI Gemini luôn sẵn sàng</Text>
            <Text className="text-xs text-textSecondary mt-0.5 leading-4">
              Nhận phản hồi chi tiết về phát âm, từ vựng và giải thích đáp án
            </Text>
          </View>
          <ChevronRight size={18} color={theme.colors.ai} />
        </TouchableOpacity>

        <View className="gap-2.5">
          {PRACTICE_MODULES.map((item) => {
            const Icon = item.icon
            return (
              <TouchableOpacity
                key={item.id}
                className="flex-row items-center bg-surface p-4 rounded-xl border border-border"
                onPress={() => handlePressModule(item.id)}
                activeOpacity={0.8}
              >
                <View
                  style={{ backgroundColor: item.bgColor }}
                  className="w-12 h-12 rounded-lg items-center justify-center mr-3"
                >
                  <Icon size={24} color={item.color} />
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center justify-between mb-1">
                    <Text className="text-[15px] font-bold text-textPrimary flex-1">{item.title}</Text>
                    <View style={{ backgroundColor: item.bgColor }} className="px-1.5 py-0.5 rounded-sm ml-1.5">
                      <Text style={{ color: item.color }} className="text-[10px] font-bold">{item.tag}</Text>
                    </View>
                  </View>
                  <Text className="text-xs text-textSecondary leading-4" numberOfLines={2}>
                    {item.desc}
                  </Text>
                </View>

                <ChevronRight size={18} color={theme.colors.textTertiary} style={{ marginLeft: 6 }} />
              </TouchableOpacity>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
