import { writingStats } from '@/features/practice/lib/writing-mobile'
/**
 * @file writing.tsx
 * @description Màn hình chính phân hệ Luyện Viết (Writing Practice) trên Mobile
 *              Bao gồm Writing Portal: Thống kê 6 tiêu chí, Đề xuất bài tập AI,
 *              3 Sub-Tabs TOEIC Part 1, Part 2, Part 3 & Modal chi tiết đề bài kèm Presets thời gian.
 */

import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  PenTool,
  Sparkles,
  Inbox,
  Search,
  RefreshCw,
  Image as ImageIcon,
  Mail,
  FileText,
  Layers,
  AlertCircle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useWritingExercisesQuery,
  useMyWritingSubmissionsQuery,
  useWritingRecommendationsQuery,
} from '@/features/practice/hooks/use.writing.query'
import { WritingStatsCard } from '@/features/practice/components/writing-stats-card'
import { WritingExerciseCard } from '@/features/practice/components/writing-exercise-card'
import { WritingDetailModal } from '@/features/practice/components/writing-detail-modal'
import { WritingWorkspace } from '@/features/practice/components/writing-workspace'
import { WritingResultModal } from '@/features/practice/components/writing-result-modal'
import type {
  WritingExercise,
  WritingStats,
  WritingSubmission,
  WritingLevel,
} from '@/features/practice/types/writing-practice'

type SubTabType = 'ALL' | 'PART_1' | 'PART_2' | 'PART_3' | 'GENERAL'

const SUB_TABS: Array<{
  id: SubTabType
  label: string
  subLabel: string
  icon: typeof PenTool
}> = [
  {
    id: 'ALL',
    label: 'Tất Cả',
    subLabel: 'Tất cả bài tập',
    icon: Layers,
  },
  {
    id: 'PART_1',
    label: 'Mô tả ảnh',
    subLabel: 'Mô tả tranh',
    icon: ImageIcon,
  },
  {
    id: 'PART_2',
    label: 'Email',
    subLabel: 'Phản hồi email',
    icon: Mail,
  },
  {
    id: 'PART_3',
    label: 'Quan điểm',
    subLabel: 'Viết bài luận',
    icon: PenTool,
  },
  {
    id: 'GENERAL',
    label: 'Hoàn thành câu',
    subLabel: 'Luyện viết câu',
    icon: FileText,
  },
]

const LEVEL_FILTERS: Array<{ id: 'ALL' | WritingLevel; label: string }> = [
  { id: 'ALL', label: 'Tất cả cấp độ' },
  { id: 'BASIC', label: 'Cơ bản (A2)' },
  { id: 'INTERMEDIATE', label: 'Trung bình (B1-B2)' },
  { id: 'ADVANCED', label: 'Nâng cao (C1)' },
]

