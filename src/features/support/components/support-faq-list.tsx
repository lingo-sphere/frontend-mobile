// Component danh sách câu hỏi thường gặp với bộ lọc theo danh mục và hiệu ứng đóng mở accordion.
import { useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { ChevronDown, ChevronUp, HelpCircle, ThumbsUp, ThumbsDown, CheckCircle2 } from 'lucide-react-native'
import { showToast } from '@/components/ui/feedback/feedback.service'
import {
  SUPPORT_CATEGORIES,
  SUPPORT_FAQS,
  SupportCategoryTab,
  SupportFaqItem,
} from '@/features/support/data/support-faq.data'

interface SupportFaqListProps {
  searchQuery: string
  isEnglish: boolean
}

export function SupportFaqList({ searchQuery, isEnglish }: SupportFaqListProps) {
  const [activeCategory, setActiveCategory] = useState<SupportCategoryTab['id']>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [votedMap, setVotedMap] = useState<Record<string, boolean>>({})

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }

  const handleVote = (id: string, isHelpful: boolean) => {
    if (votedMap[id]) return
    setVotedMap((prev) => ({ ...prev, [id]: true }))
    showToast({
      type: 'success',
      message: isEnglish
        ? 'Thank you for your valuable feedback!'
        : 'Cảm ơn bạn đã đóng góp phản hồi hữu ích!',
    })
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
    <View className="mb-6 space-y-3">
      <View className="flex-row items-center justify-between px-1">
        <Text className="text-xs font-black uppercase tracking-wider text-slate-500">
          {isEnglish ? 'Frequently Asked Questions' : 'Câu hỏi thường gặp'}
        </Text>
        <Text className="text-[11px] font-bold text-slate-400">
          {filteredFaqs.length} {isEnglish ? 'articles' : 'chủ đề'}
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 4 }}
        className="mb-1"
      >
        {SUPPORT_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-2xl border transition-all ${
                isActive
                  ? 'bg-emerald-600 border-emerald-600 shadow-2xs'
                  : 'bg-surface border-slate-200/80 active:bg-slate-50'
              }`}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-bold ${
                  isActive ? 'text-white font-black' : 'text-slate-600'
                }`}
              >
                {isEnglish ? cat.labelEn : cat.labelVi}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>

      {filteredFaqs.length === 0 ? (
        <View className="bg-surface rounded-3xl p-6 border border-slate-100 items-center justify-center text-center py-10 shadow-2xs">
          <View className="w-12 h-12 rounded-full bg-slate-100 items-center justify-center mb-3">
            <HelpCircle size={24} color="#94a3b8" />
          </View>
          <Text className="text-sm font-black text-slate-700 mb-1">
            {isEnglish ? 'No questions found' : 'Không tìm thấy câu hỏi phù hợp'}
          </Text>
          <Text className="text-xs text-slate-400 text-center max-w-[240px]">
            {isEnglish
              ? 'Try using different keywords or tap "Submit Ticket" to ask us directly.'
              : 'Hãy thử tìm từ khóa khác hoặc bấm "Gửi yêu cầu" để đặt câu hỏi trực tiếp cho đội ngũ LingoSphere.'}
          </Text>
        </View>
      ) : (
        <View className="space-y-2.5">
          {filteredFaqs.map((faq) => {
            const isExpanded = expandedId === faq.id
            const question = isEnglish ? faq.questionEn : faq.questionVi
            const answer = isEnglish ? faq.answerEn : faq.answerVi
            const isVoted = votedMap[faq.id]

            return (
              <View
                key={faq.id}
                className="bg-surface rounded-2xl border border-slate-100 shadow-2xs overflow-hidden"
              >
                <TouchableOpacity
                  onPress={() => toggleExpand(faq.id)}
                  className="flex-row items-center justify-between p-4 active:bg-slate-50/80"
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-bold text-slate-800 flex-1 mr-3 leading-snug">
                    {question}
                  </Text>
                  {isExpanded ? (
                    <ChevronUp size={16} color="#059669" strokeWidth={2.5} />
                  ) : (
                    <ChevronDown size={16} color="#94a3b8" strokeWidth={2.2} />
                  )}
                </TouchableOpacity>

                {isExpanded && (
                  <View className="px-4 pb-4 pt-1 border-t border-slate-100/80 bg-slate-50/40">
                    <Text className="text-xs leading-relaxed text-slate-600 font-medium">
                      {answer}
                    </Text>

                    <View className="flex-row items-center justify-between mt-4 pt-3 border-t border-slate-200/60">
                      <Text className="text-[10px] font-semibold text-slate-400">
                        {isEnglish ? 'Was this answer helpful?' : 'Câu trả lời có hữu ích không?'}
                      </Text>
                      {isVoted ? (
                        <View className="flex-row items-center gap-1 bg-emerald-100/60 px-2.5 py-1 rounded-full">
                          <CheckCircle2 size={12} color="#059669" />
                          <Text className="text-[10px] font-bold text-emerald-800">
                            {isEnglish ? 'Feedback sent' : 'Đã ghi nhận'}
                          </Text>
                        </View>
                      ) : (
                        <View className="flex-row items-center gap-2">
                          <TouchableOpacity
                            onPress={() => handleVote(faq.id, true)}
                            className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-slate-200 active:bg-slate-100"
                            activeOpacity={0.7}
                          >
                            <ThumbsUp size={12} color="#059669" />
                            <Text className="text-[10px] font-bold text-slate-700">
                              {isEnglish ? 'Yes' : 'Có'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleVote(faq.id, false)}
                            className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-slate-200 active:bg-slate-100"
                            activeOpacity={0.7}
                          >
                            <ThumbsDown size={12} color="#dc2626" />
                            <Text className="text-[10px] font-bold text-slate-700">
                              {isEnglish ? 'No' : 'Không'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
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
