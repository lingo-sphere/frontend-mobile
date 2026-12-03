// Ánh xạ icon chủ đề giàu ngữ nghĩa và bảng màu tương thích sáng tối riêng biệt cho từng bộ thẻ từ vựng hệ thống
import type { LucideIcon } from 'lucide-react-native'
import {
  Atom,
  Award,
  BadgeDollarSign,
  Banknote,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  Calculator,
  Calendar,
  Camera,
  Car,
  ChartPie,
  ClipboardCheck,
  Clock,
  CloudSun,
  Code2,
  Coffee,
  Coins,
  Compass,
  Cpu,
  CreditCard,
  Database,
  Factory,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Film,
  Fingerprint,
  Flame,
  FlaskConical,
  Gavel,
  GitBranch,
  Globe,
  GraduationCap,
  Hammer,
  Handshake,
  Headphones,
  Heart,
  HeartPulse,
  Home,
  Hotel,
  KeyRound,
  Landmark,
  Laptop,
  Layers,
  Leaf,
  Lightbulb,
  Lock,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  Mic,
  Microscope,
  Music,
  Newspaper,
  Orbit,
  Package,
  Palette,
  PenTool,
  Percent,
  PhoneCall,
  Plane,
  Presentation,
  Receipt,
  Rocket,
  Scale,
  ScrollText,
  Server,
  ShieldAlert,
  ShieldCheck,
  Ship,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  Store,
  Target,
  Ticket,
  TrendingDown,
  TrendingUp,
  Trophy,
  Truck,
  Umbrella,
  Users,
  Utensils,
  Video,
  Wallet,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react-native'
import type { Deck } from '@/features/vocabulary/schemas/vocabulary.schema'

export interface DeckVisualTheme {
  icon: LucideIcon
  iconColor: string
  iconBg: string
  iconBorder: string
  badgeBg: string
  badgeText: string
}

interface PaletteTones {
  light: Omit<DeckVisualTheme, 'icon'>
  dark: Omit<DeckVisualTheme, 'icon'>
}

type PaletteKey =
  | 'indigo'
  | 'violet'
  | 'sky'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'teal'
  | 'orange'
  | 'fuchsia'
  | 'cyan'

const PALETTES: Record<PaletteKey, PaletteTones> = {
  indigo: {
    light: {
      iconColor: '#2B35CE',
      iconBg: '#EEF2FF',
      iconBorder: '#C7D2FE',
      badgeBg: '#EEF2FF',
      badgeText: '#2B35CE',
    },
    dark: {
      iconColor: '#818CF8',
      iconBg: 'rgba(79, 70, 229, 0.2)',
      iconBorder: 'rgba(129, 140, 248, 0.35)',
      badgeBg: 'rgba(79, 70, 229, 0.22)',
      badgeText: '#A5B4FC',
    },
  },
  violet: {
    light: {
      iconColor: '#7C3AED',
      iconBg: '#F5F3FF',
      iconBorder: '#DDD6FE',
      badgeBg: '#F5F3FF',
      badgeText: '#6D28D9',
    },
    dark: {
      iconColor: '#A78BFA',
      iconBg: 'rgba(139, 92, 246, 0.2)',
      iconBorder: 'rgba(167, 139, 250, 0.35)',
      badgeBg: 'rgba(139, 92, 246, 0.22)',
      badgeText: '#C4B5FD',
    },
  },
  sky: {
    light: {
      iconColor: '#0284C7',
      iconBg: '#F0F9FF',
      iconBorder: '#BAE6FD',
      badgeBg: '#F0F9FF',
      badgeText: '#0369A1',
    },
    dark: {
      iconColor: '#38BDF8',
      iconBg: 'rgba(14, 165, 233, 0.18)',
      iconBorder: 'rgba(56, 189, 248, 0.35)',
      badgeBg: 'rgba(14, 165, 233, 0.2)',
      badgeText: '#7DD3FC',
    },
  },
  emerald: {
    light: {
      iconColor: '#059669',
      iconBg: '#ECFDF5',
      iconBorder: '#A7F3D0',
      badgeBg: '#ECFDF5',
      badgeText: '#047857',
    },
    dark: {
      iconColor: '#34D399',
      iconBg: 'rgba(16, 185, 129, 0.18)',
      iconBorder: 'rgba(52, 211, 153, 0.35)',
      badgeBg: 'rgba(16, 185, 129, 0.2)',
      badgeText: '#6EE7B7',
    },
  },
  amber: {
    light: {
      iconColor: '#D97706',
      iconBg: '#FFFBEB',
      iconBorder: '#FDE68A',
      badgeBg: '#FFFBEB',
      badgeText: '#B45309',
    },
    dark: {
      iconColor: '#FBBF24',
      iconBg: 'rgba(245, 158, 11, 0.18)',
      iconBorder: 'rgba(251, 191, 36, 0.35)',
      badgeBg: 'rgba(245, 158, 11, 0.2)',
      badgeText: '#FDE68A',
    },
  },
  rose: {
    light: {
      iconColor: '#E11D48',
      iconBg: '#FFF1F2',
      iconBorder: '#FECDD3',
      badgeBg: '#FFF1F2',
      badgeText: '#BE123C',
    },
    dark: {
      iconColor: '#FB7185',
      iconBg: 'rgba(244, 63, 94, 0.18)',
      iconBorder: 'rgba(251, 113, 133, 0.35)',
      badgeBg: 'rgba(244, 63, 94, 0.2)',
      badgeText: '#FDA4AF',
    },
  },
  teal: {
    light: {
      iconColor: '#0D9488',
      iconBg: '#F0FDFA',
      iconBorder: '#99F6E4',
      badgeBg: '#F0FDFA',
      badgeText: '#0F766E',
    },
    dark: {
      iconColor: '#2DD4BF',
      iconBg: 'rgba(20, 184, 166, 0.18)',
      iconBorder: 'rgba(45, 212, 191, 0.35)',
      badgeBg: 'rgba(20, 184, 166, 0.2)',
      badgeText: '#5EEAD4',
    },
  },
  orange: {
    light: {
      iconColor: '#EA580C',
      iconBg: '#FFF7ED',
      iconBorder: '#FED7AA',
      badgeBg: '#FFF7ED',
      badgeText: '#C2410C',
    },
    dark: {
      iconColor: '#FB923C',
      iconBg: 'rgba(234, 88, 12, 0.18)',
      iconBorder: 'rgba(251, 146, 60, 0.35)',
      badgeBg: 'rgba(234, 88, 12, 0.2)',
      badgeText: '#FDBA74',
    },
  },
  fuchsia: {
    light: {
      iconColor: '#C026D3',
      iconBg: '#FDF4FF',
      iconBorder: '#F5D0FE',
      badgeBg: '#FDF4FF',
      badgeText: '#A21CAF',
    },
    dark: {
      iconColor: '#E879F9',
      iconBg: 'rgba(192, 38, 211, 0.18)',
      iconBorder: 'rgba(232, 121, 249, 0.35)',
      badgeBg: 'rgba(192, 38, 211, 0.2)',
      badgeText: '#F0ABFC',
    },
  },
  cyan: {
    light: {
      iconColor: '#0891B2',
      iconBg: '#ECFEFF',
      iconBorder: '#A5F3FC',
      badgeBg: '#ECFEFF',
      badgeText: '#0E7490',
    },
    dark: {
      iconColor: '#22D3EE',
      iconBg: 'rgba(8, 145, 178, 0.18)',
      iconBorder: 'rgba(34, 211, 238, 0.35)',
      badgeBg: 'rgba(8, 145, 178, 0.2)',
      badgeText: '#67E8F9',
    },
  },
}

const ALL_PALETTE_KEYS: PaletteKey[] = [
  'indigo',
  'emerald',
  'sky',
  'amber',
  'violet',
  'rose',
  'teal',
  'orange',
  'cyan',
  'fuchsia',
]

interface SemanticRule {
  pattern: RegExp
  icons: LucideIcon[]
  palettes: PaletteKey[]
}

const SEMANTIC_RULES: SemanticRule[] = [
  {
    pattern: /(bằng sáng chế|sở hữu trí tuệ|bản quyền|nhãn hiệu|patent|copyright|trademark|\bip\b)/i,
    icons: [Lightbulb, Fingerprint, Award, ScrollText],
    palettes: ['amber', 'violet', 'indigo'],
  },
  {
    pattern: /(phá sản|giải thể|quản tài|vỡ nợ|thua lỗ|bankrupt|insolvenc|liquidat)/i,
    icons: [TrendingDown, Receipt, FileSpreadsheet, ShieldAlert],
    palettes: ['rose', 'orange', 'amber'],
  },
  {
    pattern: /(tham ô|gian lận|hối lộ|rửa tiền|cẩn trọng|điều tra|vi phạm|fraud|embezzle|briber|compliance|audit)/i,
    icons: [ShieldAlert, Lock, Fingerprint, FileCheck2],
    palettes: ['rose', 'amber', 'orange'],
  },
  {
    pattern: /(kiện tụng|tranh tụng|tranh chấp|tòa án|trọng tài|litigation|lawsuit|arbitration|court|dispute)/i,
    icons: [Gavel, Scale, ScrollText, ShieldCheck],
    palettes: ['indigo', 'violet', 'rose'],
  },
  {
    pattern: /(thoái vốn|tách công ty|cổ phần|cổ đông|tái cấu trúc|divest|spin-off|spinoff|shareholder|equity|restructur)/i,
    icons: [GitBranch, ChartPie, Coins, Landmark],
    palettes: ['cyan', 'violet', 'teal'],
  },
  {
    pattern: /(sáp nhập|thâu tóm|mua lại|\bm&a\b|merger|acquisit|takeover|buyout)/i,
    icons: [Handshake, Target, Building2, BarChart3],
    palettes: ['emerald', 'indigo', 'orange'],
  },
  {
    pattern: /(chống độc quyền|điều tiết|luật|pháp lý|hợp đồng|antitrust|legal|\blaw\b|contract|regulat)/i,
    icons: [Scale, Landmark, FileCheck2, Gavel],
    palettes: ['teal', 'indigo', 'sky'],
  },
  {
    pattern: /(thuế|kế toán|ngân sách|hóa đơn|dự phòng|\btax\b|account|budget|invoice|provision)/i,
    icons: [Calculator, Receipt, FileSpreadsheet, Percent],
    palettes: ['amber', 'teal', 'emerald'],
  },
  {
    pattern: /(tài chính|ngân hàng|đầu tư|chứng khoán|tín dụng|thương mại|finance|bank|invest|stock|credit|capital|trade)/i,
    icons: [TrendingUp, BadgeDollarSign, Banknote, Wallet, CreditCard],
    palettes: ['emerald', 'cyan', 'indigo'],
  },
  {
    pattern: /(nhân sự|tuyển dụng|phỏng vấn|lương thưởng|đào tạo|\bhr\b|recruit|hiring|interview|employee|payroll)/i,
    icons: [Users, ClipboardCheck, Award, Handshake],
    palettes: ['sky', 'violet', 'teal'],
  },
  {
    pattern: /(marketing|quảng cáo|thương hiệu|truyền thông|bán hàng|tiếp thị|sales|brand|campaign|advertis|\bpr\b)/i,
    icons: [Megaphone, Presentation, BarChart3, Target],
    palettes: ['orange', 'rose', 'fuchsia'],
  },
  {
    pattern: /(chuỗi cung ứng|kho vận|vận chuyển|giao hàng|xuất nhập khẩu|hải quan|logistics|supply chain|shipping|cargo|warehouse)/i,
    icons: [Truck, Ship, Package, MapPin],
    palettes: ['cyan', 'amber', 'sky'],
  },
  {
    pattern: /(sản xuất|nhà máy|công nghiệp|kỹ thuật|bảo trì|thiết bị|manufactur|factory|engineer|machiner|mainten)/i,
    icons: [Factory, Wrench, Hammer, Zap],
    palettes: ['orange', 'teal', 'amber'],
  },
  {
    pattern: /(bất động sản|xây dựng|kiến trúc|nhà ở|đồ gia dụng|thuê nhà|real estate|construct|architect|housing|household|\bhome\b)/i,
    icons: [Home, KeyRound, Building2, Hammer],
    palettes: ['amber', 'orange', 'teal'],
  },
  {
    pattern: /(vũ trụ|thiên văn|không gian|space|astronomy|galaxy)/i,
    icons: [Orbit, Rocket, Sparkles, Compass],
    palettes: ['violet', 'indigo', 'fuchsia'],
  },
  {
    pattern: /(khoa học|nghiên cứu|phòng thí nghiệm|science|research|\blab\b)/i,
    icons: [FlaskConical, Microscope, Atom, Lightbulb],
    palettes: ['teal', 'cyan', 'emerald'],
  },
  {
    pattern: /(vật lý|hóa học|sinh học|physics|chemistry|biology)/i,
    icons: [Atom, Microscope, FlaskConical, Zap],
    palettes: ['cyan', 'emerald', 'violet'],
  },
  {
    pattern: /(email|viết thư|thư từ|công văn|thông báo|memo|letter|correspond|notice)/i,
    icons: [Mail, FileText, PenTool, Newspaper],
    palettes: ['sky', 'indigo', 'cyan'],
  },
  {
    pattern: /(giao tiếp|hội thoại|cuộc họp|đàm phán|điện thoại|communication|meeting|negotiat|phone|dialog)/i,
    icons: [MessageSquare, PhoneCall, Mic, Headphones],
    palettes: ['sky', 'teal', 'violet'],
  },
  {
    pattern: /(công nghệ|máy tính|phần mềm|lập trình|dữ liệu|mạng|bảo mật|software|computer|\btech\b|\bit\b|\bai\b|cyber|cloud|network|digital)/i,
    icons: [Cpu, Code2, Laptop, Server, Database, Wifi],
    palettes: ['indigo', 'cyan', 'violet'],
  },
  {
    pattern: /(chính trị|chính phủ|ngoại giao|trừng phạt|quốc tế|politic|government|diplomac|sanction|policy)/i,
    icons: [Landmark, Globe, ShieldCheck, ScrollText],
    palettes: ['emerald', 'indigo', 'teal'],
  },
  {
    pattern: /(du lịch|hàng không|sân bay|khách sạn|nghỉ dưỡng|travel|flight|airline|airport|hotel|tourism)/i,
    icons: [Plane, Hotel, Ticket, Compass, Umbrella],
    palettes: ['sky', 'cyan', 'orange'],
  },
  {
    pattern: /(giao thông|vận tải|phương tiện|xe cộ|transport|traffic|vehicle|commut)/i,
    icons: [Car, Truck, MapPin, Compass],
    palettes: ['teal', 'sky', 'amber'],
  },
  {
    pattern: /(sức khỏe|y tế|bệnh viện|thuốc|cơ thể|ngoại hình|health|medical|hospital|clinic|wellness|\bbody\b)/i,
    icons: [Stethoscope, HeartPulse, ShieldCheck, Heart],
    palettes: ['rose', 'emerald', 'sky'],
  },
  {
    pattern: /(ẩm thực|nhà hàng|đồ ăn|nấu ăn|cà phê|thực phẩm|food|restaurant|dining|cuisine|coffee|\bmenu\b)/i,
    icons: [Utensils, Coffee, Flame, Store],
    palettes: ['amber', 'orange', 'rose'],
  },
  {
    pattern: /(mua sắm|bán lẻ|cửa hàng|thời trang|trang phục|shopping|retail|store|fashion|apparel)/i,
    icons: [ShoppingBag, ShoppingCart, Store, CreditCard],
    palettes: ['fuchsia', 'amber', 'rose'],
  },
  {
    pattern: /(giáo dục|trường học|đại học|học tập|thi cử|education|universit|school|academic)/i,
    icons: [GraduationCap, BookMarked, BookOpen, PenTool],
    palettes: ['indigo', 'violet', 'sky'],
  },
  {
    pattern: /(phim|truyền hình|giải trí|báo chí|sự kiện|movie|film|media|entertain|press|event)/i,
    icons: [Film, Video, Camera, Newspaper, Ticket],
    palettes: ['violet', 'fuchsia', 'rose'],
  },
  {
    pattern: /(âm nhạc|nghệ thuật|thiết kế|hội họa|music|\bart\b|design|creative|concert)/i,
    icons: [Music, Palette, PenTool, Headphones],
    palettes: ['fuchsia', 'violet', 'orange'],
  },
  {
    pattern: /(thể thao|thể hình|thi đấu|sport|fitness|athletic|championship)/i,
    icons: [Trophy, Award, Flame, Target],
    palettes: ['amber', 'orange', 'emerald'],
  },
  {
    pattern: /(thời tiết|khí hậu|weather|climate|forecast)/i,
    icons: [CloudSun, Umbrella, Compass, Globe],
    palettes: ['sky', 'cyan', 'teal'],
  },
  {
    pattern: /(thiên nhiên|môi trường|sinh thái|động vật|năng lượng|nature|environment|ecology|energy|animal)/i,
    icons: [Leaf, Globe, Zap, CloudSun],
    palettes: ['emerald', 'teal', 'cyan'],
  },
  {
    pattern: /(đời sống|phong cách|thói quen|thời gian|lịch trình|lifestyle|personal life|habit|routine|schedule|\btime\b)/i,
    icons: [Coffee, Clock, Calendar, Sparkles],
    palettes: ['rose', 'amber', 'violet'],
  },
  {
    pattern: /(gia đình|quan hệ|cảm xúc|tính cách|family|relationship|emotion|personalit)/i,
    icons: [Heart, Users, Sparkles, Home],
    palettes: ['rose', 'fuchsia', 'orange'],
  },
  {
    pattern: /(xã hội|cộng đồng|vấn đề|công chúng|social|society|communit|public)/i,
    icons: [Globe, Users, MessageSquare, Landmark],
    palettes: ['teal', 'sky', 'indigo'],
  },
  {
    pattern: /(kinh doanh|văn phòng|công sở|doanh nghiệp|công ty|quản trị|nghề nghiệp|business|office|corporate|company|management|career)/i,
    icons: [Briefcase, Building2, BarChart3, Presentation, ClipboardCheck, Target],
    palettes: ['indigo', 'sky', 'emerald', 'violet'],
  },
  {
    pattern: /(địa điểm|dịch vụ|location|service)/i,
    icons: [Compass, MapPin, Store, Sparkles],
    palettes: ['sky', 'teal', 'cyan'],
  },
]

const GENERAL_ICON_POOL: LucideIcon[] = [
  BookOpen,
  BookMarked,
  Layers,
  Sparkles,
  Compass,
  Lightbulb,
  Target,
  Award,
  Briefcase,
  Globe,
  FileText,
  PenTool,
  ClipboardCheck,
  BarChart3,
  Presentation,
  MessageSquare,
  Headphones,
  Calendar,
  Clock,
  Rocket,
  Zap,
  ShieldCheck,
  Flame,
  TrendingUp,
]

function hashDeckSeed(seed: string): number {
  let hash = 2166136261
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function getSystemDeckVisual(deck: Deck, isDark: boolean): DeckVisualTheme {
  const seedText = `${deck._id || deck.id || ''}::${deck.name_vi || ''}::${deck.name || ''}`
  const hash = hashDeckSeed(seedText)
  const haystack = `${deck.name_vi || ''} ${deck.name || ''} ${deck.category || ''} ${(deck.tags || []).join(' ')}`

  for (const rule of SEMANTIC_RULES) {
    if (rule.pattern.test(haystack)) {
      const icon = rule.icons[hash % rule.icons.length]
      const paletteKey = rule.palettes[Math.floor(hash / 7) % rule.palettes.length]
      const tones = isDark ? PALETTES[paletteKey].dark : PALETTES[paletteKey].light
      return { icon, ...tones }
    }
  }

  const icon = GENERAL_ICON_POOL[hash % GENERAL_ICON_POOL.length]
  const paletteKey = ALL_PALETTE_KEYS[Math.floor(hash / 11) % ALL_PALETTE_KEYS.length]
  const tones = isDark ? PALETTES[paletteKey].dark : PALETTES[paletteKey].light
  return { icon, ...tones }
}

const ALL_DISTINCT_ICONS: LucideIcon[] = Array.from(
  new Set([
    ...SEMANTIC_RULES.flatMap((rule) => rule.icons),
    ...GENERAL_ICON_POOL,
  ]),
)

function pickUnusedFromPool<T>(
  pool: readonly T[],
  startIndex: number,
  blocked: readonly T[],
): T | undefined {
  for (let offset = 0; offset < pool.length; offset += 1) {
    const candidate = pool[(startIndex + offset) % pool.length]
    if (!blocked.includes(candidate)) {
      return candidate
    }
  }
  return undefined
}

export function buildDistinctDeckVisualMap(
  decks: Deck[],
  isDark: boolean,
): Map<string, DeckVisualTheme> {
  const result = new Map<string, DeckVisualTheme>()
  const recentIcons: LucideIcon[] = []
  const recentPalettes: PaletteKey[] = []

  decks.forEach((deck, index) => {
    const deckKey = String(deck._id || deck.id || index)
    const seedText = `${deckKey}::${deck.name_vi || ''}::${deck.name || ''}`
    const hash = hashDeckSeed(seedText)
    const haystack = `${deck.name_vi || ''} ${deck.name || ''} ${deck.category || ''} ${(deck.tags || []).join(' ')}`

    const matchedRule = SEMANTIC_RULES.find((rule) => rule.pattern.test(haystack))

    const preferredIcons = matchedRule ? matchedRule.icons : GENERAL_ICON_POOL
    const preferredPalettes = matchedRule ? matchedRule.palettes : ALL_PALETTE_KEYS

    const icon =
      pickUnusedFromPool(preferredIcons, hash % preferredIcons.length, recentIcons) ??
      pickUnusedFromPool(GENERAL_ICON_POOL, hash % GENERAL_ICON_POOL.length, recentIcons) ??
      pickUnusedFromPool(ALL_DISTINCT_ICONS, (hash + index) % ALL_DISTINCT_ICONS.length, recentIcons) ??
      ALL_DISTINCT_ICONS[(hash + index) % ALL_DISTINCT_ICONS.length]

    const paletteKey =
      pickUnusedFromPool(
        preferredPalettes,
        Math.floor(hash / 7) % preferredPalettes.length,
        recentPalettes,
      ) ??
      pickUnusedFromPool(
        ALL_PALETTE_KEYS,
        (Math.floor(hash / 11) + index) % ALL_PALETTE_KEYS.length,
        recentPalettes,
      ) ??
      ALL_PALETTE_KEYS[(hash + index) % ALL_PALETTE_KEYS.length]

    recentIcons.push(icon)
    if (recentIcons.length > 10) {
      recentIcons.shift()
    }

    recentPalettes.push(paletteKey)
    if (recentPalettes.length > 2) {
      recentPalettes.shift()
    }

    const tones = isDark ? PALETTES[paletteKey].dark : PALETTES[paletteKey].light
    result.set(deckKey, { icon, ...tones })
  })

  return result
}
