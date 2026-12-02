// Màn hình đề thi đánh giá năng lực đầu vào chuẩn hóa ETS cho học viên trên mobile
import { useState } from 'react'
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
  Sparkles,
  Award,
  Clock,
  HelpCircle,
  Play,
  Edit3,
  CheckCircle2,
  FileText,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/services/exam.service'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { showConfirm } from '@/components/ui/feedback/feedback.service'

export default function PlacementTestScreen() {
  const { t, i18n } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const [showEditScoreModal, setShowEditScoreModal] = useState(false)

  const { data: rawExams = [], isLoading, refetch } = useActivePlacementExamsQuery()
  const placementExams = (Array.isArray(rawExams) ? rawExams : []).filter(
    (e: BackendToeicExam) => e.is_published !== false,
  )

  const userPlacementScore = Number(user?.placement_test_score) || 0
  const hasTested = Boolean(userPlacementScore > 0 || user?.placement_tested_at)

  const getLevelInfo = (score: number, tested: boolean) => {
    if (!tested && score === 0) {
      return { name: 'Chưa đánh giá', color: '#94a3b8' }
    }
    if (score < 450) {
      return { name: 'Sơ cấp (Cơ bản)', color: '#f59e0b' }
    }
    if (score < 650) {
      return { name: 'Trung cấp (Giao tiếp)', color: '#10b981' }
    }
    if (score < 850) {
      return { name: 'Cao cấp (Chuyên nghiệp)', color: '#3b82f6' }
    }
    return { name: 'Xuất sắc (Thành thạo)', color: '#8b5cf6' }
  }

  const levelInfo = getLevelInfo(userPlacementScore, hasTested)

  const handleStartExam = (exam: BackendToeicExam) => {
    const totalQ = exam.total_questions
    const durationMins = exam.duration_minutes
    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmWithMetaMsg', {
        title: exam.title,
        questions: totalQ,
        minutes: durationMins,
      }),
      confirmText: t('courseExam.startConfirmBtn'),
      cancelText: t('courseExam.startCancelBtn'),
      variant: 'primary',
      onConfirm: () => {
        router.push({
          pathname: '/toeic/[examId]',
          params: { examId: exam._id },
        })
      },
    })
  }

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
          <Text className="text-base font-black text-textPrimary">Đánh Giá Năng Lực Đầu Vào</Text>
          <Text className="text-[11px] text-textTertiary font-medium">Placement & Entrance Test</Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
          <Award size={18} color={theme.colors.primary} />
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-12">
        <View className="bg-slate-900 rounded-3xl p-5 border border-emerald-500/30 shadow-lg">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30">
              <Sparkles size={13} color="#34d399" />
              <Text className="text-[11px] font-black text-emerald-300">Hồ sơ Năng lực Baseline</Text>
            </View>
            <View
              className="px-2.5 py-1 rounded-full border"
              style={{ borderColor: levelInfo.color, backgroundColor: `${levelInfo.color}15` }}
            >
              <Text className="text-[10px] font-bold" style={{ color: levelInfo.color }}>
                {levelInfo.name}
              </Text>
            </View>
          </View>

          <Text className="text-xl font-black text-white">
            {hasTested ? `${userPlacementScore} / 990 TOEIC` : 'Chưa có kết quả đầu vào'}
          </Text>
          <Text className="text-xs text-slate-300 mt-1 leading-5">
            {hasTested
              ? 'Điểm xuất phát đã được hệ thống lưu trữ làm căn cứ đo lường mức độ tiến bộ qua từng tuần học.'
              : 'Hãy hoàn thành một trong các bài thi thử phân loại bên dưới để định vị chính xác trình độ và mở khóa lộ trình học phù hợp.'}
          </Text>

          <View className="flex-row items-center gap-2 mt-4 pt-3 border-t border-slate-800">
            <TouchableOpacity
              onPress={() => setShowEditScoreModal(true)}
              activeOpacity={0.7}
              className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
            >
              <Edit3 size={13} color="#94a3b8" />
              <Text className="text-xs font-bold text-slate-200">
                {hasTested ? 'Điều chỉnh điểm số' : 'Nhập điểm tự đánh giá'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row items-center justify-between px-1">
          <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">
            Danh sách đề thi đánh giá
          </Text>
          <Text className="text-xs text-textTertiary font-medium">
            {placementExams.length} đề thi
          </Text>
        </View>

        {isLoading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text className="text-xs text-textTertiary mt-2 font-medium">Đang tải đề thi đầu vào...</Text>
          </View>
        ) : placementExams.length === 0 ? (
          <View className="py-10 px-4 items-center justify-center bg-surface rounded-2xl border border-border">
            <FileText size={32} color={theme.colors.textTertiary} />
            <Text className="text-xs text-textSecondary font-bold mt-2 text-center">
              Chưa có đề thi phân loại khả dụng
            </Text>
            <TouchableOpacity
              onPress={() => refetch()}
              className="mt-3 px-4 py-2 rounded-xl bg-primary"
            >
              <Text className="text-xs font-bold text-white">Tải lại</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="gap-3">
            {placementExams.map((exam) => {
              const totalQ = exam.total_questions
              const durationMins = exam.duration_minutes

              return (
                <View
                  key={exam._id}
                  className="bg-surface rounded-2xl p-4 border border-border shadow-xs"
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 mr-2">
                      <View className="flex-row items-center gap-1.5 mb-1.5">
                        <View className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20">
                          <Text className="text-[10px] font-black text-primary">
                            {exam.placement_type === '4SKILLS' ? 'TOEIC 4 Kỹ Năng' : 'TOEIC 2 Kỹ Năng'}
                          </Text>
                        </View>
                        <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border">
                          <Text className="text-[10px] font-bold text-textTertiary">
                            Chuẩn ETS
                          </Text>
                        </View>
                      </View>

                      <Text className="text-sm font-black text-textPrimary leading-snug">
                        {exam.title}
                      </Text>
                      {exam.description ? (
                        <Text className="text-xs text-textSecondary mt-1 leading-relaxed" numberOfLines={2}>
                          {exam.description}
                        </Text>
                      ) : null}

                      <View className="flex-row items-center gap-3 mt-2.5">
                        <View className="flex-row items-center gap-1">
                          <Clock size={12} color={theme.colors.textTertiary} />
                          <Text className="text-[11px] font-medium text-textTertiary">
                            {durationMins} phút
                          </Text>
                        </View>
                        <View className="flex-row items-center gap-1">
                          <HelpCircle size={12} color={theme.colors.textTertiary} />
                          <Text className="text-[11px] font-medium text-textTertiary">
                            {totalQ} câu hỏi
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleStartExam(exam)}
                    activeOpacity={0.8}
                    className="mt-3.5 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary shadow-xs"
                  >
                    <Play size={14} color="#ffffff" fill="#ffffff" />
                    <Text className="text-xs font-black text-white">
                      Bắt đầu làm bài thi
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            })}
          </View>
        )}
      </ScrollView>

      <UserScoreEditModal
        visible={showEditScoreModal}
        onClose={() => setShowEditScoreModal(false)}
      />
    </SafeAreaView>
  )
}
