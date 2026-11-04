// Màn hình luyện nghe Listening tích hợp Hub Portal 6 Phân Hệ TOEIC, Danh mục bài nghe, Workspace Part 1, 2, 3, 4, Dictation và Phiên Bấm Giờ Timed Session
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  AlertCircle,
  RefreshCw,
  LayoutDashboard,
  Layers,
  Headphones,
  Timer,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useListeningExercisesQuery } from '@/features/practice/hooks/use.practice.query'
import { type BackendListeningExercise } from '@/features/practice/services/practice.service'
import type {
  ListeningTabType,
  Part1Item,
  Part2Item,
  Part3Item,
  Part4Item,
  DictationItem,
  ListeningAttempt,
} from '@/features/practice/types/listening-practice'
import { ListeningHubHome } from '@/features/practice/components/listening-hub-home'
import { ListeningExerciseList } from '@/features/practice/components/listening-exercise-list'
import { ListeningPart1Workspace } from '@/features/practice/components/listening-part1-workspace'
import { ListeningPart2Workspace } from '@/features/practice/components/listening-part2-workspace'
import { ListeningConversationWorkspace } from '@/features/practice/components/listening-conversation-workspace'
import { ListeningSegmentedDictationWorkspace } from '@/features/practice/components/listening-segmented-dictation-workspace'
import { ListeningResultModal } from '@/features/practice/components/listening-result-modal'

type ListeningMainTab = 'home' | 'list' | 'workspace'

