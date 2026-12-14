// Helper dùng chung cho tiến độ & phân tích lỗi sai trên mobile (đồng bộ logic với web).
import type { TimePeriod, WeaknessAnalysis } from '@/features/progress/types/progress.types'

export const PERIOD_OPTIONS: { value: TimePeriod; labelVi: string; labelEn: string }[] = [
  { value: 'today', labelVi: 'Hôm nay', labelEn: 'Today' },
  { value: '7d', labelVi: '7 ngày', labelEn: '7 days' },
  { value: '30d', labelVi: '30 ngày', labelEn: '30 days' },
  { value: '90d', labelVi: '90 ngày', labelEn: '90 days' },
  { value: 'all', labelVi: 'Tất cả', labelEn: 'All' },
]

export const SKILL_FILTER_OPTIONS: { key: 'all' | 'grammar' | 'reading' | 'listening' | 'writing' | 'speaking' | 'pronunciation'; labelVi: string; labelEn: string }[] = [
  { key: 'all', labelVi: 'Tất cả', labelEn: 'All' },
  { key: 'grammar', labelVi: 'Ngữ pháp', labelEn: 'Grammar' },
  { key: 'reading', labelVi: 'Đọc', labelEn: 'Reading' },
  { key: 'listening', labelVi: 'Nghe', labelEn: 'Listening' },
  { key: 'writing', labelVi: 'Viết', labelEn: 'Writing' },
  { key: 'speaking', labelVi: 'Nói', labelEn: 'Speaking' },
  { key: 'pronunciation', labelVi: 'Ngữ âm', labelEn: 'Pronunciation' },
]

