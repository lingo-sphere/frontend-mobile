// Component danh sách câu hỏi thường gặp dạng accordion hiển thị và lưu lượt đánh giá hữu ích vào cơ sở dữ liệu
import { useMemo, useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native'
import { ChevronDown, ChevronUp, HelpCircle, ThumbsUp, ThumbsDown } from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  SUPPORT_CATEGORIES,
  SUPPORT_FAQS,
  SupportCategoryTab,
} from '@/features/support/data/support-faq.data'
import {
  useSupportFaqVotesQuery,
  useVoteSupportFaqMutation,
} from '@/features/support/hooks/use.support-faq.query'
import type { FaqVoteType, SupportFaqVoteSummary } from '@/features/support/schemas/support-faq.schema'

interface SupportFaqListProps {
  searchQuery: string
  isEnglish: boolean
}

export function SupportFaqList({ searchQuery, isEnglish }: SupportFaqListProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const [activeCategory, setActiveCategory] = useState<SupportCategoryTab['id']>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [pendingFaqId, setPendingFaqId] = useState<string | null>(null)

  const { data: voteSummaries = [] } = useSupportFaqVotesQuery()
  const voteMutation = useVoteSupportFaqMutation()

  const voteMap = useMemo(() => {
    const map = new Map<string, SupportFaqVoteSummary>()
    for (const item of voteSummaries) {
      map.set(item.faq_id, item)
    }
    return map
  }, [voteSummaries])

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  const handleVote = async (faqId: string, voteType: FaqVoteType) => {
    if (!isAuthenticated) {
      showToast({
        type: 'warning',
        message: isEnglish
          ? 'Please sign in to rate this answer.'
          : 'Vui lòng đăng nhập để đánh giá câu trả lời này.',
      })
      return
    }
    if (pendingFaqId === faqId) return

    setPendingFaqId(faqId)
    try {
      const updated = await voteMutation.mutateAsync({ faqId, voteType })
      showToast({
        type: 'success',
        message: updated.user_vote
          ? isEnglish
            ? 'Thank you for your feedback!'
            : 'Đã lưu đánh giá của bạn!'
          : isEnglish
            ? 'Your vote has been removed.'
            : 'Đã hủy đánh giá của bạn.',
      })
    } catch {
      showToast({
        type: 'error',
        message: isEnglish
          ? 'Could not save your feedback. Please try again.'
          : 'Không thể lưu đánh giá lúc này. Vui lòng thử lại.',
      })
    } finally {
      setPendingFaqId((prev) => (prev === faqId ? null : prev))
    }
  }

  const normalizedQuery = searchQuery.trim().toLowerCase()

  const filteredFaqs = SUPPORT_FAQS.filter((item) => {
    const matchCategory = activeCategory === 'all' || item.category === activeCategory
    if (!matchCategory) return false

    if (!normalizedQuery) return true

    const question = (isEnglish ? item.questionEn : item.questionVi).toLowerCase()
    const answer = (isEnglish ? item.answerEn : item.answerVi).toLowerCase()
    const tags = item.tags.join(' ').toLowerCase()

    return question.includes(normalizedQuery) || answer.includes(normalizedQuery) || tags.includes(normalizedQuery)
  })

  return (
    <View style={{ marginBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, marginBottom: 12 }}>
        <Text style={{ fontSize: 13, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.5, color: '#0F172A' }}>
          {isEnglish ? 'Frequently Asked Questions' : 'Câu hỏi thường gặp'}
        </Text>
        <View style={{ backgroundColor: '#EEF2FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 }}>
          <Text style={{ fontSize: 11, fontWeight: '800', color: '#2B35CE' }}>
            {filteredFaqs.length} {isEnglish ? 'articles' : 'chủ đề'}
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 2, paddingBottom: 4 }}
        style={{ marginBottom: 14 }}
      >
        {SUPPORT_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setActiveCategory(cat.id)}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 9999,
                backgroundColor: isActive ? '#2B35CE' : '#ffffff',
                borderWidth: 1,
                borderColor: isActive ? '#2B35CE' : '#E2E8F0',
                shadowColor: '#000000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: isActive ? 0.2 : 0.03,
                shadowRadius: 4,
                elevation: isActive ? 3 : 1,
              }}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: isActive ? '900' : '600',
                  color: isActive ? '#ffffff' : '#64748B',
                }}
              >
                {isEnglish ? cat.labelEn : cat.labelVi}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {filteredFaqs.length === 0 ? (
        <View
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 24,
            padding: 32,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              backgroundColor: '#EEF2FF',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}
          >
            <HelpCircle size={26} color="#2B35CE" />
          </View>
          <Text style={{ fontSize: 14, fontWeight: '900', color: '#0F172A', marginBottom: 4 }}>
            {isEnglish ? 'No questions found' : 'Không tìm thấy câu hỏi phù hợp'}
          </Text>
          <Text style={{ fontSize: 12, color: '#94A3B8', textAlign: 'center', maxWidth: 260, lineHeight: 18 }}>
            {isEnglish
              ? 'Try using different keywords or tap "Submit Ticket" to ask us directly.'
              : 'Hãy thử tìm từ khóa khác hoặc bấm "Gửi yêu cầu" để đặt câu hỏi trực tiếp cho đội ngũ LingoSphere.'}
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredFaqs.map((faq) => {
            const isExpanded = expandedId === faq.id
            const question = isEnglish ? faq.questionEn : faq.questionVi
            const answer = isEnglish ? faq.answerEn : faq.answerVi
            const voteStats = voteMap.get(faq.id)
            const likeCount = voteStats?.like_count ?? 0
            const dislikeCount = voteStats?.dislike_count ?? 0
            const userVote = voteStats?.user_vote ?? null
            const isLiked = userVote === 'LIKE'
            const isDisliked = userVote === 'DISLIKE'
            const isUpdatingThisFaq = pendingFaqId === faq.id

            return (
              <View
                key={faq.id}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: 20,
                  borderWidth: 1,
                  borderColor: isExpanded ? 'rgba(43, 53, 206, 0.35)' : '#F1F5F9',
                  overflow: 'hidden',
                  elevation: isExpanded ? 4 : 1,
                  shadowColor: isExpanded ? '#2B35CE' : '#000000',
                  shadowOffset: { width: 0, height: isExpanded ? 4 : 1 },
                  shadowOpacity: isExpanded ? 0.12 : 0.03,
                  shadowRadius: isExpanded ? 8 : 4,
                }}
              >
                <TouchableOpacity
                  onPress={() => toggleExpand(faq.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: 16,
                  }}
                  activeOpacity={0.7}
                >
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 12,
                      backgroundColor: isExpanded ? '#EEF2FF' : '#F8FAFC',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 12,
                    }}
                  >
                    <HelpCircle size={18} color={isExpanded ? '#2B35CE' : '#94A3B8'} />
                  </View>

                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: isExpanded ? '900' : '700',
                      color: isExpanded ? '#2B35CE' : '#0F172A',
                      lineHeight: 19,
                      marginRight: 10,
                    }}
                  >
                    {question}
                  </Text>

                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      backgroundColor: isExpanded ? '#EEF2FF' : '#F1F5F9',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {isExpanded ? (
                      <ChevronUp size={16} color="#2B35CE" strokeWidth={2.5} />
                    ) : (
                      <ChevronDown size={16} color="#94A3B8" strokeWidth={2.2} />
                    )}
                  </View>
                </TouchableOpacity>

                {isExpanded && (
                  <View
                    style={{
                      paddingHorizontal: 16,
                      paddingBottom: 16,
                      paddingTop: 4,
                      borderTopWidth: 1,
                      borderTopColor: '#F1F5F9',
                      backgroundColor: 'rgba(248, 250, 252, 0.75)',
                    }}
                  >
                    <Text style={{ fontSize: 13, lineHeight: 21, color: '#475569', fontWeight: '500', marginTop: 4 }}>
                      {answer}
                    </Text>

                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginTop: 14,
                        paddingTop: 12,
                        borderTopWidth: 1,
                        borderTopColor: '#E2E8F0',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: '#94A3B8', flex: 1 }}>
                        {isEnglish ? 'Was this answer helpful?' : 'Câu trả lời có hữu ích không?'}
                      </Text>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <TouchableOpacity
                          onPress={() => void handleVote(faq.id, 'LIKE')}
                          disabled={isUpdatingThisFaq}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 11,
                            paddingVertical: 6,
                            borderRadius: 10,
                            backgroundColor: isLiked ? '#2B35CE' : '#EEF2FF',
                            borderWidth: 1,
                            borderColor: isLiked ? '#2B35CE' : 'rgba(43, 53, 206, 0.25)',
                            opacity: isUpdatingThisFaq ? 0.65 : 1,
                          }}
                          activeOpacity={0.75}
                        >
                          {isUpdatingThisFaq ? (
                            <ActivityIndicator size="small" color={isLiked ? '#ffffff' : '#2B35CE'} />
                          ) : (
                            <ThumbsUp
                              size={12}
                              color={isLiked ? '#ffffff' : '#2B35CE'}
                              fill={isLiked ? '#ffffff' : 'transparent'}
                            />
                          )}
                          <Text style={{ fontSize: 11, fontWeight: '800', color: isLiked ? '#ffffff' : '#2B35CE' }}>
                            {isEnglish ? 'Yes' : 'Có'}
                          </Text>
                          <View
                            style={{
                              backgroundColor: isLiked ? 'rgba(255, 255, 255, 0.22)' : 'rgba(43, 53, 206, 0.12)',
                              paddingHorizontal: 6,
                              paddingVertical: 1,
                              borderRadius: 9999,
                              minWidth: 20,
                              alignItems: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '900', color: isLiked ? '#ffffff' : '#2B35CE' }}>
                              {likeCount}
                            </Text>
                          </View>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => void handleVote(faq.id, 'DISLIKE')}
                          disabled={isUpdatingThisFaq}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            paddingHorizontal: 11,
                            paddingVertical: 6,
                            borderRadius: 10,
                            backgroundColor: isDisliked ? '#E11D48' : '#FFF1F2',
                            borderWidth: 1,
                            borderColor: isDisliked ? '#E11D48' : 'rgba(225, 29, 72, 0.25)',
                            opacity: isUpdatingThisFaq ? 0.65 : 1,
                          }}
                          activeOpacity={0.75}
                        >
                          <ThumbsDown
                            size={12}
                            color={isDisliked ? '#ffffff' : '#E11D48'}
                            fill={isDisliked ? '#ffffff' : 'transparent'}
                          />
                          <Text style={{ fontSize: 11, fontWeight: '800', color: isDisliked ? '#ffffff' : '#E11D48' }}>
                            {isEnglish ? 'No' : 'Không'}
                          </Text>
                          <View
                            style={{
                              backgroundColor: isDisliked ? 'rgba(255, 255, 255, 0.22)' : 'rgba(225, 29, 72, 0.12)',
                              paddingHorizontal: 6,
                              paddingVertical: 1,
                              borderRadius: 9999,
                              minWidth: 20,
                              alignItems: 'center',
                            }}
                          >
                            <Text style={{ fontSize: 10, fontWeight: '900', color: isDisliked ? '#ffffff' : '#E11D48' }}>
                              {dislikeCount}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )
          })}
        </View>
      )}
    </View>
  )
}
