// Màn hình lộ trình học tập và chinh phục mục tiêu điểm số TOEIC cá nhân hóa
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Lock,
  Sparkles,
  Target,
  ArrowRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'

interface RoadmapCheckpoint {
  id: string
  title: string
  targetScore: string
  duration: string
  status: 'COMPLETED' | 'IN_PROGRESS' | 'LOCKED'
  description: string
  skills: string[]
  actionRoute: string
  actionLabel: string
}

const ROADMAP_CHECKPOINTS: RoadmapCheckpoint[] = [
  {
    id: 'stage-1',
    title: 'Giai đoạn 1: Nền tảng Ngữ âm IPA & 600 Từ vựng ETS',
    targetScore: 'Mục tiêu: 450+',
    duration: '4 tuần (30 giờ học)',
    status: 'COMPLETED',
    description:
      'Làm chủ 44 âm chuẩn quốc tế IPA, nắm vững quy tắc nối âm, nuốt âm và nạp 600 từ vựng cốt lõi thường xuất hiện trong đề thi TOEIC.',
    skills: ['44 âm IPA', '600 từ vựng cốt lõi', 'Quy tắc trọng âm'],
    actionRoute: '/vocabulary/ipa',
    actionLabel: 'Ôn tập IPA & Từ vựng',
  },
  {
    id: 'stage-2',
    title: 'Giai đoạn 2: Ngữ pháp trọng điểm & Đột phá Part 5 & 6',
    targetScore: 'Mục tiêu: 600+',
    duration: '6 tuần (45 giờ học)',
    status: 'IN_PROGRESS',
    description:
      'Chinh phục 12 chủ điểm ngữ pháp TOEIC then chốt: các thì cơ bản, mệnh đề quan hệ, câu bị động, thể giả định và kỹ thuật quét nhanh từ loại.',
    skills: ['Ngữ pháp trọng điểm', 'Kỹ thuật quét từ loại', 'Luyện Part 5 & 6'],
    actionRoute: '/practice/grammar',
    actionLabel: 'Học ngữ pháp ngay',
  },
  {
    id: 'stage-3',
    title: 'Giai đoạn 3: Phản xạ Nghe hiểu Part 1 - Part 4',
    targetScore: 'Mục tiêu: 750+',
    duration: '6 tuần (50 giờ học)',
    status: 'LOCKED',
    description:
      'Rèn luyện kỹ năng nghe chép chính tả (Dictation), bắt từ khóa (Keywords), nhận diện bẫy thì và bẫy phát âm tương tự trong bài đối thoại.',
    skills: ['Nghe chép chính tả', 'Bắt Keyword Part 3 & 4', 'Tránh bẫy đề thi'],
    actionRoute: '/practice/listening',
    actionLabel: 'Luyện nghe phản xạ',
  },
  {
    id: 'stage-4',
    title: 'Giai đoạn 4: Đọc hiểu chuyên sâu Part 7 & Quản lý thời gian',
    targetScore: 'Mục tiêu: 850+',
    duration: '4 tuần (35 giờ học)',
    status: 'LOCKED',
    description:
      'Chiến thuật đọc lướt Skimming & Scanning cho đoạn đơn, đoạn kép và đoạn ba. Quản lý phân bổ 75 phút đọc hiểu tối ưu không bị thiếu giờ.',
    skills: ['Skimming & Scanning', 'Đoạn kép & Đoạn ba', 'Chiến thuật thời gian'],
    actionRoute: '/(tabs)/courses',
    actionLabel: 'Xem bài học Part 7',
  },
  {
    id: 'stage-5',
    title: 'Giai đoạn 5: Thực chiến Luyện đề Full Test 200 câu ETS',
    targetScore: 'Mục tiêu: 900+',
    duration: '4 tuần (40 giờ học)',
    status: 'LOCKED',
    description:
      'Giải và phân tích chi tiết bộ đề thi chuẩn ETS mới nhất. Đo lường áp lực phòng thi 120 phút và tối ưu hóa phản xạ chọn đáp án.',
    skills: ['Full Test 120 phút ETS', 'Phân tích câu sai AI', 'Bứt phá điểm tối đa'],
    actionRoute: '/toeic',
    actionLabel: 'Vào phòng thi Full Test',
  },
]