const DIMENSION_VI_MAP: Record<string, string> = {
  // Reading
  main_idea: 'Đọc hiểu ý chính',
  purpose: 'Mục đích đoạn văn',
  detail: 'Thông tin chi tiết',
  detail_information: 'Thông tin chi tiết',
  specific_information: 'Thông tin cụ thể',
  specific_detail: 'Chi tiết cụ thể',
  summary: 'Tóm tắt bài đọc',
  title_selection: 'Chọn tiêu đề bài đọc',
  inference: 'Suy luận ngữ cảnh',
  implied_information: 'Thông tin hàm ẩn',
  reference: 'Đại từ quy chiếu',
  vocabulary: 'Từ vựng trong ngữ cảnh',
  vocabulary_in_context: 'Từ vựng trong ngữ cảnh',
  paraphrase: 'Diễn đạt lại (Paraphrase)',
  author_attitude: 'Thái độ của tác giả',
  cause_and_effect: 'Nguyên nhân & Kết quả',
  sentence_insertion: 'Chèn câu vào đoạn văn',
  sentence_completion: 'Hoàn thành câu',
  sentence_ordering: 'Sắp xếp câu',
  paragraph_ordering: 'Sắp xếp đoạn văn',
  text_completion: 'Điền từ hoàn thành đoạn (Part 6)',
  single_passage: 'Đoạn văn đơn (Part 7)',
  double_passage: 'Đoạn văn kép (Part 7)',
  triple_passage: 'Đoạn văn ba (Part 7)',
  incomplete_sentences: 'Điền câu chưa hoàn chỉnh (Part 5)',
  reading_comprehension: 'Đọc hiểu văn bản',
  part5: 'Điền câu (Part 5)',
  part_5: 'Điền câu (Part 5)',
  part6: 'Điền từ đoạn văn (Part 6)',
  part_6: 'Điền từ đoạn văn (Part 6)',
  part7: 'Đọc hiểu văn bản (Part 7)',
  part_7: 'Đọc hiểu văn bản (Part 7)',
  real_world_task: 'Nhiệm vụ tình huống thực tế',
  info_matching: 'Ghép nối thông tin logic',
  paragraph_matching: 'Ghép nối thông tin logic',
  matching_information: 'Nối thông tin',
  matching_headings: 'Nối tiêu đề',
  matching_people: 'Nối nhân vật',
  true_false_not_given: 'Đúng / Sai / Không đề cập',
  verb_tense: 'Thì của động từ',
  parts_of_speech: 'Từ loại',
  task_constraints: 'Yêu cầu nhiệm vụ',

  // Listening
  part1: 'Mô tả tranh (Part 1)',
  part_1: 'Mô tả tranh (Part 1)',
  picture_description: 'Mô tả tranh (Part 1)',
  listening_part_1: 'Mô tả tranh (Part 1)',
  part2: 'Hỏi & Đáp (Part 2)',
  part_2: 'Hỏi & Đáp (Part 2)',
  question_response: 'Hỏi & Đáp (Part 2)',
  listening_part_2: 'Hỏi & Đáp (Part 2)',
  part3: 'Hội thoại ngắn (Part 3)',
  part_3: 'Hội thoại ngắn (Part 3)',
  short_conversation: 'Hội thoại ngắn (Part 3)',
  conversation: 'Hội thoại ngắn (Part 3)',
  conversations: 'Hội thoại ngắn (Part 3)',
  listening_part_3: 'Hội thoại ngắn (Part 3)',
  part4: 'Bài nói ngắn (Part 4)',
  part_4: 'Bài nói ngắn (Part 4)',
  short_talk: 'Bài nói ngắn (Part 4)',
  talks: 'Bài nói ngắn (Part 4)',
  listening_part_4: 'Bài nói ngắn (Part 4)',
  dictation: 'Chép chính tả',
  dictation_blank: 'Điền từ bài nghe',
  dictation_blanks: 'Điền từ bài nghe',
  dictation_sentence: 'Chép chính tả cả câu',
  listening_dictation: 'Chép chính tả',
  listening_comprehension: 'Nghe hiểu hội thoại',
  'ô_chép_chính_tả': 'Chép chính tả',

  // Speaking
  read_aloud: 'Đọc to đoạn văn',
  repeat_after_audio: 'Nghe & Lặp lại',
  shadow_speaking: 'Nói đuổi (Shadowing)',
  describe_picture: 'Mô tả tranh',
  answer_question: 'Trả lời câu hỏi',
  personal_response: 'Phản hồi cá nhân',
  role_play: 'Đóng vai tình huống',
  situation_response: 'Xử lý tình huống',
  story_retelling: 'Kể lại câu chuyện',
  opinion_response: 'Trình bày quan điểm',
  discussion: 'Thảo luận chủ đề',

  // Writing
  word_reordering: 'Sắp xếp từ thành câu',
  sentence_rewriting: 'Viết lại câu',
  sentence_transformation: 'Biến đổi cấu trúc câu',
  paragraph_completion: 'Hoàn thành đoạn văn',
  paragraph_writing: 'Viết đoạn văn',
  write_message: 'Viết tin nhắn ngắn',
  write_email: 'Viết email công việc',
  write_review: 'Viết nhận xét / đánh giá',
  summarize_text: 'Tóm tắt văn bản',
  express_opinion: 'Viết bài luận quan điểm',
  guided_writing: 'Viết có hướng dẫn',

  // AI Rubric Criteria
  pronunciation: 'Phát âm',
  fluency: 'Độ lưu loát',
  grammatical_accuracy: 'Ngữ pháp',
  lexical_resource: 'Từ vựng',
  task_achievement: 'Hoàn thành nhiệm vụ',
  naturalness: 'Độ tự nhiên',
  coherence: 'Mạch lạc',
  register: 'Văn phong',

  // General & Grammar
  general: 'Luyện tập tổng hợp',
  multiple_choice: 'Trắc nghiệm chọn đáp án',
  true_false: 'Đúng / Sai',
  fill_blank: 'Điền vào chỗ trống',
  fill_in_blank: 'Điền vào chỗ trống',
  fill_in_blanks: 'Điền vào chỗ trống',
  matching: 'Nối cặp tương ứng',
  ordering: 'Sắp xếp thứ tự',
  short_answer: 'Trả lời ngắn',
  sentence_building: 'Xây dựng câu hoàn chỉnh',
  tenses: 'Các thì trong tiếng Anh',
  verb_tenses: 'Các thì của động từ',
  present_simple: 'Hiện tại đơn',
  past_simple: 'Quá khứ đơn',
  present_perfect: 'Hiện tại hoàn thành',
  articles: 'Mạo từ (a, an, the)',
  prepositions: 'Giới từ (in, on, at,...)',
  relative_clauses: 'Mệnh đề quan hệ',
  conditionals: 'Câu điều kiện',
  passive_voice: 'Câu bị động',
  subject_verb_agreement: 'Hòa hợp chủ vị',
  modal_verbs: 'Động từ khiếm khuyết',
  gerund_and_infinitive: 'Danh động từ & Động từ nguyên mẫu',
  conjunctions: 'Liên từ liên kết',
  comparisons: 'Cấu trúc so sánh',
  pronouns: 'Đại từ',
  adjectives_and_adverbs: 'Tính từ & Trạng từ',
  word_order: 'Trật tự từ trong câu',
}

