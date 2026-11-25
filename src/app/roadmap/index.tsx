// Màn hình lộ trình học tập và chinh phục mục tiêu điểm số TOEIC cá nhân hóa từ dữ liệu thật
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Lock,
  Sparkles,
  Target,
  ArrowRight,
  Edit3,
  Award,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useCoursesProgressQuery,
  useExamHistoryQuery,
  useVocabProgressQuery,
} from '@/features/progress/hooks/use.progress.query'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'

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

export default function RoadmapScreen() {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const [showEditTargetModal, setShowEditTargetModal] = useState(false)

  const { data: coursesProgress = [], isLoading: isLoadingCourses } = useCoursesProgressQuery()
  const { data: rawExamHistory = [], isLoading: isLoadingExams } = useExamHistoryQuery()
  const { data: vocabProgress, isLoading: isLoadingVocab } = useVocabProgressQuery()

  const examHistory = Array.isArray(rawExamHistory) ? rawExamHistory : []
  const targetScore = Number(user?.target_toeic_score || user?.target_score) || 0
  const currentScore = Number(user?.placement_test_score || user?.current_estimated_score) || 0
  const hasPlacementTested = Boolean(user?.placement_tested_at || currentScore > 0)
  const learnedWordsCount = typeof vocabProgress?.learned_words === 'number' ? Number(vocabProgress.learned_words) : 0

  const checkpoints: RoadmapCheckpoint[] = useMemo(() => {
    return [
      {
        id: 'stage-1',
        title: hasPlacementTested
          ? 'Đã hoàn thành Đánh giá năng lực đầu vào'
          : 'Khởi động & Đánh giá năng lực đầu vào',
        targetScore: currentScore > 0 ? `${currentScore} TOEIC` : 'Đầu vào',
        duration: '1 - 2 ngày',
        status: hasPlacementTested ? 'COMPLETED' : 'IN_PROGRESS',
        description: hasPlacementTested
          ? `Bạn đã có kết quả điểm đầu vào là ${currentScore}/990 TOEIC. Bạn có thể thi lại bất kỳ lúc nào để cập nhật hồ sơ.`
          : 'Làm bài thi thử đầu vào chuẩn ETS để hệ thống AI định vị chính xác trình độ xuất phát và tối ưu lộ trình cho bạn.',
        skills: ['Listening 100 câu', 'Reading 100 câu', 'ETS Diagnostic'],
        actionRoute: '/placement-test',
        actionLabel: hasPlacementTested ? 'Xem đề thi / Thi lại' : 'Làm bài thi ngay',
      },
      {
        id: 'stage-2',
        title: 'Nền tảng từ vựng & ngữ pháp cốt lõi',
        targetScore: '450 - 550+',
        duration: '2 - 4 tuần',
        status:
          learnedWordsCount >= 100
            ? 'COMPLETED'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          learnedWordsCount >= 100
            ? `Tuyệt vời! Bạn đã tích lũy ${learnedWordsCount} từ vựng và nắm vững các chủ điểm ngữ pháp trọng tâm.`
            : `Học các từ vựng ETS thông dụng qua Flashcards SRS và củng cố ngữ pháp Part 5 & 6 (Hiện đã học: ${learnedWordsCount}/100 từ).`,
        skills: ['44 IPA', '600 ETS Words', 'Ngữ pháp Part 5 & 6'],
        actionRoute: '/vocabulary',
        actionLabel: 'Học từ vựng & ngữ pháp',
      },
      {
        id: 'stage-3',
        title: 'Luyện kỹ năng & Khóa học chuyên sâu',
        targetScore: '550 - 750+',
        duration: '4 - 8 tuần',
        status:
          coursesProgress.length > 0
            ? 'IN_PROGRESS'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          coursesProgress.length > 0
            ? `Bạn đang theo học ${coursesProgress.length} khóa học chuyên sâu. Tiếp tục hoàn thành bài giảng và vượt qua Mini Test.`
            : 'Đăng ký khóa học mục tiêu phù hợp với band điểm để được giảng viên hướng dẫn chiến thuật và giải đề chi tiết.',
        skills: ['Part 1 - 4 Audio', 'Part 7 Passages', 'Time Strategy'],
        actionRoute: '/(tabs)/courses',
        actionLabel: coursesProgress.length > 0 ? 'Tiếp tục khóa học' : 'Khám phá khóa học',
      },
      {
        id: 'stage-4',
        title: 'Luyện đề thi mô phỏng Full Test',
        targetScore: targetScore > 0 ? `${Math.max(450, targetScore - 100)}+` : '750+',
        duration: '3 - 6 tuần',
        status:
          examHistory.length >= 3
            ? 'COMPLETED'
            : examHistory.length > 0
            ? 'IN_PROGRESS'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          examHistory.length > 0
            ? `Đã hoàn thành ${examHistory.length} bài thi thử. Tiếp tục rèn luyện kỹ năng phân bổ thời gian 120 phút.`
            : 'Thực hành các đề thi Full Test 200 câu với giao diện và đồng hồ đếm ngược mô phỏng kỳ thi thật.',
        skills: ['Full Test 120m', 'AI Error Analysis', 'Score Maximizer'],
        actionRoute: '/toeic',
        actionLabel: 'Luyện đề TOEIC',
      },
      {
        id: 'stage-5',
        title: 'Cán đích điểm mục tiêu TOEIC',
        targetScore: targetScore > 0 ? `${targetScore} TOEIC` : 'Mục tiêu',
        duration: 'Chặng cuối',
        status:
          targetScore > 0 && currentScore >= targetScore
            ? 'COMPLETED'
            : 'LOCKED',
        description:
          targetScore > 0 && currentScore >= targetScore
            ? `Xuất sắc! Bạn đã đạt mốc ${currentScore} điểm, vượt mục tiêu đề ra (${targetScore} điểm).`
            : targetScore > 0
            ? `Mục tiêu của bạn là ${targetScore} điểm. Hãy duy trì chuỗi học và thi thử để sẵn sàng cho kỳ thi thực tế.`
            : 'Chưa thiết lập mục tiêu điểm số. Vui lòng chọn mốc điểm bạn mong muốn đạt được.',
        skills: ['Chứng chỉ hoàn thành', 'Thống kê năng lực', 'ETS Benchmark'],
        actionRoute: '/toeic',
        actionLabel: 'Thi thử xác nhận',
      },
    ]
  }, [hasPlacementTested, currentScore, learnedWordsCount, coursesProgress, examHistory, targetScore])

  const isLoading = isLoadingCourses || isLoadingExams || isLoadingVocab

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('roadmap.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {targetScore > 0 ? `Lộ trình mục tiêu: ${targetScore} TOEIC` : 'Lộ trình tối ưu hóa ETS'}
          </Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
          <Compass size={18} color={theme.colors.primary} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-3.5 pb-12">
        <View className="bg-surface rounded-3xl border border-border/80 p-4 shadow-sm">
          <View className="flex-row justify-between items-center mb-2.5">
            <TouchableOpacity
              onPress={() => setShowEditTargetModal(true)}
              activeOpacity={0.7}
              className="flex-row items-center gap-1.5 bg-primary px-3 py-1.5 rounded-xl shadow-sm"
            >
              <Target size={14} color="#ffffff" />
              <Text className="text-xs font-black text-white">
                {targetScore > 0 ? `Mục tiêu: ${targetScore} TOEIC` : 'Đặt mục tiêu TOEIC'}
              </Text>
              <Edit3 size={11} color="#ffffff" style={{ marginLeft: 2 }} />
            </TouchableOpacity>

            <View className="bg-surfaceSubtle px-2.5 py-1.5 rounded-xl border border-border/60 flex-row items-center gap-1">
              <Award size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-bold text-textSecondary">
                {currentScore > 0 ? `Hiện tại: ${currentScore} / 990` : 'Chưa có điểm'}
              </Text>
            </View>
          </View>

          <Text className="text-sm font-black text-textPrimary mb-1.5">{t('roadmap.etsRoadmap')}</Text>
          <Text className="text-xs text-textSecondary leading-5">
            Lộ trình học tập thông minh dựa trên kết quả thi đánh giá năng lực thực tế, tiến độ bài giảng và lịch sử thi thử của bạn.
          </Text>
        </View>

        <Text className="text-xs font-extrabold text-textPrimary px-1 uppercase tracking-wide">
          Các chặng cột mốc học tập
        </Text>

        {isLoading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text className="text-xs text-textTertiary mt-2 font-medium">Đang đồng bộ dữ liệu lộ trình...</Text>
          </View>
        ) : (
          <View className="gap-3">
            {checkpoints.map((checkpoint, index) => {
              const isCompleted = checkpoint.status === 'COMPLETED'
              const isInProgress = checkpoint.status === 'IN_PROGRESS'
              const isLocked = checkpoint.status === 'LOCKED'

              return (
                <View key={checkpoint.id} className="flex-row">
                  <View className="items-center mr-3 w-8">
                    <View
                      className={`w-8 h-8 rounded-full items-center justify-center border ${
                        isCompleted
                          ? 'bg-success border-success'
                          : isInProgress
                          ? 'bg-primary border-primary shadow-sm'
                          : 'bg-surfaceSubtle border-border'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={16} color="#ffffff" />
                      ) : isInProgress ? (
                        <Sparkles size={16} color="#ffffff" />
                      ) : (
                        <Lock size={14} color={theme.colors.textTertiary} />
                      )}
                    </View>
                    {index < checkpoints.length - 1 ? (
                      <View
                        className={`w-[2px] flex-1 my-1 ${
                          isCompleted ? 'bg-success/50' : 'bg-border'
                        }`}
                      />
                    ) : null}
                  </View>

                  <View
                    className={`flex-1 bg-surface rounded-2xl p-4 border shadow-sm ${
                      isInProgress ? 'border-primary/80 bg-primarySoft/20' : 'border-border/80'
                    }`}
                  >
                    <View className="flex-row justify-between items-center mb-2">
                      <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                        <Text className="text-[10px] font-extrabold text-primary">{checkpoint.targetScore}</Text>
                      </View>
                      <Text className="text-[10px] text-textTertiary font-medium">{checkpoint.duration}</Text>
                    </View>

                    <Text className="text-xs font-black text-textPrimary mb-1.5 leading-5">{checkpoint.title}</Text>
                    <Text className="text-xs leading-5 text-textSecondary mb-3 font-normal">{checkpoint.description}</Text>

                    <View className="flex-row flex-wrap gap-1.5 mb-3.5">
                      {checkpoint.skills.map((skill) => (
                        <View key={skill} className="bg-surfaceSubtle rounded-lg px-2 py-0.5 border border-border/60">
                          <Text className="text-[10px] font-semibold text-textSecondary">{skill}</Text>
                        </View>
                      ))}
                    </View>

                    <TouchableOpacity
                      onPress={() => router.push(checkpoint.actionRoute as never)}
                      className={`flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl shadow-sm ${
                        isCompleted
                          ? 'bg-success'
                          : isInProgress
                          ? 'bg-primary'
                          : 'bg-surfaceSubtle border border-border/60 opacity-60'
                      }`}
                      disabled={isLocked}
                      activeOpacity={0.85}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          isCompleted || isInProgress ? 'text-white' : 'text-textTertiary'
                        }`}
                      >
                        {checkpoint.actionLabel}
                      </Text>
                      <ArrowRight
                        size={15}
                        color={
                          isCompleted || isInProgress
                            ? theme.colors.white
                            : theme.colors.textTertiary
                        }
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>

      <UserScoreEditModal
        visible={showEditTargetModal}
        onClose={() => setShowEditTargetModal(false)}
      />
    </SafeAreaView>
  )
}
