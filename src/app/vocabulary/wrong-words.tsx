// Màn hình quản lý bộ sưu tập từ vựng hay sai và tiến độ phục hồi từ trên mobile
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  TextInput,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  ArrowLeft,
  AlertTriangle,
  Play,
  RotateCcw,
  CheckCircle2,
  Volume2,
  Search,
  BookOpen,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'

export default function WrongWordsScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'RECOVERED' | 'ALL'>('ACTIVE')
  const [searchQuery, setSearchQuery] = useState('')
  const [isStartingReview, setIsStartingReview] = useState(false)
  const { playPronunciation } = useImperativeAudioPlayer()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vocabulary', 'wrong-words', activeTab, searchQuery],
    queryFn: () =>
      vocabularyService.getWrongWords({
        status: activeTab,
        search: searchQuery.trim() || undefined,
        limit: 50,
      }),
    staleTime: 30 * 1000,
  })

  const items = data?.items || []
  const pagination = data?.pagination || { quota_used: 0, max_quota: 100, total: 0 }

  const handlePlayAudio = (word?: string, url?: string) => {
    if (!word && !url) return
    void playPronunciation({ word, accent: 'us', audioUrl: url })
  }

  const handleStartReview = async () => {
    if (items.length === 0) return
    try {
      setIsStartingReview(true)
      const session = await vocabularyService.startLearningSession({
        source_type: 'WRONG_WORDS',
        session_type: 'REVIEW',
        session_size: Math.min(items.length, 20),
      })
      if (session?.session_id) {
        router.push({
          pathname: '/vocabulary/srs-review',
          params: { sessionId: session.session_id, mode: 'WRONG_WORDS' },
        })
      }
    } catch {
      showToast({
        title: t('common.error'),
        message: isVi
          ? 'Không thể khởi tạo phiên ôn tập từ sai. Vui lòng thử lại sau.'
          : 'Unable to start a wrong-words review session. Please try again later.',
        type: 'error',
      })
    } finally {
      setIsStartingReview(false)
    }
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
          <Text className="text-base font-black text-textPrimary">
            {isVi ? 'Sổ Tay Từ Hay Sai' : 'Wrong Words Notebook'}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">Wrong Words Collection</Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-rose-500/10 items-center justify-center border border-rose-500/20">
          <AlertTriangle size={18} color="#f43f5e" />
        </View>
      </View>

      <View className="p-4 gap-3 bg-surface border-b border-border/60">
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={14} color={theme.colors.primary} />
            <Text className="text-xs font-bold text-textSecondary">
              {isVi
                ? `Hạn mức lưu trữ: ${pagination.quota_used} / ${pagination.max_quota} từ`
                : `Storage quota: ${pagination.quota_used} / ${pagination.max_quota} words`}
            </Text>
          </View>
          <Text className="text-xs font-bold text-primary">
            {isVi
              ? `${pagination.total} từ ghi nhận`
              : `${pagination.total} ${pagination.total === 1 ? 'word' : 'words'} tracked`}
          </Text>
        </View>

        <AnimatedSegmentedControl
          compact
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'ACTIVE' as const, label: isVi ? 'Cần khắc phục' : 'Needs Review' },
            { value: 'RECOVERED' as const, label: isVi ? 'Đã sửa' : 'Recovered' },
            { value: 'ALL' as const, label: isVi ? 'Tất cả' : 'All' },
          ]}
        />

        <View className="flex-row items-center bg-surfaceSubtle px-3 py-2 rounded-xl border border-border">
          <Search size={15} color={theme.colors.textTertiary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={isVi ? 'Tìm kiếm từ sai...' : 'Search wrong words...'}
            placeholderTextColor={theme.colors.textTertiary}
            className="flex-1 ml-2 text-xs text-textPrimary font-medium p-0"
          />
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="text-xs text-textTertiary mt-2 font-medium">
            {isVi ? 'Đang tải danh sách từ sai...' : 'Loading wrong words...'}
          </Text>
        </View>
      ) : items.length === 0 ? (
        <View className="flex-1 items-center justify-center p-8">
          <CheckCircle2 size={40} color="#10b981" />
          <Text className="text-sm font-black text-textPrimary mt-3 text-center">
            {activeTab === 'ACTIVE'
              ? isVi
                ? 'Không có từ nào cần khắc phục!'
                : 'No words left to fix!'
              : isVi
                ? 'Chưa có dữ liệu từ sai'
                : 'No wrong words yet'}
          </Text>
          <Text className="text-xs text-textTertiary mt-1 text-center">
            {activeTab === 'ACTIVE'
              ? isVi
                ? 'Tất cả các từ bạn làm sai trước đây đều đã được phục hồi thành công.'
                : 'All words you previously missed have been recovered.'
              : isVi
                ? 'Khi bạn chọn sai đáp án trong quá trình luyện tập, hệ thống sẽ tự động lưu vào đây.'
                : 'Words you miss during practice will automatically be saved here.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item._id || item.lexical_item_id}
          contentContainerClassName="p-4 gap-3 pb-24"
          renderItem={({ item }) => (
            <View className="bg-surface rounded-2xl p-4 border border-border shadow-xs">
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-2">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-base font-black text-textPrimary">{item.word}</Text>
                    {item.part_of_speech ? (
                      <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border">
                        <Text className="text-[10px] font-bold text-textTertiary">{item.part_of_speech}</Text>
                      </View>
                    ) : null}
                    {item.is_recovered ? (
                      <View className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/30">
                        <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                          {isVi ? 'Đã sửa' : 'Recovered'}
                        </Text>
                      </View>
                    ) : (
                      <View className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/20">
                        <Text className="text-[10px] font-black text-rose-500">
                          {isVi ? `Sai ${item.error_count} lần` : `Missed ${item.error_count}x`}
                        </Text>
                      </View>
                    )}
                  </View>

                  {item.ipa ? (
                    <Text className="text-xs text-textTertiary font-medium mt-0.5">{item.ipa}</Text>
                  ) : null}

                  <Text className="text-xs font-bold text-textSecondary mt-1.5 leading-snug">
                    {item.meaning_vi}
                  </Text>
                </View>

                {item.audio_url || item.word ? (
                  <TouchableOpacity
                    onPress={() => handlePlayAudio(item.word, item.audio_url)}
                    className="w-8 h-8 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
                  >
                    <Volume2 size={16} color={theme.colors.primary} />
                  </TouchableOpacity>
                ) : null}
              </View>

              <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-border/60">
                <Text className="text-[11px] text-textTertiary">
                  {isVi
                    ? `Tiến độ phục hồi: ${item.recovery_streak || 0}/2 lần đúng liên tiếp`
                    : `Recovery progress: ${item.recovery_streak || 0}/2 correct in a row`}
                </Text>
                <View className="flex-row gap-1">
                  {[0, 1].map((step) => (
                    <View
                      key={step}
                      className={`w-3.5 h-1.5 rounded-full ${
                        (item.recovery_streak || 0) > step ? 'bg-emerald-500' : 'bg-border'
                      }`}
                    />
                  ))}
                </View>
              </View>
            </View>
          )}
        />
      )}

      {items.length > 0 && activeTab === 'ACTIVE' && (
        <View className="absolute bottom-0 left-0 right-0 p-4 bg-surface/95 border-t border-border shadow-lg">
          <TouchableOpacity
            onPress={handleStartReview}
            disabled={isStartingReview}
            activeOpacity={0.85}
            className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl bg-primary shadow-sm"
          >
            {isStartingReview ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <RotateCcw size={17} color="#ffffff" />
                <Text className="text-xs font-black text-white">
                  {isVi
                    ? `Bắt đầu ôn tập ${Math.min(items.length, 20)} từ sai`
                    : `Review ${Math.min(items.length, 20)} wrong ${Math.min(items.length, 20) === 1 ? 'word' : 'words'}`}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  )
}