const DIMENSION_EN_MAP: Record<string, string> = {
  // Reading
  main_idea: 'Main Idea',
  purpose: 'Passage Purpose',
  detail: 'Detail Information',
  detail_information: 'Detail Information',
  specific_information: 'Specific Information',
  summary: 'Passage Summary',
  title_selection: 'Title Selection',
  inference: 'Contextual Inference',
  implied_information: 'Implied Information',
  reference: 'Pronoun Reference',
  vocabulary: 'Vocabulary in Context',
  vocabulary_in_context: 'Vocabulary in Context',
  paraphrase: 'Paraphrase',
  author_attitude: "Author's Attitude",
  cause_and_effect: 'Cause & Effect',
  sentence_insertion: 'Sentence Insertion',
  sentence_completion: 'Sentence Completion',
  sentence_ordering: 'Sentence Ordering',
  paragraph_ordering: 'Paragraph Ordering',
  text_completion: 'Text Completion (Part 6)',
  single_passage: 'Single Passage (Part 7)',
  double_passage: 'Double Passage (Part 7)',
  triple_passage: 'Triple Passage (Part 7)',
  incomplete_sentences: 'Incomplete Sentences (Part 5)',
  reading_comprehension: 'Reading Comprehension',
  part5: 'Part 5 — Incomplete Sentences',
  part_5: 'Part 5 — Incomplete Sentences',
  part6: 'Part 6 — Text Completion',
  part_6: 'Part 6 — Text Completion',
  part7: 'Part 7 — Reading Comprehension',
  part_7: 'Part 7 — Reading Comprehension',
  real_world_task: 'Real-World Task',
  info_matching: 'Information Matching',
  paragraph_matching: 'Information Matching',
  specific_detail: 'Specific Detail',
  matching_information: 'Matching Information',
  matching_headings: 'Matching Headings',
  matching_people: 'Matching People',
  true_false_not_given: 'True / False / Not Given',
  verb_tense: 'Verb Tense',
  parts_of_speech: 'Parts of Speech',
  task_constraints: 'Task Constraints',

  // Listening
  part1: 'Part 1 — Picture Description',
  part_1: 'Part 1 — Picture Description',
  picture_description: 'Part 1 — Picture Description',
  listening_part_1: 'Part 1 — Picture Description',
  part2: 'Part 2 — Question & Response',
  part_2: 'Part 2 — Question & Response',
  question_response: 'Part 2 — Question & Response',
  listening_part_2: 'Part 2 — Question & Response',
  part3: 'Part 3 — Short Conversations',
  part_3: 'Part 3 — Short Conversations',
  short_conversation: 'Part 3 — Short Conversations',
  conversation: 'Part 3 — Short Conversations',
  conversations: 'Part 3 — Short Conversations',
  listening_part_3: 'Part 3 — Short Conversations',
  part4: 'Part 4 — Short Talks',
  part_4: 'Part 4 — Short Talks',
  short_talk: 'Part 4 — Short Talks',
  talks: 'Part 4 — Short Talks',
  listening_part_4: 'Part 4 — Short Talks',
  dictation: 'Dictation',
  dictation_blank: 'Fill-in-the-Blank Dictation',
  dictation_blanks: 'Fill-in-the-Blank Dictation',
  dictation_sentence: 'Sentence Dictation',
  listening_dictation: 'Dictation',
  listening_comprehension: 'Listening Comprehension',
  'ô_chép_chính_tả': 'Dictation',

  // Speaking
  read_aloud: 'Read Aloud',
  repeat_after_audio: 'Listen & Repeat',
  shadow_speaking: 'Shadow Speaking',
  describe_picture: 'Describe Picture',
  answer_question: 'Answer Question',
  personal_response: 'Personal Response',
  role_play: 'Role Play',
  situation_response: 'Situation Response',
  story_retelling: 'Story Retelling',
  opinion_response: 'Opinion Response',
  discussion: 'Topic Discussion',

  // Writing
  word_reordering: 'Word Reordering',
  sentence_rewriting: 'Sentence Rewriting',
  sentence_transformation: 'Sentence Transformation',
  paragraph_completion: 'Paragraph Completion',
  paragraph_writing: 'Paragraph Writing',
  write_message: 'Write Message',
  write_email: 'Write Business Email',
  write_review: 'Write Review',
  summarize_text: 'Summarize Text',
  express_opinion: 'Opinion Essay',
  guided_writing: 'Guided Writing',

  // AI Rubric Criteria
  pronunciation: 'Pronunciation',
  fluency: 'Fluency',
  grammatical_accuracy: 'Grammar',
  lexical_resource: 'Vocabulary',
  task_achievement: 'Task Achievement',
  naturalness: 'Naturalness',
  coherence: 'Coherence',
  register: 'Register',

  // General
  general: 'General Practice',

  // Question formats & grammar topics
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  fill_blank: 'Fill in the Blank',
  fill_in_blank: 'Fill in the Blank',
  fill_in_blanks: 'Fill in the Blanks',
  matching: 'Matching',
  ordering: 'Ordering',
  short_answer: 'Short Answer',
  sentence_building: 'Sentence Building',
  tenses: 'Tenses',
  verb_tenses: 'Verb Tenses',
  present_simple: 'Present Simple',
  past_simple: 'Past Simple',
  present_perfect: 'Present Perfect',
  articles: 'Articles',
  prepositions: 'Prepositions',
  relative_clauses: 'Relative Clauses',
  conditionals: 'Conditionals',
  passive_voice: 'Passive Voice',
  subject_verb_agreement: 'Subject–Verb Agreement',
  modal_verbs: 'Modal Verbs',
  gerund_and_infinitive: 'Gerunds & Infinitives',
  conjunctions: 'Conjunctions',
  comparisons: 'Comparisons',
  pronouns: 'Pronouns',
  adjectives_and_adverbs: 'Adjectives & Adverbs',
  word_order: 'Word Order',
}

