// Component phần đầu trung tâm trợ giúp gồm ô tìm kiếm và các từ khóa gợi ý phổ biến.
import { View, Text, TextInput, TouchableOpacity } from 'react-native'
import { Search, X, Sparkles } from 'lucide-react-native'

interface SupportHeroProps {
  searchQuery: string
  onSearchChange: (text: string) => void
  onTagSelect: (tag: string) => void
  isEnglish: boolean
}

const QUICK_TAGS = [
  { id: 'vip', labelVi: 'Nâng cấp VIP', labelEn: 'VIP Upgrade' },
  { id: 'streak', labelVi: 'Chuỗi Streak', labelEn: 'Streak' },
  { id: 'toeic', labelVi: 'Thi TOEIC', labelEn: 'TOEIC Mock' },
  { id: 'srs', labelVi: 'Học từ SRS', labelEn: 'SRS Vocab' },
  { id: 'sync', labelVi: 'Đồng bộ Web', labelEn: 'Web Sync' },
]

export function SupportHero({
  searchQuery,
  onSearchChange,
  onTagSelect,
  isEnglish,
}: SupportHeroProps) {
  return (
    <View className="mb-5 space-y-3">
      <View className="relative bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800 rounded-3xl p-5 shadow-sm overflow-hidden">
        <View className="flex-row items-center gap-2 mb-2">
          <View className="w-7 h-7 rounded-full bg-white/20 items-center justify-center">
            <Sparkles size={14} color="#fef08a" />
          </View>
          <Text className="text-xs font-black uppercase tracking-wider text-emerald-100">
            {isEnglish ? 'LingoSphere Help Desk' : 'Trung tâm hỗ trợ học viên'}
          </Text>
        </View>

        <Text className="text-xl font-black text-white tracking-tight mb-1">
          {isEnglish ? 'How can we help you today?' : 'Chúng tôi có thể giúp gì cho bạn?'}
        </Text>
        <Text className="text-xs font-medium text-emerald-100/90 mb-4 leading-relaxed">
          {isEnglish
            ? 'Search frequently asked questions or connect with our support team 24/7.'
            : 'Tìm kiếm nhanh lời giải đáp hoặc kết nối trực tiếp với đội ngũ hỗ trợ 24/7.'}
        </Text>

        <View className="flex-row items-center bg-white rounded-2xl px-3.5 py-2.5 shadow-sm border border-emerald-100">
          <Search size={18} color="#059669" />
          <TextInput
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder={isEnglish ? 'Search questions, issues, topics...' : 'Tìm câu hỏi, sự cố, hướng dẫn...'}
            placeholderTextColor="#94a3b8"
            className="flex-1 ml-2 text-xs font-semibold text-slate-800 py-1"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => onSearchChange('')} className="p-1">
              <X size={16} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View className="flex-row items-center flex-wrap gap-2 px-1">
        <Text className="text-[11px] font-bold text-slate-400 mr-1">
          {isEnglish ? 'Popular:' : 'Gợi ý:'}
        </Text>
        {QUICK_TAGS.map((tag) => (
          <TouchableOpacity
            key={tag.id}
            onPress={() => onTagSelect(isEnglish ? tag.labelEn : tag.labelVi)}
            className="bg-surface px-3 py-1.5 rounded-full border border-slate-200/80 active:bg-slate-100 shadow-2xs"
            activeOpacity={0.7}
          >
            <Text className="text-[11px] font-bold text-slate-700">
              {isEnglish ? tag.labelEn : tag.labelVi}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
