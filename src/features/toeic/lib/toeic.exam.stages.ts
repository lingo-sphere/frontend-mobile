// Bộ phân loại và tổ chức các chặng thi TOEIC tuần tự 1 chiều theo chuẩn ETS (Listening -> Reading -> Speaking -> Writing).

export type ToeicExamStageKey = 'LISTENING' | 'READING' | 'SPEAKING' | 'WRITING'

export interface ToeicStageClassifiableQuestion {
  questionType?: 'MULTIPLE_CHOICE' | 'SPEAKING' | 'WRITING' | string
  skillType?: string
  partNumber?: number | string
  questionNumber?: number
}

export interface ToeicExamStage {
  key: ToeicExamStageKey
  order: number
  labelVi: string
  labelEn: string
  subtitleVi: string
  subtitleEn: string
  tipsVi: string[]
  tipsEn: string[]
  questionIndices: number[]
  firstIndex: number
  lastIndex: number
}

interface ToeicStageMetadata {
  order: number
  labelVi: string
  labelEn: string
  subtitleVi: string
  subtitleEn: string
  tipsVi: string[]
  tipsEn: string[]
}

export const TOEIC_STAGE_ORDER: readonly ToeicExamStageKey[] = [
  'LISTENING',
  'READING',
  'SPEAKING',
  'WRITING',
] as const

const STAGE_METADATA: Record<ToeicExamStageKey, ToeicStageMetadata> = {
  LISTENING: {
    order: 0,
    labelVi: 'Nghe hiểu',
    labelEn: 'Listening',
    subtitleVi: 'TOEIC Listening · Part 1–4',
    subtitleEn: 'TOEIC Listening · Parts 1–4',
    tipsVi: [
      'Nghe kỹ audio bằng thanh phát phía trên và chọn đáp án chính xác nhất cho từng câu.',
      'Bạn có thể phát lại audio và rà soát các câu trong phạm vi phần Nghe hiểu trước khi chuyển phần.',
      'Quy chuẩn ETS 1 chiều: sau khi chuyển sang phần tiếp theo, bạn không thể quay lại phần Nghe hiểu.',
    ],
    tipsEn: [
      'Listen carefully with the audio bar above and choose the best answer for each question.',
      'You may replay the audio and review items within Listening before moving on.',
      'ETS one-way rule: once you advance to the next section, you cannot return to Listening.',
    ],
  },
  READING: {
    order: 1,
    labelVi: 'Đọc hiểu',
    labelEn: 'Reading',
    subtitleVi: 'TOEIC Reading · Part 5–7',
    subtitleEn: 'TOEIC Reading · Parts 5–7',
    tipsVi: [
      'Đọc kỹ ngữ cảnh câu hỏi, cấu trúc ngữ pháp và đoạn văn để chọn đáp án tối ưu.',
      'Bạn có thể ghim câu khó và di chuyển tự do giữa các câu trong phần Đọc hiểu.',
      'Quy chuẩn ETS 1 chiều: sau khi chuyển sang phần tiếp theo, bạn không thể quay lại phần Đọc hiểu.',
    ],
    tipsEn: [
      'Read each sentence, grammar cue, and passage carefully before selecting your answer.',
      'You can flag tricky items and move freely among all Reading questions.',
      'ETS one-way rule: once you advance past Reading, you cannot return to this section.',
    ],
  },
  SPEAKING: {
    order: 2,
    labelVi: 'Nói',
    labelEn: 'Speaking',
    subtitleVi: 'TOEIC Speaking · Chuẩn bị & Ghi âm',
    subtitleEn: 'TOEIC Speaking · Prep & Recording',
    tipsVi: [
      'Mỗi câu có đồng hồ đếm ngược thời gian chuẩn bị và thời gian trả lời, tự động bắt đầu và dừng ghi âm khi hết giờ.',
      'Bạn có thể bấm "Bắt đầu nói ngay" để bỏ qua thời gian chuẩn bị, nghe lại bản ghi và thu âm lại nếu cần.',
      'Quy chuẩn ETS 1 chiều: sau khi chuyển sang phần tiếp theo, bạn không thể quay lại phần Nói.',
    ],
    tipsEn: [
      'Each item runs a preparation countdown followed by a response timer with automatic start and stop.',
      'You can tap "Start speaking now" to skip prep, replay your audio, and re-record if needed.',
      'ETS one-way rule: once you advance past Speaking, you cannot return to this section.',
    ],
  },
  WRITING: {
    order: 3,
    labelVi: 'Viết',
    labelEn: 'Writing',
    subtitleVi: 'TOEIC Writing · Soạn văn bản',
    subtitleEn: 'TOEIC Writing · Written Response',
    tipsVi: [
      'Đọc kỹ yêu cầu đề bài và phấn đấu đạt đủ số từ tối thiểu được khuyến nghị cho mỗi câu.',
      'Bài làm của bạn được tự động lưu nháp định kỳ trong suốt quá trình thi.',
      'Rà soát lại chính tả, ngữ pháp và cấu trúc câu trước khi bấm "Nộp bài".',
    ],
    tipsEn: [
      'Read every prompt carefully and aim to meet the recommended minimum word count.',
      'Your responses are auto-saved periodically throughout the test session.',
      'Proofread your spelling, grammar, and structure before tapping "Submit".',
    ],
  },
}