type WeaknessWithMetricsExtras = WeaknessAnalysis & {
  domain?: string
  total_mistakes?: number
  target_aliases?: unknown[]
}

const KNOWN_WEAKNESS_SKILLS = new Set([
  'grammar',
  'reading',
  'listening',
  'writing',
  'speaking',
  'pronunciation',
  'vocabulary',
])

function normalizeWeaknessName(raw?: string | null): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

export function isOpaqueDimensionKey(raw: string): boolean {
  const clean = raw.trim()
  if (!clean) return true
  const lower = clean.toLowerCase()
  return (
    /^[0-9a-fA-F]{24}$/.test(clean) ||
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(clean) ||
    /^\d+$/.test(clean) ||
    lower.startsWith('gk_') ||
    lower.startsWith('ctx_') ||
    lower.startsWith('item_') ||
    lower === 'unknown' ||
    lower === 'unclassified'
  )
}

export function getVietnamTodayIso(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date())
    const year = parts.find((p) => p.type === 'year')?.value
    const month = parts.find((p) => p.type === 'month')?.value
    const day = parts.find((p) => p.type === 'day')?.value
    if (year && month && day) {
      return `${year}-${month}-${day}`
    }
  } catch {
    // Fallback to fixed UTC+7 offset (Vietnam has no DST)
  }
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10)
}

