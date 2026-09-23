// Màn hình lộ trình học tập và chinh phục mục tiêu điểm số TOEIC cá nhân hóa
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Lock,
  ChevronRight,
  BookOpen,
  Headphones,
  Award,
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
  const [selectedStage, setSelectedStage] = useState<string>('stage-2')

  const targetScore = user?.target_toeic_score || 750
  const currentScore = user?.current_estimated_score || 450

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Lộ trình học tập</Text>
          <Text style={styles.headerSubtitle}>Kế hoạch chinh phục TOEIC {targetScore}+</Text>
        </View>
        <View style={styles.badge}>
          <Compass size={18} color={theme.colors.primary} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <View style={styles.targetBadge}>
              <Target size={16} color={theme.colors.white} />
              <Text style={styles.targetBadgeText}>Mục tiêu {targetScore} TOEIC</Text>
            </View>
            <Text style={styles.currentScoreText}>Ước tính: {currentScore} điểm</Text>
          </View>
          <Text style={styles.bannerTitle}>Lộ trình chuẩn ETS 5 Chặng bứt phá</Text>
          <Text style={styles.bannerDesc}>
            Lộ trình được tinh chỉnh tự động theo trình độ đầu vào giúp bạn tối ưu thời gian học và đạt mục tiêu nhanh nhất.
          </Text>
        </View>

        <Text style={styles.sectionHeading}>Các chặng mục tiêu</Text>

        <View style={styles.checkpointList}>
          {ROADMAP_CHECKPOINTS.map((checkpoint, index) => {
            const isCompleted = checkpoint.status === 'COMPLETED'
            const isInProgress = checkpoint.status === 'IN_PROGRESS'
            const isLocked = checkpoint.status === 'LOCKED'

            return (
              <View key={checkpoint.id} style={styles.checkpointWrapper}>
                <View style={styles.timelineCol}>
                  <View
                    style={[
                      styles.iconCircle,
                      isCompleted && styles.iconCircleCompleted,
                      isInProgress && styles.iconCircleInProgress,
                      isLocked && styles.iconCircleLocked,
                    ]}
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
                      style={[
                        styles.timelineBar,
                        isCompleted ? styles.timelineBarActive : null,
                      ]}
                    />
                  ) : null}
                </View>

                <View
                  style={[
                    styles.checkpointCard,
                    isInProgress && styles.checkpointCardActive,
                  ]}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.stageTag}>
                      <Text style={styles.stageTagText}>{checkpoint.targetScore}</Text>
                    </View>
                    <Text style={styles.durationText}>{checkpoint.duration}</Text>
                  </View>

                  <Text style={styles.checkpointTitle}>{checkpoint.title}</Text>
                  <Text style={styles.checkpointDesc}>{checkpoint.description}</Text>

                  <View style={styles.skillChips}>
                    {checkpoint.skills.map((skill) => (
                      <View key={skill} style={styles.skillChip}>
                        <Text style={styles.skillChipText}>{skill}</Text>
                      </View>
                    ))}
                  </View>

                  <TouchableOpacity
                    onPress={() => router.push(checkpoint.actionRoute as never)}
                    style={[
                      styles.actionBtn,
                      isCompleted && styles.actionBtnCompleted,
                      isInProgress && styles.actionBtnActive,
                      isLocked && styles.actionBtnLocked,
                    ]}
                    disabled={isLocked}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        (isCompleted || isInProgress) && styles.actionBtnTextActive,
                      ]}
                    >
                      {checkpoint.actionLabel}
                    </Text>
                    <ArrowRight
                      size={16}
                      color={
                        isCompleted || isInProgress
                          ? theme.colors.white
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
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  badge: {
    padding: 6,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  bannerCard: {
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
  },
  bannerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  targetBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.white,
  },
  currentScoreText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  bannerDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  checkpointList: {
    gap: 16,
  },
  checkpointWrapper: {
    flexDirection: 'row',
  },
  timelineCol: {
    alignItems: 'center',
    marginRight: 12,
    width: 32,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconCircleCompleted: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  iconCircleInProgress: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  iconCircleLocked: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border,
  },
  timelineBar: {
    width: 2,
    flex: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 4,
  },
  timelineBarActive: {
    backgroundColor: theme.colors.success,
  },
  checkpointCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
  },
  checkpointCardActive: {
    borderColor: theme.colors.primary,
    borderWidth: 1.5,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stageTag: {
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stageTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  durationText: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  checkpointTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginBottom: 6,
  },
  checkpointDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: theme.colors.textSecondary,
    marginBottom: 10,
  },
  skillChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  skillChip: {
    backgroundColor: theme.colors.background,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  skillChipText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionBtnCompleted: {
    backgroundColor: theme.colors.success,
    borderColor: theme.colors.success,
  },
  actionBtnActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  actionBtnLocked: {
    backgroundColor: theme.colors.background,
    opacity: 0.6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textMuted,
  },
  actionBtnTextActive: {
    color: theme.colors.white,
  },
})
