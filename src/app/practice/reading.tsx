// Màn hình chính Reading Practice với 4 Sub-Tabs & Modal Presets thời gian trên Mobile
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
import {
  ArrowLeft,
  BookOpen,
  FileText,
  Target,
  Layers,
  Sparkles,
  Inbox,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useReadingPassagesQuery, useReadingPassageDetailQuery } from '@/features/practice/hooks/use.reading.query'
import type {
  ReadingPassage,
  ReadingType,
  ReadingAttemptResultEnhanced,
} from '@/features/practice/types/reading-practice'
import { ReadingPassageCard } from '@/features/practice/components/reading-passage-card'
import { ReadingTimeModeModal } from '@/features/practice/components/reading-time-mode-modal'
import { ReadingWorkspace } from '@/features/practice/components/reading-workspace'
import { ReadingResultModal } from '@/features/practice/components/reading-result-modal'


const READING_TABS: Array<{
  id: ReadingType
  label: string
  subLabel: string
  icon: typeof BookOpen
  description: string
}> = [
  {
    id: 'PART_7',
    label: 'Part 7',
    subLabel: 'Tài liệu thực tế',
    icon: BookOpen,
    description: 'Đọc hiểu tài liệu công sở (Email, Notice, Article, Schedule...) kèm câu hỏi trắc nghiệm.',
  },
  {
    id: 'PART_6',
    label: 'Part 6',
    subLabel: 'Điền đoạn văn',
    icon: FileText,
    description: 'Điền từ, cụm từ hoặc câu hoàn chỉnh vào các vị trí đục lỗ [1], [2], [3] trong đoạn văn.',
  },
  {
    id: 'REAL_WORLD_TASK',
    label: 'Nhiệm Vụ',
    subLabel: 'Real-world Task',
    icon: Target,
    description: 'Đọc và lọc thông tin từ bộ thẻ dữ liệu thực tế để hoàn thành kịch bản nhiệm vụ được giao.',
  },
  {
    id: 'INFO_MATCHING',
    label: 'Ghép Nối',
    subLabel: 'Info Matching',
    icon: Layers,
    description: 'Đọc 4-5 đoạn thông tin ngắn [A], [B], [C], [D] và ghép phát biểu tương ứng chính xác.',
  },
]