export function formatSkillLabel(skill: string, isVi: boolean): string {
  const s = skill.trim().toLowerCase()
  if (s === 'reading') return isVi ? 'Đọc hiểu' : 'Reading'
  if (s === 'listening') return isVi ? 'Nghe hiểu' : 'Listening'
  if (s === 'grammar') return isVi ? 'Ngữ pháp' : 'Grammar'
  if (s === 'writing') return isVi ? 'Viết' : 'Writing'
  if (s === 'speaking') return isVi ? 'Nói' : 'Speaking'
  if (s === 'pronunciation') return isVi ? 'Ngữ âm' : 'Pronunciation'
  if (s === 'vocabulary') return isVi ? 'Từ vựng' : 'Vocabulary'
  return skill
}

export function formatDimensionLabel(raw?: string | null, isVi: boolean = true): string | null {
  if (!raw) return null
  const clean = raw.trim()
  if (!clean || isOpaqueDimensionKey(clean)) return null

  const normalized = clean.toLowerCase().replace(/[\s-]+/g, '_')
  const dict = isVi ? DIMENSION_VI_MAP : DIMENSION_EN_MAP
  if (dict[normalized]) {
    return dict[normalized]
  }

  const partMatch = /^(?:listening_)?part_?(\d+)$/.exec(normalized)
  if (partMatch) {
    return `Part ${partMatch[1]}`
  }

  if (clean.includes('_') || /^[A-Z0-9]+$/.test(clean)) {
    return normalized
      .split('_')
      .filter(Boolean)
      .map((word) => {
        const inlinePart = /^part(\d+)$/.exec(word)
        if (inlinePart) return `Part ${inlinePart[1]}`
        return word.charAt(0).toUpperCase() + word.slice(1)
      })
      .join(' ')
  }

  return clean.replace(/\bPart(\d+)\b/g, 'Part $1')
}

export function resolveSkillPracticeRoute(skill: string): string {
  const s = skill.trim().toLowerCase()
  if (s === 'grammar') return '/practice/grammar'
  if (s === 'reading') return '/practice/reading'
  if (s === 'listening') return '/practice/listening'
  if (s === 'writing') return '/practice/writing'
  if (s === 'speaking') return '/practice/speaking'
  if (s === 'pronunciation') return '/vocabulary/ipa'
  if (s === 'vocabulary') return '/vocabulary/wrong-words'
  return '/practice/mistakes'
}

export function resolveWeaknessSkill(item: WeaknessAnalysis): string {
  const extended = item as WeaknessWithMetricsExtras
  const skillCandidate = String(item.skill || extended.domain || '').trim().toLowerCase()
  if (KNOWN_WEAKNESS_SKILLS.has(skillCandidate)) return skillCandidate
  const typeCandidate = String(item.weakness_type || '').trim().toLowerCase()
  if (KNOWN_WEAKNESS_SKILLS.has(typeCandidate)) return typeCandidate
  return skillCandidate || typeCandidate || 'general'
}

