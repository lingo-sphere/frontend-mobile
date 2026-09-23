// Màn hình trung tâm luyện tập 4 kỹ năng nghe nói đọc viết và tiện ích học tập cho ứng dụng di động
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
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
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.pageTitle}>Luyện Tập 4 Kỹ Năng</Text>
          <Text style={styles.pageSubtitle}>
            Hệ thống bài tập thực hành đa chiều giúp bạn phản xạ tiếng Anh tự nhiên
          </Text>
        </View>

        <TouchableOpacity
          style={styles.aiTutorBanner}
          onPress={() => router.push('/ai/chat')}
          activeOpacity={0.85}
        >
          <Sparkles size={24} color={theme.colors.ai} />
          <View style={styles.aiTutorText}>
            <Text style={styles.aiTutorTitle}>Gia sư AI Gemini luôn sẵn sàng</Text>
            <Text style={styles.aiTutorDesc}>
              Nhận phản hồi chi tiết về phát âm, từ vựng và giải thích đáp án
            </Text>
          </View>
          <ChevronRight size={18} color={theme.colors.ai} />
        </TouchableOpacity>

        <View style={styles.moduleList}>
          {PRACTICE_MODULES.map((item) => {
            const Icon = item.icon
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.moduleCard}
                onPress={() => handlePressModule(item.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.iconCircle, { backgroundColor: item.bgColor }]}>
                  <Icon size={24} color={item.color} />
                </View>

                <View style={styles.cardContent}>
                  <View style={styles.titleRow}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <View style={[styles.tagBadge, { backgroundColor: item.bgColor }]}>
                      <Text style={[styles.tagText, { color: item.color }]}>{item.tag}</Text>
                    </View>
                  </View>
                  <Text style={styles.cardDesc} numberOfLines={2}>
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  aiTutorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.aiSoft,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: '#e9d5ff',
    marginBottom: theme.spacing.lg,
  },
  aiTutorText: {
    flex: 1,
    marginLeft: 10,
  },
  aiTutorTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ai,
  },
  aiTutorDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
  moduleList: {
    gap: 10,
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    flex: 1,
  },
  tagBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: theme.radius.xs,
    marginLeft: 6,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  cardDesc: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    lineHeight: 16,
  },
})
