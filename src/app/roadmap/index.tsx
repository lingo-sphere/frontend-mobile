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
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const user = useAuthStore((state) => state.user)
  const [showEditTargetModal, setShowEditTargetModal] = useState(false)

  const { data: coursesProgress = [], isLoading: isLoadingCourses } = useCoursesProgressQuery()
  const { data: rawExamHistory = [], isLoading: isLoadingExams } = useExamHistoryQuery()
  const { data: vocabProgress, isLoading: isLoadingVocab } = useVocabProgressQuery()

  const examHistory = Array.isArray(rawExamHistory) ? rawExamHistory : []
  const is4SkillsTarget = user?.placement_skills_type === '4SKILLS'
  const targetScore =
    Number(
      (is4SkillsTarget
        ? user?.target_toeic_4skills_score || user?.target_toeic_score
        : user?.target_toeic_2skills_score || user?.target_toeic_score) || user?.target_score,
    ) || 0
  const placementScore =
    Number(
      is4SkillsTarget
        ? user?.placement_4skills_test_score ||
            user?.placement_test_score ||
            user?.placement_2skills_test_score
        : user?.placement_2skills_test_score ||
            user?.placement_test_score ||
            user?.placement_4skills_test_score,
    ) || 0
  const currentScore = Number(user?.current_estimated_score || placementScore) || 0
  const hasPlacementTested = Boolean(
    user?.placement_tested_at || placementScore > 0 || currentScore > 0,
  )
  const learnedWordsCount = Array.isArray(vocabProgress)
    ? vocabProgress.length
    : typeof vocabProgress?.learned_words === 'number'
      ? Number(vocabProgress.learned_words)
      : 0

  const checkpoints: RoadmapCheckpoint[] = useMemo(() => {
    return [
      {
        id: 'stage-1',
        title: hasPlacementTested
          ? isVi
            ? 'Đã hoàn thành Đánh giá năng lực đầu vào'
            : 'Placement Assessment Completed'
          : isVi
            ? 'Khởi động & Đánh giá năng lực đầu vào'
            : 'Kickoff & Placement Assessment',
        targetScore: currentScore > 0 ? `${currentScore} TOEIC` : isVi ? 'Đầu vào' : 'Baseline',
        duration: isVi ? '1 - 2 ngày' : '1 - 2 days',
        status: hasPlacementTested ? 'COMPLETED' : 'IN_PROGRESS',
        description: hasPlacementTested
          ? isVi
            ? `Bạn đã có kết quả điểm đầu vào là ${currentScore}/990 TOEIC. Bạn có thể thi lại bất kỳ lúc nào để cập nhật hồ sơ.`
            : `Your placement score is ${currentScore}/990 TOEIC. You can retake the test anytime to update your profile.`
          : isVi
            ? 'Làm bài thi thử đầu vào chuẩn ETS để hệ thống AI định vị chính xác trình độ xuất phát và tối ưu lộ trình cho bạn.'
            : 'Take an ETS-standard placement test so AI can pinpoint your starting level and optimize your roadmap.',
        skills: isVi
          ? ['Listening 100 câu', 'Reading 100 câu', 'ETS Diagnostic']
          : ['Listening 100 Qs', 'Reading 100 Qs', 'ETS Diagnostic'],
        actionRoute: '/placement-test',
        actionLabel: hasPlacementTested
          ? isVi
            ? 'Xem đề thi / Thi lại'
            : 'View Tests / Retake'
          : isVi
            ? 'Làm bài thi ngay'
            : 'Take Test Now',
      },
      {
        id: 'stage-2',
        title: isVi ? 'Nền tảng từ vựng & ngữ pháp cốt lõi' : 'Core Vocabulary & Grammar Foundation',
        targetScore: '450 - 550+',
        duration: isVi ? '2 - 4 tuần' : '2 - 4 weeks',
        status:
          learnedWordsCount >= 100
            ? 'COMPLETED'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          learnedWordsCount >= 100
            ? isVi
              ? `Tuyệt vời! Bạn đã tích lũy ${learnedWordsCount} từ vựng và nắm vững các chủ điểm ngữ pháp trọng tâm.`
              : `Awesome! You have mastered ${learnedWordsCount} words and core grammar topics.`
            : isVi
              ? `Học các từ vựng ETS thông dụng qua Flashcards SRS và củng cố ngữ pháp Part 5 & 6 (Hiện đã học: ${learnedWordsCount}/100 từ).`
              : `Learn high-frequency ETS vocabulary with SRS flashcards and reinforce Part 5 & 6 grammar (Learned: ${learnedWordsCount}/100 words).`,
        skills: isVi
          ? ['44 IPA', '600 ETS Words', 'Ngữ pháp Part 5 & 6']
          : ['44 IPA', '600 ETS Words', 'Part 5 & 6 Grammar'],
        actionRoute: '/(tabs)/vocabulary',
        actionLabel: isVi ? 'Học từ vựng & ngữ pháp' : 'Study Vocabulary & Grammar',
      },
      {
        id: 'stage-3',
        title: isVi ? 'Luyện kỹ năng & Khóa học chuyên sâu' : 'Skill Mastery & Intensive Courses',
        targetScore: '550 - 750+',
        duration: isVi ? '4 - 8 tuần' : '4 - 8 weeks',
        status:
          coursesProgress.length > 0
            ? 'IN_PROGRESS'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          coursesProgress.length > 0
            ? isVi
              ? `Bạn đang theo học ${coursesProgress.length} khóa học chuyên sâu. Tiếp tục hoàn thành bài giảng và vượt qua Mini Test.`
              : `You are enrolled in ${coursesProgress.length} intensive ${coursesProgress.length === 1 ? 'course' : 'courses'}. Keep completing lessons and mini tests.`
            : isVi
              ? 'Đăng ký khóa học mục tiêu phù hợp với band điểm để được giảng viên hướng dẫn chiến thuật và giải đề chi tiết.'
              : 'Enroll in a course matching your target score band for instructor strategies and detailed walkthroughs.',
        skills: ['Part 1 - 4 Audio', 'Part 7 Passages', 'Time Strategy'],
        actionRoute: '/(tabs)/courses',
        actionLabel:
          coursesProgress.length > 0
            ? isVi
              ? 'Tiếp tục khóa học'
              : 'Continue Courses'
            : isVi
              ? 'Khám phá khóa học'
              : 'Explore Courses',
      },
      {
        id: 'stage-4',
        title: isVi ? 'Luyện đề thi mô phỏng Full Test' : 'Full-Length Mock Exam Practice',
        targetScore: targetScore > 0 ? `${Math.max(450, targetScore - 100)}+` : '750+',
        duration: isVi ? '3 - 6 tuần' : '3 - 6 weeks',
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
            ? isVi
              ? `Đã hoàn thành ${examHistory.length} bài thi thử. Tiếp tục rèn luyện kỹ năng phân bổ thời gian 120 phút.`
              : `Completed ${examHistory.length} mock ${examHistory.length === 1 ? 'exam' : 'exams'}. Keep sharpening your 120-minute pacing.`
            : isVi
              ? 'Thực hành các đề thi Full Test 200 câu với giao diện và đồng hồ đếm ngược mô phỏng kỳ thi thật.'
              : 'Practice 200-question full tests with an authentic exam interface and countdown timer.',
        skills: ['Full Test 120m', 'AI Error Analysis', 'Score Maximizer'],
        actionRoute: '/toeic',
        actionLabel: isVi ? 'Luyện đề TOEIC' : 'Practice TOEIC Exams',
      },
      {
        id: 'stage-5',
        title: isVi ? 'Cán đích điểm mục tiêu TOEIC' : 'Reach Your TOEIC Target Score',
        targetScore: targetScore > 0 ? `${targetScore} TOEIC` : isVi ? 'Mục tiêu' : 'Target',
        duration: isVi ? 'Chặng cuối' : 'Final Milestone',
        status:
          targetScore > 0 && currentScore >= targetScore
            ? 'COMPLETED'
            : 'LOCKED',
        description:
          targetScore > 0 && currentScore >= targetScore
            ? isVi
              ? `Xuất sắc! Bạn đã đạt mốc ${currentScore} điểm, vượt mục tiêu đề ra (${targetScore} điểm).`
              : `Outstanding! You reached ${currentScore} points, surpassing your ${targetScore} target.`
            : targetScore > 0
            ? isVi
              ? `Mục tiêu của bạn là ${targetScore} điểm. Hãy duy trì chuỗi học và thi thử để sẵn sàng cho kỳ thi thực tế.`
              : `Your target is ${targetScore} points. Keep up your study streak and mock tests to get exam-ready.`
            : isVi
              ? 'Chưa thiết lập mục tiêu điểm số. Vui lòng chọn mốc điểm bạn mong muốn đạt được.'
              : 'No target score set yet. Choose the score milestone you want to achieve.',
        skills: isVi
          ? ['Chứng chỉ hoàn thành', 'Thống kê năng lực', 'ETS Benchmark']
          : ['Completion Certificate', 'Performance Analytics', 'ETS Benchmark'],
        actionRoute: '/toeic',
        actionLabel: isVi ? 'Thi thử xác nhận' : 'Take Confirmation Test',
      },
    ]
  }, [hasPlacementTested, currentScore, learnedWordsCount, coursesProgress, examHistory, targetScore, isVi])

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
            {targetScore > 0
              ? isVi
                ? `Lộ trình mục tiêu: ${targetScore} TOEIC`
                : `Target roadmap: ${targetScore} TOEIC`
              : isVi
                ? 'Lộ trình tối ưu hóa ETS'
                : 'ETS-Optimized Roadmap'}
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
                {targetScore > 0
                  ? isVi
                    ? `Mục tiêu: ${targetScore} TOEIC`
                    : `Target: ${targetScore} TOEIC`
                  : isVi
                    ? 'Đặt mục tiêu TOEIC'
                    : 'Set TOEIC Target'}
              </Text>
              <Edit3 size={11} color="#ffffff" style={{ marginLeft: 2 }} />
            </TouchableOpacity>

            <View className="bg-surfaceSubtle px-2.5 py-1.5 rounded-xl border border-border/60 flex-row items-center gap-1">
              <Award size={13} color={theme.colors.primary} />
              <Text className="text-[11px] font-bold text-textSecondary">
                {currentScore > 0
                  ? isVi
                    ? `Hiện tại: ${currentScore} / 990`
                    : `Current: ${currentScore} / 990`
                  : isVi
                    ? 'Chưa có điểm'
                    : 'No score yet'}
              </Text>
            </View>
          </View>

          <Text className="text-sm font-black text-textPrimary mb-1.5">{t('roadmap.etsRoadmap')}</Text>
          <Text className="text-xs text-textSecondary leading-5">
            {isVi
              ? 'Lộ trình học tập thông minh dựa trên kết quả thi đánh giá năng lực thực tế, tiến độ bài giảng và lịch sử thi thử của bạn.'
              : 'A smart study roadmap built from your actual placement results, lesson progress, and mock exam history.'}
          </Text>
        </View>

        <Text className="text-xs font-extrabold text-textPrimary px-1 uppercase tracking-wide">
          {isVi ? 'Các chặng cột mốc học tập' : 'Learning Milestones'}
        </Text>

        {isLoading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text className="text-xs text-textTertiary mt-2 font-medium">
              {isVi ? 'Đang đồng bộ dữ liệu lộ trình...' : 'Syncing roadmap data...'}
            </Text>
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