export function getWeaknessIdentityKey(item: WeaknessAnalysis): string {
  const skill = resolveWeaknessSkill(item)
  const target = String(
    item.dimension_id || item.target_id || item.topic_name || item.dimension_name || '',
  )
    .trim()
    .toLowerCase()
  return `${skill}:${target}`
}

export function getWeaknessNameKey(item: WeaknessAnalysis): string | null {
  const skill = resolveWeaknessSkill(item)
  const rawName = normalizeWeaknessName(item.topic_name || item.dimension_name)
  if (!rawName || rawName === 'unknown' || rawName === 'unclassified') return null
  return `${skill}:name:${rawName}`
}

export function getWeaknessDedupKeys(item: WeaknessAnalysis): string[] {
  const extended = item as WeaknessWithMetricsExtras
  const skill = resolveWeaknessSkill(item)
  const keys = new Set<string>()

  keys.add(getWeaknessIdentityKey(item))

  const idCandidates = [
    item.dimension_id,
    item.target_id,
    item.grammar_knowledge?.code,
    ...(Array.isArray(extended.target_aliases) ? extended.target_aliases : []),
  ]
  for (const candidate of idCandidates) {
    const clean = String(candidate ?? '').trim().toLowerCase()
    if (clean) {
      keys.add(`${skill}:${clean}`)
    }
  }

  const nameCandidates = [
    item.topic_name,
    item.dimension_name,
    item.grammar_knowledge?.name_vi,
    item.grammar_knowledge?.name_en,
  ]
  for (const candidate of nameCandidates) {
    const normalized = normalizeWeaknessName(candidate)
    if (normalized && normalized !== 'unknown' && normalized !== 'unclassified') {
      keys.add(`${skill}:name:${normalized}`)
    }
  }

  return Array.from(keys)
}

export function deduplicateWeaknesses(list: WeaknessAnalysis[]): WeaknessAnalysis[] {
  const merged: WeaknessAnalysis[] = []
  const indexByKey = new Map<string, number>()

  for (const item of list) {
    const keys = getWeaknessDedupKeys(item)
    let existingIdx: number | undefined
    for (const key of keys) {
      const hit = indexByKey.get(key)
      if (hit !== undefined) {
        existingIdx = hit
        break
      }
    }

    if (existingIdx === undefined) {
      const nextIdx = merged.length
      merged.push(item)
      for (const key of keys) {
        indexByKey.set(key, nextIdx)
      }
      continue
    }

    const existing = merged[existingIdx]
    const existingMetrics = getWeaknessMetrics(existing)
    const nextMetrics = getWeaknessMetrics(item)
    const existingExtended = existing as WeaknessWithMetricsExtras
    const nextExtended = item as WeaknessWithMetricsExtras
    const hasExistingMistakes = typeof existingExtended.total_mistakes === 'number'
    const hasNextMistakes = typeof nextExtended.total_mistakes === 'number'

    const mergedAliases = Array.from(
      new Set<string>([
        ...(Array.isArray(existingExtended.target_aliases)
          ? existingExtended.target_aliases.map((a) => String(a ?? '').trim()).filter(Boolean)
          : []),
        ...(Array.isArray(nextExtended.target_aliases)
          ? nextExtended.target_aliases.map((a) => String(a ?? '').trim()).filter(Boolean)
          : []),
      ]),
    )

    const existingSkill = resolveWeaknessSkill(existing)
    const nextSkill = resolveWeaknessSkill(item)
    const preferNext =
      nextMetrics.total > existingMetrics.total ||
      (nextMetrics.total === existingMetrics.total && !hasExistingMistakes && hasNextMistakes)
    const primary = preferNext ? item : existing
    const secondary = preferNext ? existing : item
    const primaryExtended = primary as WeaknessWithMetricsExtras
    const secondaryExtended = secondary as WeaknessWithMetricsExtras
    const primarySkill = preferNext ? nextSkill : existingSkill
    const secondarySkill = preferNext ? existingSkill : nextSkill
    const resolvedSkill = KNOWN_WEAKNESS_SKILLS.has(primarySkill)
      ? primarySkill
      : KNOWN_WEAKNESS_SKILLS.has(secondarySkill)
        ? secondarySkill
        : primary.skill || secondary.skill

    const combined = {
      ...secondary,
      ...primary,
      skill: (resolvedSkill || primary.skill || secondary.skill) as WeaknessAnalysis['skill'],
      grammar_knowledge: primary.grammar_knowledge || secondary.grammar_knowledge,
      dimension_id: primary.dimension_id || secondary.dimension_id,
      dimension_name: primary.dimension_name || secondary.dimension_name,
      topic_name: primary.topic_name || secondary.topic_name,
      target_id: primary.target_id || secondary.target_id,
      ...(mergedAliases.length > 0 ? { target_aliases: mergedAliases } : {}),
      ...(typeof primaryExtended.total_mistakes === 'number'
        ? { total_mistakes: primaryExtended.total_mistakes }
        : typeof secondaryExtended.total_mistakes === 'number' &&
            nextMetrics.total === existingMetrics.total
          ? { total_mistakes: secondaryExtended.total_mistakes }
          : {}),
    } as WeaknessAnalysis

    merged[existingIdx] = combined
    for (const key of getWeaknessDedupKeys(combined)) {
      indexByKey.set(key, existingIdx)
    }
  }

  return merged
}