export default function RoadmapScreen() {
  const user = useAuthStore((state) => state.user)

  const targetScore = user?.target_toeic_score || 750
  const currentScore = user?.current_estimated_score || 450

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="p-1.5 mr-2"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-lg font-bold text-[#0f172a]">Lộ trình học tập</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Kế hoạch chinh phục TOEIC {targetScore}+</Text>
        </View>
        <View className="p-1.5">
          <Compass size={18} color={theme.colors.primary} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4">
        <View className="bg-white rounded-2xl border border-[#e2e8f0] p-4">
          <View className="flex-row justify-between items-center mb-2.5">
            <View className="flex-row items-center gap-1.5 bg-[#0284c7] px-2.5 py-1 rounded-xl">
              <Target size={16} color={theme.colors.white} />
              <Text className="text-xs font-bold text-white">Mục tiêu {targetScore} TOEIC</Text>
            </View>
            <Text className="text-xs font-semibold text-[#475569]">Ước tính: {currentScore} điểm</Text>
          </View>
          <Text className="text-base font-extrabold text-[#0f172a] mb-1.5">Lộ trình chuẩn ETS 5 Chặng bứt phá</Text>
          <Text className="text-[13px] text-[#475569] leading-[18px]">
            Lộ trình được tinh chỉnh tự động theo trình độ đầu vào giúp bạn tối ưu thời gian học và đạt mục tiêu nhanh nhất.
          </Text>
        </View>

        <Text className="text-[15px] font-bold text-[#0f172a]">Các chặng mục tiêu</Text>

        <View className="gap-4">
          {ROADMAP_CHECKPOINTS.map((checkpoint, index) => {
            const isCompleted = checkpoint.status === 'COMPLETED'
            const isInProgress = checkpoint.status === 'IN_PROGRESS'
            const isLocked = checkpoint.status === 'LOCKED'

            return (
              <View key={checkpoint.id} className="flex-row">
                <View className="items-center mr-3 w-8">
                  <View
                    className={`w-8 h-8 rounded-full items-center justify-center border ${
                      isCompleted
                        ? 'bg-[#10b981] border-[#10b981]'
                        : isInProgress
                        ? 'bg-[#0284c7] border-[#0284c7]'
                        : 'bg-[#f8fafc] border-[#e2e8f0]'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 size={18} color={theme.colors.white} />
                    ) : isInProgress ? (
                      <Sparkles size={18} color={theme.colors.white} />
                    ) : (
                      <Lock size={16} color={theme.colors.textMuted} />
                    )}
                  </View>
                  {index < ROADMAP_CHECKPOINTS.length - 1 ? (
                    <View
                      className={`w-[2px] flex-1 my-1 ${
                        isCompleted ? 'bg-[#10b981]' : 'bg-[#e2e8f0]'
                      }`}
                    />
                  ) : null}
                </View>

                <View
                  className={`flex-1 bg-white rounded-2xl p-3.5 border ${
                    isInProgress ? 'border-[#0284c7] border-[1.5px]' : 'border-[#e2e8f0]'
                  }`}
                >
                  <View className="flex-row justify-between items-center mb-2">
                    <View className="bg-[#f0f9ff] px-2 py-0.5 rounded-md">
                      <Text className="text-[11px] font-bold text-[#0284c7]">{checkpoint.targetScore}</Text>
                    </View>
                    <Text className="text-[11px] text-[#94a3b8]">{checkpoint.duration}</Text>
                  </View>

                  <Text className="text-sm font-bold text-[#0f172a] mb-1.5">{checkpoint.title}</Text>
                  <Text className="text-xs leading-[18px] text-[#475569] mb-2.5">{checkpoint.description}</Text>

                  <View className="flex-row flex-wrap gap-1.5 mb-3">
                    {checkpoint.skills.map((skill) => (
                      <View key={skill} className="bg-[#f8fafc] rounded-md px-2 py-1 border border-[#e2e8f0]">
                        <Text className="text-[11px] text-[#475569]">{skill}</Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push(checkpoint.actionRoute as never)}
                    className={`flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl border ${
                      isCompleted
                        ? 'bg-[#10b981] border-[#10b981]'
                        : isInProgress
                        ? 'bg-[#0284c7] border-[#0284c7]'
                        : 'bg-[#f8fafc] border-[#e2e8f0] opacity-60'
                    }`}
                    disabled={isLocked}
                  >
                    <Text
                      className={`text-[13px] font-bold ${
                        isCompleted || isInProgress ? 'text-white' : 'text-[#94a3b8]'
                      }`}
                    >
                      {checkpoint.actionLabel}
                    </Text>
                    <ArrowRight
                      size={16}
                      color={
                        isCompleted || isInProgress
                          ? '#ffffff'
                          : theme.colors.textMuted
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