function parseNumericPart(partNumber: number | string | undefined): number | null {
  if (typeof partNumber === 'number' && Number.isFinite(partNumber)) {
    return partNumber
  }
  if (typeof partNumber === 'string') {
    const match = partNumber.match(/(\d+)/)
    if (match) {
      const parsed = Number(match[1])
      if (Number.isFinite(parsed)) return parsed
    }
  }
  return null
}

/** Phân loại 1 câu hỏi TOEIC vào đúng chặng kỹ năng chuẩn ETS. */
export function classifyToeicQuestionStage(q: ToeicStageClassifiableQuestion): ToeicExamStageKey {
  const normalizedType = String(q.questionType || '').toUpperCase()
  const normalizedSkill = String(q.skillType || '').toUpperCase()
  const normalizedPart = String(q.partNumber || '').toUpperCase()

  if (
    normalizedType === 'SPEAKING' ||
    normalizedType === 'SPEAKING_AUDIO' ||
    normalizedSkill === 'SPEAKING' ||
    normalizedPart.includes('SPEAKING')
  ) {
    return 'SPEAKING'
  }

  if (
    normalizedType === 'WRITING' ||
    normalizedType === 'WRITING_ESSAY' ||
    normalizedSkill === 'WRITING' ||
    normalizedPart.includes('WRITING')
  ) {
    return 'WRITING'
  }

  if (normalizedSkill === 'LISTENING') return 'LISTENING'
  if (normalizedSkill === 'READING') return 'READING'

  const partNum = parseNumericPart(q.partNumber)
  if (partNum !== null && partNum >= 1 && partNum <= 4) {
    return 'LISTENING'
  }

  return 'READING'
}

export function getToeicStageOrder(stageKey: ToeicExamStageKey): number {
  return STAGE_METADATA[stageKey].order
}

/** Sắp xếp câu hỏi theo đúng thứ tự chặng ETS (Listening -> Reading -> Speaking -> Writing) rồi theo số thứ tự câu. */
export function sortToeicQuestionsByStage<
  T extends ToeicStageClassifiableQuestion & { questionNumber: number },
>(questions: readonly T[]): T[] {
  return [...questions].sort((a, b) => {
    const stageDiff =
      getToeicStageOrder(classifyToeicQuestionStage(a)) -
      getToeicStageOrder(classifyToeicQuestionStage(b))
    if (stageDiff !== 0) return stageDiff
    return a.questionNumber - b.questionNumber
  })
}

/** Gom nhóm câu hỏi thành các chặng thi không rỗng theo đúng thứ tự tuần tự ETS. */
export function buildToeicExamStages(
  questions: ReadonlyArray<ToeicStageClassifiableQuestion>,
): ToeicExamStage[] {
  const buckets: Record<ToeicExamStageKey, number[]> = {
    LISTENING: [],
    READING: [],
    SPEAKING: [],
    WRITING: [],
  }

  questions.forEach((question, index) => {
    const stageKey = classifyToeicQuestionStage(question)
    buckets[stageKey].push(index)
  })

  const stages: ToeicExamStage[] = []
  for (const key of TOEIC_STAGE_ORDER) {
    const questionIndices = buckets[key]
    if (questionIndices.length === 0) continue
    const meta = STAGE_METADATA[key]
    stages.push({
      key,
      order: meta.order,
      labelVi: meta.labelVi,
      labelEn: meta.labelEn,
      subtitleVi: meta.subtitleVi,
      subtitleEn: meta.subtitleEn,
      tipsVi: meta.tipsVi,
      tipsEn: meta.tipsEn,
      questionIndices,
      firstIndex: questionIndices[0],
      lastIndex: questionIndices[questionIndices.length - 1],
    })
  }

  return stages
}

/** Khi khôi phục phiên thi đang làm dở, xác định chặng cao nhất đã có đáp án (mặc định chặng 0). */
export function resolveInitialToeicStageIndex(
  stages: ReadonlyArray<ToeicExamStage>,
  questions: ReadonlyArray<{ questionNumber: number }>,
  restoredAnswers: Record<number, string>,
): number {
  if (stages.length === 0) return 0

  for (let stageIndex = stages.length - 1; stageIndex >= 0; stageIndex -= 1) {
    const stage = stages[stageIndex]
    const hasAnyAnswer = stage.questionIndices.some((qIndex) => {
      const question = questions[qIndex]
      if (!question) return false
      return String(restoredAnswers[question.questionNumber] || '').trim().length > 0
    })
    if (hasAnyAnswer) {
      return stageIndex
    }
  }

  return 0
}
