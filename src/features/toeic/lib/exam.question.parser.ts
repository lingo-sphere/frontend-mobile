// Bộ chuẩn hóa danh sách câu hỏi đề thi TOEIC thống nhất cho Mobile (EX-06, đồng bộ với Web toeic.question.parser.ts).
import { isAudioUrl, isImageUrl } from '@/lib/media.utils'
import { getToeicQuestionId } from './exam.question.id'

export interface ParsedToeicOption {
  key: string
  text: string
}

export interface ParsedToeicQuestion {
  id: string
  questionNumber: number
  partNumber: number
  skillType: 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING'
  questionType: 'MULTIPLE_CHOICE' | 'SPEAKING' | 'WRITING'
  questionText: string
  passageText?: string
  imageUrl?: string
  audioUrl?: string
  options: ParsedToeicOption[]
  correctAnswer?: string
  explanation?: string
  preparationTimeSeconds?: number
  responseTimeSeconds?: number
  minWords?: number
  maxWords?: number
}

const SPEAKING_PROMPT_RE =
  /\b(read\s+the\s+text\s+aloud|read\s+a\s+text\s+aloud|describe\s+(the|a)\s+picture|respond\s+to\s+questions|propose\s+a\s+solution|express\s+an\s+opinion|speak\s+for)\b/i