export default function ReadingPracticeScreen() {

  const [activeTab, setActiveTab] = useState<ReadingType>('PART_7')
  const [selectedPassageId, setSelectedPassageId] = useState<string | null>(null)
  const [pendingPassage, setPendingPassage] = useState<ReadingPassage | null>(null)
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number>(0)
  const [attemptResult, setAttemptResult] = useState<ReadingAttemptResultEnhanced | null>(null)
  const [showResultModal, setShowResultModal] = useState<boolean>(false)

  // Fetch passages list for the active tab
  const { data: passagesData, isLoading, refetch } = useReadingPassagesQuery({
    reading_type: activeTab,
    limit: 20,
  })

  // Fetch detailed passage when selected
  const { data: detailedPassage } = useReadingPassageDetailQuery(
    selectedPassageId,
    Boolean(selectedPassageId)
  )

  const passages = passagesData?.passages || []

  const handleStartPractice = (passage: ReadingPassage) => {
    setPendingPassage(passage)
  }

  // NẾU ĐANG LÀM BÀI ĐỌC HIỂU: RENDER READING WORKSPACE
  if (selectedPassageId && detailedPassage && timeLimitSeconds > 0) {
    return (
      <SafeAreaView className="flex-1 bg-surfaceSubtle" edges={['top']}>
        <ReadingWorkspace
          passage={detailedPassage}
          timeLimitSeconds={timeLimitSeconds}
          onBack={() => {
            setSelectedPassageId(null)
            setTimeLimitSeconds(0)
            refetch()
          }}
          onFinish={(result) => {
            setSelectedPassageId(null)
            setTimeLimitSeconds(0)
            setAttemptResult(result)
            setShowResultModal(true)
            refetch()
          }}
        />
      </SafeAreaView>
    )
  }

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
          <Text className="text-sm font-black text-textPrimary">Luyện Đọc Đa Dạng</Text>
          <Text className="text-[10px] text-textTertiary font-semibold" numberOfLines={1}>
            TOEIC Part 6, Part 7 & Đọc hiểu thực tế
          </Text>
        </View>

        <View className="w-9" />
      </View>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false} contentContainerClassName="pb-10">
        {/* Hero Banner */}
        <View className="mx-4 mt-3 mb-4 rounded-3xl bg-primary p-5 shadow-md overflow-hidden relative">
          <View className="flex-row items-center gap-1.5 bg-white/15 self-start px-2.5 py-1 rounded-full mb-2">
            <Sparkles size={12} color="#ffffff" />
            <Text className="text-[10px] font-black text-white uppercase tracking-wider">
              Phân Hệ Luyện Đọc
            </Text>
          </View>

          <Text className="text-base font-black text-white leading-6 mb-1">
            Rèn Luyện Kỹ Năng Đọc Hiểu Thực Tế & TOEIC
          </Text>
          <Text className="text-xs text-white/80 leading-4 font-medium">
            Thực hành đọc hiểu tài liệu thực tế, giải quyết nhiệm vụ công sở và canh thời gian chuẩn thi TOEIC.
          </Text>
        </View>

        {/* 4 Main Sub-Tabs Horizontal Scroll */}
        <View className="mb-4">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2.5 px-4 py-1"
          >
            {READING_TABS.map((tab) => {
              const isActive = activeTab === tab.id
              const TabIcon = tab.icon

              return (
                <TouchableOpacity
                  key={tab.id}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.8}
                  className={`w-32 p-3.5 rounded-2xl border ${
                    isActive
                      ? 'bg-primary border-primary shadow-sm'
                      : 'bg-surface border-border/80'
                  }`}
                >
                  <View
                    className={`w-8 h-8 rounded-xl items-center justify-center mb-2 ${
                      isActive ? 'bg-white/20' : 'bg-primary/10'
                    }`}
                  >
                    <TabIcon size={16} color={isActive ? '#ffffff' : theme.colors.primary} />
                  </View>

                  <Text
                    className={`text-xs font-black mb-0.5 ${
                      isActive ? 'text-white' : 'text-textPrimary'
                    }`}
                  >
                    {tab.label}
                  </Text>
                  <Text
                    className={`text-[10px] font-medium leading-3 ${
                      isActive ? 'text-white/80' : 'text-textTertiary'
                    }`}
                  >
                    {tab.subLabel}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        {/* Active Tab Description Pill */}
        <View className="mx-4 mb-3 p-3 rounded-2xl bg-surfaceSubtle border border-border/60">
          <Text className="text-xs text-textSecondary leading-4 font-medium">
            {READING_TABS.find((t) => t.id === activeTab)?.description}
          </Text>
        </View>

        {/* Passages List Header */}
        <View className="px-4 mb-2.5 flex-row items-center justify-between">
          <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
            Danh Sách Bài Đọc
          </Text>
          <Text className="text-[11px] font-bold text-textTertiary">
            {passages.length} bài đọc
          </Text>
        </View>

        {/* Passages List Cards */}
        {isLoading ? (
          <View className="items-center justify-center py-12">
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text className="text-xs text-textSecondary font-semibold mt-2">
              Đang tải danh sách bài đọc...
            </Text>
          </View>
        ) : passages.length === 0 ? (
          <View className="items-center justify-center px-8 py-14">
            <View className="w-14 h-14 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
              <Inbox size={26} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-sm font-bold text-textPrimary">Chưa có bài đọc nào</Text>
            <Text className="text-xs text-textSecondary text-center mt-1">
              Hệ thống sẽ cập nhật thêm các bài đọc mới theo định dạng này trong thời gian tới.
            </Text>
          </View>
        ) : (
          <View className="px-4">
            {passages.map((passage) => (
              <ReadingPassageCard
                key={passage._id || passage.id}
                passage={passage}
                onStartPractice={handleStartPractice}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Time Mode Preset Modal */}
      {pendingPassage ? (
        <ReadingTimeModeModal
          visible={Boolean(pendingPassage)}
          questionCount={pendingPassage.questions?.length || 4}
          onSelect={(mode, totalSeconds) => {
            setTimeLimitSeconds(totalSeconds)
            setSelectedPassageId(pendingPassage._id || pendingPassage.id || null)
            setPendingPassage(null)
          }}
          onCancel={() => setPendingPassage(null)}
        />
      ) : null}

      {/* Result Modal with 8 Skills Breakdown, Wrong Answers & AI Explanation */}
      <ReadingResultModal
        visible={showResultModal}
        result={attemptResult}
        onClose={() => {
          setShowResultModal(false)
          setAttemptResult(null)
          setSelectedPassageId(null)
        }}
        onRetry={() => {
          if (attemptResult?.passage_id) {
            setShowResultModal(false)
            setSelectedPassageId(attemptResult.passage_id)
            setTimeLimitSeconds(240)
            setAttemptResult(null)
          } else {
            setShowResultModal(false)
            setAttemptResult(null)
          }
        }}
        onReviewMistakes={() => {
          setShowResultModal(false)
          setAttemptResult(null)
          router.push('/practice/mistakes' as any)
        }}
      />
    </SafeAreaView>
  )
}