export default function WritingPracticeScreen() {
  const user = useAuthStore((state) => state.user)
  const userId = user?.user_id || user?.id || ''

  // Portal State
  const [activeTab, setActiveTab] = useState<SubTabType>('ALL')
  const [activeLevel, setActiveLevel] = useState<'ALL' | WritingLevel>('ALL')
  const [searchQuery, setSearchQuery] = useState('')

  // Modal State
  const [selectedExerciseForDetail, setSelectedExerciseForDetail] = useState<WritingExercise | null>(null)

  // Active Writing Session State
  const [activeWorkspaceExercise, setActiveWorkspaceExercise] = useState<WritingExercise | null>(null)
  const [workspaceTimeLimitSeconds, setWorkspaceTimeLimitSeconds] = useState<number>(0)
  const [parentSubmissionId, setParentSubmissionId] = useState<string | undefined>(undefined)
  const [versionNumber, setVersionNumber] = useState<number>(1)
  const [currentSubmission, setCurrentSubmission] = useState<WritingSubmission | null>(null)
  const [showResultModal, setShowResultModal] = useState<boolean>(false)

  // 1. Fetch Exercises List
  const {
    data: exercises = [],
    isLoading: isLoadingExercises,
    isError: isErrorExercises,
    refetch: refetchExercises,
  } = useWritingExercisesQuery()

  // 2. Fetch User's Past Submissions for Stats
  const { data: submissionsData } = useMyWritingSubmissionsQuery({ limit: 50 }, Boolean(userId))
  const submissions: WritingSubmission[] = submissionsData?.items || []

  // 3. Fetch Personalized Recommendations
  const { data: recData } = useWritingRecommendationsQuery(userId || null, 3, Boolean(userId))
  const recommendation = recData?.recommendations && recData.recommendations.length > 0
    ? recData.recommendations[0]
    : null

  // Calculate Stats
  const stats: WritingStats = useMemo(() => writingStats(submissions), [submissions])

  // Filter exercises
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // 1. Filter by Tab
      if (activeTab === 'PART_1' && ex.exercise_type !== 'DESCRIBE_PICTURE') return false
      if (activeTab === 'PART_2' && ex.exercise_type !== 'WRITE_EMAIL') return false
      if (activeTab === 'PART_3' && ex.exercise_type !== 'EXPRESS_OPINION') return false
      if (
        activeTab === 'GENERAL' &&
        ['DESCRIBE_PICTURE', 'WRITE_EMAIL', 'EXPRESS_OPINION'].includes(ex.exercise_type)
      ) {
        return false
      }

      // 2. Filter by Level
      if (activeLevel !== 'ALL' && ex.writing_level !== activeLevel) return false

      // 3. Filter by Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim()
        const matchTitle = (ex.title || '').toLowerCase().includes(query)
        const matchTitleVi = (ex.title_vi || '').toLowerCase().includes(query)
        const matchPrompt = (ex.prompt_vi || ex.prompt_en || '').toLowerCase().includes(query)
        const matchKeywords = (ex.keywords || []).some((kw) => kw.toLowerCase().includes(query))
        if (!matchTitle && !matchTitleVi && !matchPrompt && !matchKeywords) return false
      }

      return true
    })
  }, [exercises, activeTab, activeLevel, searchQuery])

  // Start Writing handler from Detail Modal
  const handleStartWriting = (exercise: WritingExercise, timeSeconds: number) => {
    setSelectedExerciseForDetail(null)
    setParentSubmissionId(undefined)
    setVersionNumber(1)
    setActiveWorkspaceExercise(exercise)
    setWorkspaceTimeLimitSeconds(timeSeconds)
  }

  // Handle recommendation tap
  const handleSelectRecommendation = (exerciseId: string) => {
    const found = exercises.find((e) => e.id === exerciseId)
    if (found) {
      setSelectedExerciseForDetail(found)
    }
  }

  // -------------------------------------------------------------------------
  // RENDER WORKSPACE SESSION
  // -------------------------------------------------------------------------
  if (activeWorkspaceExercise) {
    return (
      <WritingWorkspace
        key={`${userId}:${activeWorkspaceExercise.id}:${parentSubmissionId || "practice"}`}
        exercise={activeWorkspaceExercise}
        timeLimitSeconds={workspaceTimeLimitSeconds}
        parentSubmissionId={parentSubmissionId}
        versionNumber={versionNumber}
        onBack={() => {
          setActiveWorkspaceExercise(null)
          setWorkspaceTimeLimitSeconds(0)
          setParentSubmissionId(undefined)
          setVersionNumber(1)
        }}
        onFinish={(submission) => {
          setActiveWorkspaceExercise(null)
          setWorkspaceTimeLimitSeconds(0)
          setCurrentSubmission(submission)
          setShowResultModal(true)
          refetchExercises()
        }}
      />
    )
  }

  // -------------------------------------------------------------------------
  // RENDER WRITING PORTAL (HOME / DASHBOARD)
  // -------------------------------------------------------------------------
  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      {/* Top Header */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-sm font-black text-textPrimary">Luyện Viết Đa Dạng</Text>
          <Text className="text-[10px] text-textTertiary font-semibold" numberOfLines={1}>
            TOEIC Writing & giao tiếp thực tế
          </Text>
        </View>

        <View className="w-9" />
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-12"
      >
        {/* Hero Banner */}
        <View className="mx-4 mt-3 mb-4 rounded-3xl bg-orange-600 p-5 shadow-md overflow-hidden relative">
          <View className="flex-row items-center gap-1.5 bg-white/20 self-start px-2.5 py-1 rounded-full mb-2">
            <Sparkles size={12} color="#ffffff" />
            <Text className="text-[10px] font-black text-white uppercase tracking-wider">
              Phân Hệ Luyện Viết
            </Text>
          </View>

          <Text className="text-base font-black text-white leading-6 mb-1">
            Rèn Luyện Kỹ Năng Viết Tiếng Anh Đa Dạng
          </Text>
          <Text className="text-xs text-white/85 leading-4 font-medium">
            Luyện mô tả ảnh, phản hồi email, nêu quan điểm và hoàn thành câu. Chấm theo chuẩn của từng bài, kèm nhận xét sáu tiêu chí.
          </Text>
        </View>

        {/* Writing Stats & Recommendation Section */}
        <View className="px-4">
          <WritingStatsCard
            stats={stats}
            recommendation={recommendation}
            onSelectRecommendation={handleSelectRecommendation}
          />
        </View>

        {/* Sub-Tabs: Part 1, Part 2, Part 3, General */}
        <View className="mb-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2.5 px-4 py-1"
          >
            {SUB_TABS.map((tab) => {
              const isActive = activeTab === tab.id
              const TabIcon = tab.icon

              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.8}
                  className={`flex-row items-center gap-2 px-3.5 py-2.5 rounded-2xl border ${
                    isActive
                      ? 'bg-orange-600 border-orange-600 shadow-sm'
                      : 'bg-surface border-border'
                  }`}
                >
                  <TabIcon size={14} color={isActive ? '#ffffff' : theme.colors.textSecondary} />
                  <View>
                    <Text
                      className={`text-xs font-black ${
                        isActive ? 'text-white' : 'text-textPrimary'
                      }`}
                    >
                      {tab.label}
                    </Text>
                    <Text
                      className={`text-[9px] font-medium ${
                        isActive ? 'text-white/80' : 'text-textTertiary'
                      }`}
                    >
                      {tab.subLabel}
                    </Text>
                  </View>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Level Filter Chips */}
        <View className="mb-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 px-4"
          >
            {LEVEL_FILTERS.map((filter) => {
              const isSelected = activeLevel === filter.id
              return (
                <TouchableOpacity
                  key={filter.id}
                  onPress={() => setActiveLevel(filter.id)}
                  className={`px-3 py-1.5 rounded-xl border ${
                    isSelected
                      ? 'bg-orange-500/15 border-orange-500/40'
                      : 'bg-surface border-border'
                  }`}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-[11px] font-bold ${
                      isSelected ? 'text-orange-950 font-black' : 'text-textSecondary'
                    }`}
                  >
                    {filter.label}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Search Input Bar */}
        <View className="px-4 mb-4">
          <View className="flex-row items-center bg-surface border border-border/80 rounded-2xl px-3.5 py-2 shadow-2xs">
            <Search size={15} color={theme.colors.textTertiary} />
            <TextInput
              placeholder="Tìm kiếm bài viết theo từ khóa hoặc tiêu đề..."
              placeholderTextColor={theme.colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              className="flex-1 ml-2 text-xs text-textPrimary py-0.5"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text className="text-xs font-bold text-textTertiary">Xóa</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Exercises List Header */}
        <View className="px-4 mb-2.5 flex-row items-center justify-between">
          <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
            Danh Sách Bài Viết
          </Text>
          <Text className="text-[11px] font-bold text-textTertiary">
            {filteredExercises.length} bài tập
          </Text>
        </View>

        {/* Exercises List Cards */}
        {isLoadingExercises ? (
          <View className="items-center justify-center py-12">
            <ActivityIndicator size="large" color="#ea580c" />
            <Text className="text-xs text-textSecondary font-semibold mt-2">
              Đang tải danh sách bài tập viết...
            </Text>
          </View>
        ) : isErrorExercises ? (
          <View className="items-center justify-center px-8 py-12">
            <AlertCircle size={32} color={theme.colors.error} />
            <Text className="text-sm font-bold text-textPrimary mt-2">Không thể tải bài viết</Text>
            <TouchableOpacity
              onPress={() => refetchExercises()}
              className="mt-3 flex-row items-center gap-1.5 bg-orange-600 px-4 py-2 rounded-xl"
            >
              <RefreshCw size={14} color="#ffffff" />
              <Text className="text-xs font-bold text-white">Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : filteredExercises.length === 0 ? (
          <View className="items-center justify-center px-8 py-14">
            <View className="w-14 h-14 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
              <Inbox size={26} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-sm font-bold text-textPrimary">Chưa tìm thấy bài viết phù hợp</Text>
            <Text className="text-xs text-textSecondary text-center mt-1">
              Thử thay đổi bộ lọc cấp độ hoặc định dạng bài tập để xem thêm các bài viết khác.
            </Text>
          </View>
        ) : (
          <View className="px-4">
            {filteredExercises.map((exercise) => (
              <WritingExerciseCard
                key={exercise.id}
                exercise={exercise}
                onSelect={(ex) => setSelectedExerciseForDetail(ex)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Exercise Detail & Time Preset Modal */}
      <WritingDetailModal
        visible={Boolean(selectedExerciseForDetail)}
        exercise={selectedExerciseForDetail}
        onClose={() => setSelectedExerciseForDetail(null)}
        onStart={handleStartWriting}
      />

      {/* Result Modal with 6 Criteria, Grammar Errors, AI Upgraded Essay & Mistake Vault */}
      <WritingResultModal
        visible={showResultModal}
        submission={currentSubmission}
        exercise={
          currentSubmission?.exercise ||
          exercises.find((e) => e.id === currentSubmission?.exercise_id) ||
          null
        }
        onClose={() => {
          setShowResultModal(false)
          setCurrentSubmission(null)
          setParentSubmissionId(undefined)
          setVersionNumber(1)
        }}
        onTryAgain={() => {
          if (currentSubmission) {
            const ex =
              currentSubmission.exercise ||
              exercises.find((e) => e.id === currentSubmission.exercise_id)
            if (ex) {
              setShowResultModal(false)
              setParentSubmissionId(currentSubmission.id)
              setVersionNumber(2)
              setActiveWorkspaceExercise(ex)
              setWorkspaceTimeLimitSeconds(10 * 60)
            }
          }
        }}
        onReviewMistakes={() => {
          setShowResultModal(false)
          setCurrentSubmission(null)
          router.push({pathname:'/practice/mistakes',params:{section:'WRITING'}})
        }}
      />
    </SafeAreaView>
  )
}