const READ_ALOUD_SPEAKING_RE =
  /^\[?\s*read a text aloud\b|\bread the following\b[^.\n]{0,80}\baloud\b/i
const WRITING_PROMPT_RE =
  /\b(write\s+a\s+sentence|respond\s+to\s+a\s+written\s+request|write\s+an?\s+(opinion\s+)?essay|write\s+an?\s+email)\b/i

function inferMobileWritingMinWords(prompt: string, explicitMin?: unknown): number | undefined {
  const num = Number(explicitMin)
  if (Number.isFinite(num) && num > 0) return Math.round(num)
  const text = (prompt || '').trim()
  if (/^\[?\s*write a sentence based on a picture\b|\bwrite one complete sentence\b/i.test(text)) {
    return 5
  }
  const match = text.match(
    /(?:at least|minimum(?:\s+of)?|no fewer than|tối thiểu)\s+(\d{2,3})\s*(?:words|từ)|(\d{2,3})\s*[-–]\s*\d{2,3}\s*(?:words|từ)/i,
  )
  const parsed = Number(match?.[1] || match?.[2] || 0)
  if (Number.isFinite(parsed) && parsed >= 5 && parsed <= 600) return parsed
  return undefined
}

function inferMobileSpeakingTimings(
  prompt: string,
  explicitPrep?: unknown,
  explicitResp?: unknown,
): { preparationTimeSeconds?: number; responseTimeSeconds?: number } {
  const text = (prompt || '').trim()
  const prepNum = Number(explicitPrep)
  const respNum = Number(explicitResp)
  const prepMatch = text.match(/(\d{1,3})\s*seconds?\s+to\s+prepare/i)
  const respMatch = text.match(
    /(\d{1,3})\s*seconds?\s+to\s+(?:speak|read|respond)|respond\s+in\s+(\d{1,3})\s*seconds?/i,
  )
  const parsedPrep = prepMatch ? Number(prepMatch[1]) : undefined
  const parsedResp = respMatch ? Number(respMatch[1] || respMatch[2]) : undefined
  const responseTimeSeconds =
    Number.isFinite(respNum) && respNum > 0
      ? Math.round(respNum)
      : parsedResp && Number.isFinite(parsedResp) && parsedResp > 0
        ? parsedResp
        : undefined
  const preparationTimeSeconds =
    Number.isFinite(prepNum) && prepNum > 0
      ? Math.round(prepNum)
      : parsedPrep && Number.isFinite(parsedPrep) && parsedPrep > 0
        ? parsedPrep
        : responseTimeSeconds && responseTimeSeconds <= 30
          ? 3
          : undefined
  return { preparationTimeSeconds, responseTimeSeconds }
}

function resolvePartNumber(rawPart: unknown, fallback = 1): number {
  if (typeof rawPart === 'number' && Number.isFinite(rawPart) && rawPart > 0) return rawPart
  const match = String(rawPart || '').match(/(\d+)/)
  return match ? Number(match[1]) : fallback
}

function normalizeOptions(rawOptions: unknown): ParsedToeicOption[] {
  if (!Array.isArray(rawOptions)) return []
  const letters = ['A', 'B', 'C', 'D', 'E', 'F']
  return rawOptions
    .map((opt, idx) => {
      if (typeof opt === 'string') {
        return { key: letters[idx] || String(idx + 1), text: opt.trim() }
      }
      if (opt && typeof opt === 'object') {
        const obj = opt as Record<string, unknown>
        const key = String(obj.key || obj.label || letters[idx] || idx + 1)
        const text = String(obj.text || obj.textEn || obj.content || obj.label || '').trim()
        return { key, text }
      }
      return { key: letters[idx] || String(idx + 1), text: '' }
    })
    .filter((opt) => Boolean(opt.text))
}

function resolveSkillAndType(
  raw: Record<string, unknown>,
  partNumber: number,
  options: ParsedToeicOption[],
  questionText: string,
): { skillType: ParsedToeicQuestion['skillType']; questionType: ParsedToeicQuestion['questionType'] } {
  const rawSkill = String(raw.skill_type || '').toUpperCase()
  const rawType = String(raw.question_type || '').toUpperCase()
  const partStr = String(raw.part_number || '').toUpperCase()

  if (rawSkill === 'SPEAKING' || rawType === 'SPEAKING' || rawType === 'SPEAKING_AUDIO' || partStr.includes('SPEAKING')) {
    return { skillType: 'SPEAKING', questionType: 'SPEAKING' }
  }
  if (rawSkill === 'WRITING' || rawType === 'WRITING' || rawType === 'WRITING_ESSAY' || partStr.includes('WRITING')) {
    return { skillType: 'WRITING', questionType: 'WRITING' }
  }
  if (options.length === 0) {
    if (SPEAKING_PROMPT_RE.test(questionText)) {
      return { skillType: 'SPEAKING', questionType: 'SPEAKING' }
    }
    if (WRITING_PROMPT_RE.test(questionText)) {
      return { skillType: 'WRITING', questionType: 'WRITING' }
    }
  }
  if (rawSkill === 'LISTENING') return { skillType: 'LISTENING', questionType: 'MULTIPLE_CHOICE' }
  if (rawSkill === 'READING') return { skillType: 'READING', questionType: 'MULTIPLE_CHOICE' }
  return {
    skillType: partNumber >= 1 && partNumber <= 4 ? 'LISTENING' : 'READING',
    questionType: 'MULTIPLE_CHOICE',
  }
}

export function parseToeicExamQuestions(exam: Record<string, unknown> | null | undefined): ParsedToeicQuestion[] {
  if (!exam || typeof exam !== 'object') return []
  const examAudio = String(exam.audio_full_url || exam.audio_url || '').trim() || undefined

  const rawQuestions = Array.isArray(exam.questions) ? (exam.questions as Array<Record<string, unknown>>) : []
  if (rawQuestions.length > 0) {
    return rawQuestions.map((q, idx) => {
      const questionNumber =
        typeof q.question_number === 'number' && Number.isFinite(q.question_number)
          ? q.question_number
          : idx + 1
      const partNumber = resolvePartNumber(q.part_number, questionNumber <= 100 ? 1 : 5)
      const questionText = String(q.question_text || q.prompt_text_en || q.prompt || '').trim()
      const options = normalizeOptions(q.options)
      const { skillType, questionType } = resolveSkillAndType(q, partNumber, options, questionText)
      const ownAudio =
        String(q.audio_url || q.audio || '').trim() ||
        (typeof q.media_url === 'string' && isAudioUrl(q.media_url) ? q.media_url.trim() : undefined)
      const rawImage =
        typeof q.image_url === 'string' && q.image_url.trim() && !isAudioUrl(q.image_url)
          ? q.image_url.trim()
          : typeof q.media_url === 'string' && !isAudioUrl(q.media_url) && isImageUrl(q.media_url)
            ? q.media_url.trim()
            : undefined
      const rawPrep = q.prep_time_seconds ?? q.preparation_time_seconds
      const hideReadAloudSampleAudio =
        skillType === 'SPEAKING' && READ_ALOUD_SPEAKING_RE.test(questionText)
      const speakingTimings =
        skillType === 'SPEAKING'
          ? inferMobileSpeakingTimings(questionText, rawPrep, q.response_time_seconds)
          : undefined

      return {
        id: getToeicQuestionId(q, questionNumber),
        questionNumber,
        partNumber,
        skillType,
        questionType,
        questionText,
        passageText: typeof q.passage_text === 'string' ? q.passage_text : typeof q.passage === 'string' ? q.passage : undefined,
        imageUrl: rawImage,
        audioUrl: hideReadAloudSampleAudio
          ? undefined
          : ownAudio || (skillType === 'LISTENING' ? examAudio : undefined),
        options,
        correctAnswer: String(q.correct_answer || q.correct_option || '').trim() || undefined,
        explanation: typeof q.explanation === 'string' ? q.explanation : undefined,
        preparationTimeSeconds: speakingTimings?.preparationTimeSeconds,
        responseTimeSeconds: speakingTimings?.responseTimeSeconds,
        minWords:
          skillType === 'WRITING'
            ? inferMobileWritingMinWords(questionText, q.min_words)
            : typeof q.min_words === 'number'
              ? q.min_words
              : undefined,
        maxWords: typeof q.max_words === 'number' ? q.max_words : undefined,
      }
    })
  }

  const rawParts = Array.isArray(exam.parts) ? (exam.parts as Array<Record<string, unknown>>) : []
  const result: ParsedToeicQuestion[] = []
  let seq = 1

  for (const part of rawParts) {
    const partNumber = resolvePartNumber(part.part_number, 1)
    const partAudio = String(part.audio_url || '').trim() || undefined
    const partQuestions = Array.isArray(part.questions) ? (part.questions as Array<Record<string, unknown>>) : []
    for (const q of partQuestions) {
      const questionNumber =
        typeof q.question_number === 'number' && Number.isFinite(q.question_number)
          ? q.question_number
          : seq
      seq += 1
      const questionText = String(q.question_text || q.prompt_text_en || q.prompt || '').trim()
      const options = normalizeOptions(q.options)
      const { skillType, questionType } = resolveSkillAndType(
        { ...q, part_number: q.part_number ?? part.part_number },
        partNumber,
        options,
        questionText,
      )
      const ownAudio =
        String(q.audio_url || q.audio || '').trim() ||
        (typeof q.media_url === 'string' && isAudioUrl(q.media_url) ? q.media_url.trim() : undefined) ||
        partAudio
      const rawImage =
        typeof q.image_url === 'string' && q.image_url.trim() && !isAudioUrl(q.image_url)
          ? q.image_url.trim()
          : typeof part.image_url === 'string' && part.image_url.trim() && !isAudioUrl(part.image_url)
            ? part.image_url.trim()
            : typeof q.media_url === 'string' && !isAudioUrl(q.media_url) && isImageUrl(q.media_url)
              ? q.media_url.trim()
              : undefined
      const rawPrep = q.prep_time_seconds ?? q.preparation_time_seconds
      const hideReadAloudSampleAudio =
        skillType === 'SPEAKING' && READ_ALOUD_SPEAKING_RE.test(questionText)
      const speakingTimings =
        skillType === 'SPEAKING'
          ? inferMobileSpeakingTimings(questionText, rawPrep, q.response_time_seconds)
          : undefined

      result.push({
        id: getToeicQuestionId(q, questionNumber),
        questionNumber,
        partNumber,
        skillType,
        questionType,
        questionText,
        passageText: typeof q.passage_text === 'string' ? q.passage_text : typeof part.passage_text === 'string' ? part.passage_text : undefined,
        imageUrl: rawImage,
        audioUrl: hideReadAloudSampleAudio
          ? undefined
          : ownAudio || (skillType === 'LISTENING' ? examAudio : undefined),
        options,
        correctAnswer: String(q.correct_answer || q.correct_option || '').trim() || undefined,
        explanation: typeof q.explanation === 'string' ? q.explanation : undefined,
        preparationTimeSeconds: speakingTimings?.preparationTimeSeconds,
        responseTimeSeconds: speakingTimings?.responseTimeSeconds,
        minWords:
          skillType === 'WRITING'
            ? inferMobileWritingMinWords(questionText, q.min_words)
            : typeof q.min_words === 'number'
              ? q.min_words
              : undefined,
        maxWords: typeof q.max_words === 'number' ? q.max_words : undefined,
      })
    }
  }

  return result
}

export function getExamQuestionCount(exam: Record<string, unknown> | null | undefined): number {
  if (!exam || typeof exam !== 'object') return 0
  if (typeof exam.total_questions === 'number' && exam.total_questions > 0) return exam.total_questions
  if (typeof exam.question_count === 'number' && exam.question_count > 0) return exam.question_count
  if (Array.isArray(exam.questions) && exam.questions.length > 0) return exam.questions.length
  if (Array.isArray(exam.parts)) {
    return (exam.parts as Array<Record<string, unknown>>).reduce(
      (sum, part) => sum + (Array.isArray(part.questions) ? part.questions.length : 0),
      0,
    )
  }
  return 0
}
