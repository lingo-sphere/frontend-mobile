// Component phần đầu trung tâm trợ giúp gồm ô tìm kiếm và các từ khóa gợi ý chuẩn phong cách FinPay
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { Search, X, Sparkles } from 'lucide-react-native'
import Svg, { Defs, LinearGradient, Stop, Rect, Circle } from 'react-native-svg'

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
    <View style={{ marginBottom: 20 }}>
      <View
        style={{
          borderRadius: 24,
          padding: 20,
          overflow: 'hidden',
          backgroundColor: '#2B35CE',
          position: 'relative',
          elevation: 6,
          shadowColor: '#2B35CE',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.25,
          shadowRadius: 12,
        }}
      >
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="heroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#1E25B8" stopOpacity="1" />
                <Stop offset="60%" stopColor="#2B35CE" stopOpacity="1" />
                <Stop offset="100%" stopColor="#4338CA" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#heroGrad)" />
            <Circle cx="90%" cy="15%" r="100" fill="#ffffff" fillOpacity="0.08" />
            <Circle cx="10%" cy="95%" r="70" fill="#ffffff" fillOpacity="0.06" />
          </Svg>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <View
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={14} color="#FDE047" />
          </View>
          <Text
            style={{
              fontSize: 11,
              fontWeight: '900',
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              color: 'rgba(255, 255, 255, 0.9)',
            }}
          >
            {isEnglish ? 'LingoSphere Help Desk' : 'Trung tâm hỗ trợ học viên'}
          </Text>
        </View>

        <Text style={{ fontSize: 21, fontWeight: '900', color: '#ffffff', letterSpacing: -0.4, marginBottom: 6 }}>
          {isEnglish ? 'How can we help you today?' : 'Chúng tôi có thể giúp gì cho bạn?'}
        </Text>
        <Text style={{ fontSize: 12, color: 'rgba(255, 255, 255, 0.85)', lineHeight: 18, marginBottom: 16 }}>
          {isEnglish
            ? 'Search frequently asked questions or connect with our support team 24/7.'
            : 'Tìm kiếm nhanh lời giải đáp hoặc kết nối trực tiếp với đội ngũ hỗ trợ 24/7.'}
        </Text>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 46,
            backgroundColor: '#ffffff',
            borderRadius: 16,
            paddingHorizontal: 14,
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 6,
            elevation: 2,
          }}
        >
          <Search size={18} color="#2B35CE" />
          <TextInput
            value={searchQuery}
            onChangeText={onSearchChange}
            placeholder={isEnglish ? 'Search questions, issues, topics...' : 'Tìm câu hỏi, sự cố, hướng dẫn...'}
            placeholderTextColor="#94A3B8"
            textAlignVertical="center"
            style={{
              flex: 1,
              height: '100%',
              marginLeft: 10,
              fontSize: 13.5,
              fontWeight: '600',
              color: '#0F172A',
              paddingTop: 0,
              paddingBottom: 0,
              includeFontPadding: false,
            }}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => onSearchChange('')} style={{ padding: 4 }}>
              <X size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginTop: 14, paddingHorizontal: 4 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8', marginRight: 4 }}>
          {isEnglish ? 'Popular:' : 'Gợi ý:'}
        </Text>
        {QUICK_TAGS.map((tag) => (
          <TouchableOpacity
            key={tag.id}
            onPress={() => onTagSelect(isEnglish ? tag.labelEn : tag.labelVi)}
            style={{
              backgroundColor: '#ffffff',
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
            activeOpacity={0.7}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569' }}>
              {isEnglish ? tag.labelEn : tag.labelVi}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