export default function ListeningPracticeScreen() {
  const { t } = useTranslation()
  const [activeMainTab, setActiveMainTab] = useState<ListeningMainTab>('home')
  const [selectedSubTab, setSelectedSubTab] = useState<ListeningTabType>('PART_1')

  const { data: exercises, isLoading, isError, refetch } = useListeningExercisesQuery()
  const [selectedExercise, setSelectedExercise] = useState<BackendListeningExercise | null>(null)
  const [selectedPart1Item, setSelectedPart1Item] = useState<Part1Item | null>(null)
  const [selectedPart2Item, setSelectedPart2Item] = useState<Part2Item | null>(null)
  const [selectedPart3Item, setSelectedPart3Item] = useState<Part3Item | null>(null)
  const [selectedPart4Item, setSelectedPart4Item] = useState<Part4Item | null>(null)
  const [selectedDictationItem, setSelectedDictationItem] = useState<DictationItem | null>(null)
  const [completedAttempt, setCompletedAttempt] = useState<ListeningAttempt | null>(null)
  const [showResultModal, setShowResultModal] = useState(false)

  // Quản lý Phiên Luyện Nghe Bấm Giờ (Timed Session)
  const [sessionSecondsRemaining, setSessionSecondsRemaining] = useState<number | null>(null)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)

  // Bộ đếm thời gian cho Session
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (sessionSecondsRemaining !== null && sessionSecondsRemaining > 0) {
      interval = setInterval(() => {
        setSessionSecondsRemaining((prev) => {
          if (prev && prev > 1) return prev - 1
          return 0
        })
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [sessionSecondsRemaining])

  const clearSelectedItems = () => {
    setSelectedPart1Item(null)
    setSelectedPart2Item(null)
    setSelectedPart3Item(null)
    setSelectedPart4Item(null)
    setSelectedDictationItem(null)
    setSelectedExercise(null)
  }


  const handleSelectFromList = (tabType: ListeningTabType, item: any) => {
    setSelectedSubTab(tabType)
    clearSelectedItems()

    if (tabType === 'PART_1') {
      setSelectedPart1Item(item)
      setActiveMainTab('workspace')
      return
    }

    if (tabType === 'PART_2') {
      setSelectedPart2Item(item)
      setActiveMainTab('workspace')
      return
    }

    if (tabType === 'PART_3') {
      setSelectedPart3Item(item)
      setActiveMainTab('workspace')
      return
    }

    if (tabType === 'PART_4') {
      setSelectedPart4Item(item)
      setActiveMainTab('workspace')
      return
    }

    if (tabType === 'DICTATION') {
      setSelectedDictationItem(item)
      setActiveMainTab('workspace')
      return
    }

    // Topic hoặc bài nghe tổng hợp
    const mapped: BackendListeningExercise = {
      _id: item._id,
      title: item.title,
      title_vi: item.title_vi || item.title,
      description: item.description || item.transcript || '',
      description_vi: item.description_vi || item.transcript_vi || '',
      domain: 'TOEIC',
      toeic_part: 1,
      media_id: item.audio_url || item.media_id || '',
      media_type: 'AUDIO',
      duration_seconds: item.duration_seconds || item.audio_duration_seconds || 30,
      transcript: item.transcript || item.title || '',
      transcript_vi: item.transcript_vi,
      difficulty_level: item.difficulty_level || 'MEDIUM',
      cefr_level: item.cefr_level || 'B1',
      status: 'ACTIVE',
    }
    setSelectedExercise(mapped)
    setActiveMainTab('workspace')
  }

  const handleStartTimedSession = (minutes: number) => {
    setSessionSecondsRemaining(minutes * 60)
    setActiveMainTab('list')
  }

  const formatSeconds = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60)
    const secs = Math.floor(totalSecs % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('practice.preparingDictation')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.cannotLoadListening')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.checkNetworkRetry')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-primary px-6 py-3 rounded-2xl shadow-sm gap-2"
          onPress={() => refetch()}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header Điều hướng & 3 Chế độ Tab */}
      <View className="bg-surface border-b border-border/70">
        <View className="flex-row items-center justify-between px-4 py-2.5">
          <TouchableOpacity
            onPress={() => {
              if (activeMainTab !== 'home') {
                setActiveMainTab('home')
              } else {
                router.back()
              }
            }}
            className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View className="flex-1 items-center mx-2">
            <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
              {activeMainTab === 'home'
                ? 'Trung Tâm Luyện Nghe TOEIC'
                : activeMainTab === 'list'
                ? 'Danh Mục 6 Phân Hệ Nghe'
                : selectedPart1Item
                ? selectedPart1Item.title_vi || selectedPart1Item.title
                : selectedPart2Item
                ? selectedPart2Item.title_vi || selectedPart2Item.title
                : selectedPart3Item
                ? selectedPart3Item.title_vi || selectedPart3Item.title
                : selectedPart4Item
                ? selectedPart4Item.title_vi || selectedPart4Item.title
                : activeExercise?.title || 'Phòng Luyện Nghe'}
            </Text>
            <Text className="text-[11px] text-textTertiary font-medium">
              {activeMainTab === 'workspace'
                ? selectedPart1Item
                  ? 'Part 1: Photographs (Tranh)'
                  : selectedPart2Item
                  ? 'Part 2: Question & Response'
                  : selectedPart3Item
                  ? 'Part 3: Conversations (3 câu hỏi)'
                  : selectedPart4Item
                  ? 'Part 4: Short Talks (3 câu hỏi)'
                  : `Part ${activeExercise?.toeic_part ?? 1} • Dictation`
                : 'Luyện nghe phản xạ & Chép chính tả'}
            </Text>
          </View>

          {/* Badge Đếm Ngược Session nếu đang trong phiên bấm giờ */}
          {sessionSecondsRemaining !== null && sessionSecondsRemaining > 0 ? (
            <View className="flex-row items-center gap-1 bg-rose-500/10 px-2 py-1 rounded-xl border border-rose-500/20">
              <Timer size={13} color="#f43f5e" />
              <Text className="text-[11px] font-black text-rose-600">
                {formatSeconds(sessionSecondsRemaining)}
              </Text>
            </View>
          ) : (
            <View className="w-9" />
          )}
        </View>

        {/* 3 Tabs Navigation Bar */}
        <View className="flex-row px-4 pb-2.5 pt-1 gap-2">
          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeMainTab === 'home'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveMainTab('home')}
            activeOpacity={0.8}
          >
            <LayoutDashboard
              size={14}
              color={activeMainTab === 'home' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-xs font-bold ml-1.5 ${
                activeMainTab === 'home' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Tổng quan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeMainTab === 'list'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveMainTab('list')}
            activeOpacity={0.8}
          >
            <Layers
              size={14}
              color={activeMainTab === 'list' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-xs font-bold ml-1.5 ${
                activeMainTab === 'list' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Bài tập (6 Tabs)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeMainTab === 'workspace'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveMainTab('workspace')}
            activeOpacity={0.8}
          >
            <Headphones
              size={14}
              color={activeMainTab === 'workspace' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-xs font-bold ml-1.5 ${
                activeMainTab === 'workspace' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >
              Luyện nghe
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Render View theo Tab được chọn */}
      {activeMainTab === 'home' && (
        <ListeningHubHome
          onSelectTab={(tab) => {
            setSelectedSubTab(tab)
            setActiveMainTab('list')
          }}
          onStartSession={handleStartTimedSession}
        />
      )}

      {activeMainTab === 'list' && (
        <ListeningExerciseList
          initialTab={selectedSubTab}
          onSelectExercise={handleSelectFromList}
        />
      )}

      {activeMainTab === 'workspace' && (
        <View className="flex-1">
          {/* 1. Nếu là TOEIC Part 1: Render ListeningPart1Workspace */}
          {selectedPart1Item ? (
            <ListeningPart1Workspace
              exercise={selectedPart1Item}
              onBack={() => {
                setSelectedPart1Item(null)
                setActiveMainTab('list')
              }}
            />
          ) : selectedPart2Item ? (
            /* 2. Nếu là TOEIC Part 2: Render ListeningPart2Workspace */
            <ListeningPart2Workspace
              exercise={selectedPart2Item}
              onBack={() => {
                setSelectedPart2Item(null)
                setActiveMainTab('list')
              }}
            />
          ) : selectedPart3Item ? (
            /* 3. Nếu là TOEIC Part 3: Render ListeningConversationWorkspace (Part 3) */
            <ListeningConversationWorkspace
              exercise={selectedPart3Item}
              isPart4={false}
              onBack={() => {
                setSelectedPart3Item(null)
                setActiveMainTab('list')
              }}
            />
          ) : selectedPart4Item ? (
            /* 4. Nếu là TOEIC Part 4: Render ListeningConversationWorkspace (Part 4) */
            <ListeningConversationWorkspace
              exercise={selectedPart4Item}
              isPart4={true}
              onBack={() => {
                setSelectedPart4Item(null)
                setActiveMainTab('list')
              }}
            />
          ) : (
            /* 5. Không gian Chép Chính Tả Phân Đoạn Thông Minh (Segmented Dictation) */
            <ListeningSegmentedDictationWorkspace
              item={selectedDictationItem || selectedExercise || activeExercise}
              onBack={() => {
                setSelectedDictationItem(null)
                setSelectedExercise(null)
                setActiveMainTab('list')
              }}
              onFinish={(attempt) => {
                setCompletedAttempt(attempt)
                setShowResultModal(true)
              }}
            />
          )}
        </View>
      )}

      {/* Modal Kết Quả Luyện Nghe & Phân Tích AI */}
      <ListeningResultModal
        visible={showResultModal}
        attempt={completedAttempt}
        exerciseTitle={
          selectedDictationItem?.title ||
          selectedPart1Item?.title ||
          selectedPart2Item?.title ||
          selectedPart3Item?.title ||
          selectedPart4Item?.title ||
          selectedExercise?.title ||
          'Luyện nghe'
        }
        onClose={() => {
          setShowResultModal(false)
          setActiveMainTab('list')
        }}
        onRetry={() => {
          setShowResultModal(false)
        }}
        onNext={() => {
          setShowResultModal(false)
          setActiveMainTab('list')
        }}
      />
    </SafeAreaView>
  )
}

