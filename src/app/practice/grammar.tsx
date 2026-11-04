// Màn hình Luyện tập Ngữ Pháp theo cấp độ CEFR (A1 - C1) & Tra cứu lý thuyết trên Mobile
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  BookCheck,
  BookOpen,
  Sparkles,
  Inbox,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useGrammarLevelsQuery,
  useGrammarTopicsQuery,
} from '@/features/practice/hooks/use.grammar.query'
import { grammarPracticeService } from '@/features/practice/services/grammar-practice.service'
import type {
  CEFRLevel,
  GrammarTabType,
  GrammarTopicItem,
  GrammarSession,
  GrammarSessionResult,
} from '@/features/practice/types/grammar-practice'
import { GrammarLevelSelector } from '@/features/practice/components/grammar-level-selector'
import { GrammarLevelBanner } from '@/features/practice/components/grammar-level-banner'
import { GrammarTopicCard } from '@/features/practice/components/grammar-topic-card'
import { GrammarHandbookList } from '@/features/practice/components/grammar-handbook-list'
import { ToeicTipsList } from '@/features/practice/components/toeic-tips-list'
import { GrammarWorkspace } from '@/features/practice/components/grammar-workspace'
import { GrammarResultModal } from '@/features/practice/components/grammar-result-modal'


export default function GrammarPracticeScreen() {
  const user = useAuthStore((s) => s.user)
  const userId = user?.user_id

  // Mode: 'practice' (Luyện tập) | 'handbook' (Tra cứu lý thuyết)
  const [activeTab, setActiveTab] = useState<GrammarTabType>('practice')
  const [selectedLevel, setSelectedLevel] = useState<CEFRLevel>('A1')
  const [startingTopicId, setStartingTopicId] = useState<string | null>(null)
  const [activeTopic, setActiveTopic] = useState<GrammarTopicItem | null>(null)
  const [activeSession, setActiveSession] = useState<GrammarSession | null>(null)
  const [sessionResult, setSessionResult] = useState<GrammarSessionResult | null>(null)
  const [showResultModal, setShowResultModal] = useState(false)

  // Query levels & topics
  const {
    data: levels = [],
    refetch: refetchLevels,
  } = useGrammarLevelsQuery(userId)

  const {
    data: topics = [],
    isLoading: isLoadingTopics,
    refetch: refetchTopics,
  } = useGrammarTopicsQuery(selectedLevel, userId, activeTab === 'practice')

  const currentLevelSummary = levels.find((l) => l.level === selectedLevel)

  // Khởi tạo bài tập luyện tập cho chủ điểm
  const handleStartPractice = async (topic: GrammarTopicItem) => {
    setStartingTopicId(topic._id)
    setActiveTopic(topic)
    try {
      const session = await grammarPracticeService.createSession({
        grammar_knowledge_id: topic._id,
        cefr_level: topic.cefr_level,
        question_count: 10,
        userId,
      })

      setActiveSession(session)
    } catch (error: any) {
      const msg = error?.response?.data?.message || error?.message || 'Không thể tạo phiên luyện tập'
      Alert.alert('Thông báo', msg)
    } finally {
      setStartingTopicId(null)
    }
  }

  // NẾU ĐANG CÓ PHIÊN LÀM BÀI: RENDER GRAMMAR WORKSPACE
  if (activeSession) {
    return (
      <SafeAreaView className="flex-1 bg-surfaceSubtle" edges={['top']}>
        <GrammarWorkspace
          session={activeSession}
          userId={userId}
          onClose={() => {
            setActiveSession(null)
            refetchLevels()
            refetchTopics()
          }}
          onFinish={(result) => {
            setActiveSession(null)
            setSessionResult(result)
            setShowResultModal(true)
            refetchLevels()
            refetchTopics()
          }}
          onRetry={() => {
            if (activeTopic) {
              handleStartPractice(activeTopic)
            } else if (activeSession.grammar_knowledge_id) {
              const currentTopic = topics.find((t) => t._id === activeSession.grammar_knowledge_id)
              if (currentTopic) {
                handleStartPractice(currentTopic)
              }
            }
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
          <Text className="text-sm font-black text-textPrimary">Ngữ Pháp & Tips TOEIC</Text>
          <Text className="text-[10px] text-textTertiary font-semibold" numberOfLines={1}>
            {activeTab === 'practice'
              ? `Luyện tập cấp độ CEFR (${selectedLevel})`
              : activeTab === 'handbook'
              ? '44 Chủ điểm ngữ pháp trọng điểm TOEIC'
              : 'Chiến thuật & Bí quyết tránh bẫy TOEIC 4 kỹ năng'}
          </Text>
        </View>

        <View className="w-9" />
      </View>

      {/* Main Tab Switcher: Luyện tập vs 44 Ngữ pháp vs Tips TOEIC */}
      <View className="flex-row p-2.5 bg-surface border-b border-border/60 gap-1.5">
        <TouchableOpacity
          onPress={() => setActiveTab('practice')}
          activeOpacity={0.8}
          className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 border ${
            activeTab === 'practice'
              ? 'bg-primary border-primary shadow-xs'
              : 'bg-surfaceSubtle border-border'
          }`}
        >
          <BookCheck
            size={14}
            color={activeTab === 'practice' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-black ${
              activeTab === 'practice' ? 'text-primaryForeground' : 'text-textSecondary'
            }`}
          >
            Luyện tập
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('handbook')}
          activeOpacity={0.8}
          className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 border ${
            activeTab === 'handbook'
              ? 'bg-primary border-primary shadow-xs'
              : 'bg-surfaceSubtle border-border'
          }`}
        >
          <BookOpen
            size={14}
            color={activeTab === 'handbook' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-black ${
              activeTab === 'handbook' ? 'text-primaryForeground' : 'text-textSecondary'
            }`}
          >
            44 Ngữ pháp
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('toeic_tips')}
          activeOpacity={0.8}
          className={`flex-1 py-2 rounded-xl flex-row items-center justify-center gap-1.5 border ${
            activeTab === 'toeic_tips'
              ? 'bg-primary border-primary shadow-xs'
              : 'bg-surfaceSubtle border-border'
          }`}
        >
          <Sparkles
            size={14}
            color={activeTab === 'toeic_tips' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-black ${
              activeTab === 'toeic_tips' ? 'text-primaryForeground' : 'text-textSecondary'
            }`}
          >
            Tips TOEIC
          </Text>
        </TouchableOpacity>
      </View>

      {/* Body Content */}
      {activeTab === 'practice' ? (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pt-3 pb-8"
        >
          {/* Level Selector A1 -> C1 */}
          <GrammarLevelSelector
            selectedLevel={selectedLevel}
            levels={levels}
            onSelectLevel={(lvl) => setSelectedLevel(lvl)}
          />

          {/* Current Level Summary Banner */}
          <GrammarLevelBanner
            levelSummary={currentLevelSummary}
            topicCount={topics.length}
          />

          {/* Topics List Header */}
          <View className="px-4 mb-2 flex-row items-center justify-between">
            <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
              Danh sách chủ điểm
            </Text>
            <Text className="text-[11px] font-bold text-textTertiary">
              {topics.length} chủ đề
            </Text>
          </View>

          {/* Topics Cards */}
          {isLoadingTopics ? (
            <View className="items-center justify-center py-12">
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text className="text-xs text-textSecondary font-semibold mt-2">
                Đang tải danh sách chủ đề ngữ pháp...
              </Text>
            </View>
          ) : topics.length === 0 ? (
            <View className="items-center justify-center px-8 py-14">
              <View className="w-14 h-14 rounded-3xl bg-surfaceSubtle items-center justify-center mb-3 border border-border">
                <Inbox size={26} color={theme.colors.textTertiary} />
              </View>
              <Text className="text-sm font-bold text-textPrimary">Chưa có bài tập</Text>
              <Text className="text-xs text-textSecondary text-center mt-1">
                Chưa có chủ điểm bài tập cho cấp độ {selectedLevel}. Vui lòng thử chọn cấp độ khác.
              </Text>
            </View>
          ) : (
            <View className="px-4">
              {topics.map((topic) => (
                <GrammarTopicCard
                  key={topic._id}
                  topic={topic}
                  isStarting={startingTopicId === topic._id}
                  onStartPractice={handleStartPractice}
                />
              ))}
            </View>
          )}
        </ScrollView>
      ) : activeTab === 'handbook' ? (
        <GrammarHandbookList />
      ) : (
        <ToeicTipsList />
      )}

      {/* Modal Kết Quả Phiên Luyện Nghe & Ngữ Pháp */}
      <GrammarResultModal
        visible={showResultModal}
        result={sessionResult}
        topicTitle={activeTopic?.name_vi || activeTopic?.name_en || 'Luyện tập ngữ pháp'}
        onClose={() => setShowResultModal(false)}
        onRetry={() => {
          setShowResultModal(false)
          if (activeTopic) {
            handleStartPractice(activeTopic)
          }
        }}
        onReviewMistakes={() => {
          setShowResultModal(false)
          router.push('/practice/mistakes' as any)
        }}
      />
    </SafeAreaView>
  )
}