export function getWeaknessMetrics(item: WeaknessAnalysis) {
  const extended = item as WeaknessWithMetricsExtras
  const rawAcc = item.accuracy_rate ?? item.accuracy ?? 0
  const acc = Math.round(rawAcc)
  const total = item.total_attempts ?? item.questions ?? item.attempts ?? 0
  const wrongCount =
    typeof extended.total_mistakes === 'number' && Number.isFinite(extended.total_mistakes)
      ? Math.max(0, Math.round(extended.total_mistakes))
      : Math.round((total * Math.max(0, 100 - rawAcc)) / 100)
  return { acc, total, wrongCount }
}

export function getWeaknessTitle(item: WeaknessAnalysis, isVi: boolean): string {
  if (isVi && item.grammar_knowledge?.name_vi) return item.grammar_knowledge.name_vi
  if (!isVi && item.grammar_knowledge?.name_en) return item.grammar_knowledge.name_en
  if (item.grammar_knowledge?.name_vi || item.grammar_knowledge?.name_en) {
    return item.grammar_knowledge.name_vi || item.grammar_knowledge.name_en
  }

  const candidates = [item.topic_name, item.dimension_name]
  for (const candidate of candidates) {
    const formatted = formatDimensionLabel(candidate, isVi)
    if (formatted) return formatted
  }

  // Relation IDs only supply a label when they are a known exercise code.
  for (const key of [item.target_id, item.dimension_id]) {
    if (!key) continue
    const normalized = key.toLowerCase().replace(/[\s-]+/g, '_')
    if (Object.hasOwn(DIMENSION_VI_MAP, normalized) || Object.hasOwn(DIMENSION_EN_MAP, normalized) || /^(?:listening_)?part_?\d+$/.test(normalized)) {
      const label = formatDimensionLabel(key, isVi)
      if (label) return label
    }
  }

  const skillFallback = formatSkillLabel(String(item.skill || item.weakness_type || ''), isVi)
  return skillFallback || (isVi ? 'Luyện tập trọng tâm' : 'Target Practice')
}

export function sortWeaknessesByWrongCount(list: WeaknessAnalysis[]): WeaknessAnalysis[] {
  return [...list].sort((a, b) => {
    const mA = getWeaknessMetrics(a)
    const mB = getWeaknessMetrics(b)
    if (mB.wrongCount !== mA.wrongCount) return mB.wrongCount - mA.wrongCount
    return mA.acc - mB.acc
  })
}
