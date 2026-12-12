// Tính điểm nâng cấp hồ sơ sau khi thi TOEIC chuẩn ETS tách riêng L&R (/990) và S&W (/400), đồng bộ Backend & Web.
export interface PlacementProfile {
  placement_test_score?: number | null
  placement_listening_score?: number | null
  placement_reading_score?: number | null
  placement_speaking_score?: number | null
  placement_writing_score?: number | null
  placement_2skills_test_score?: number | null
  placement_2skills_listening_score?: number | null
  placement_2skills_reading_score?: number | null
  placement_4skills_test_score?: number | null
  placement_4skills_listening_score?: number | null
  placement_4skills_reading_score?: number | null
  placement_4skills_speaking_score?: number | null
  placement_4skills_writing_score?: number | null
  placement_skills_type?: string | null
  target_toeic_score?: number | null
  target_toeic_2skills_score?: number | null
  target_toeic_4skills_score?: number | null
}

export interface ScoreUpgrade {
  is4Skills: boolean
  newTotal: number
  newLrTotal: number
  newSwTotal: number
  newListening: number
  newReading: number
  newSpeaking: number
  newWriting: number
}

const MAX_LR_SCORE = 990
const MAX_SW_SCORE = 400

const num = (value: unknown) => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/** Chuẩn ETS tách riêng L&R (/990) và S&W (/400); `newTotal` luôn là điểm L&R tối đa 990. */
export function buildScoreUpgradeData(
  result: Record<string, unknown>,
  is4Skills: boolean,
): ScoreUpgrade {
  const listening = Math.min(495, Math.max(0, num(result.listening_scaled_score ?? result.listening_score)))
  const reading = Math.min(495, Math.max(0, num(result.reading_scaled_score ?? result.reading_score)))
  const speaking = is4Skills ? Math.min(200, Math.max(0, num(result.speaking_scaled_score))) : 0
  const writing = is4Skills ? Math.min(200, Math.max(0, num(result.writing_scaled_score))) : 0

  const rawLr = num(result.total_scaled_score ?? result.total_score) || listening + reading
  const newLrTotal = Math.min(MAX_LR_SCORE, Math.max(0, rawLr))
  const rawSw = is4Skills ? num(result.sw_total_scaled_score) || speaking + writing : 0
  const newSwTotal = is4Skills ? Math.min(MAX_SW_SCORE, Math.max(0, rawSw)) : 0

  return {
    is4Skills,
    newTotal: newLrTotal,
    newLrTotal,
    newSwTotal,
    newListening: listening,
    newReading: reading,
    newSpeaking: speaking,
    newWriting: writing,
  }
}

export function currentPlacementScores(
  user: PlacementProfile | null | undefined,
  mode?: '2SKILLS' | '4SKILLS',
) {
  const activeMode: '2SKILLS' | '4SKILLS' =
    mode ?? (user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS')
  const is4 = activeMode === '4SKILLS'
  const matchesFlat = (user?.placement_skills_type === '4SKILLS') === is4

  const listening = Math.min(
    495,
    Math.max(
      0,
      is4
        ? num(user?.placement_4skills_listening_score ?? (matchesFlat ? user?.placement_listening_score : 0))
        : num(user?.placement_2skills_listening_score ?? (matchesFlat ? user?.placement_listening_score : 0)),
    ),
  )
  const reading = Math.min(
    495,
    Math.max(
      0,
      is4
        ? num(user?.placement_4skills_reading_score ?? (matchesFlat ? user?.placement_reading_score : 0))
        : num(user?.placement_2skills_reading_score ?? (matchesFlat ? user?.placement_reading_score : 0)),
    ),
  )
  const speaking = is4
    ? Math.min(200, Math.max(0, num(user?.placement_4skills_speaking_score ?? user?.placement_speaking_score)))
    : 0
  const writing = is4
    ? Math.min(200, Math.max(0, num(user?.placement_4skills_writing_score ?? user?.placement_writing_score)))
    : 0

  const explicitTotal = is4
    ? user?.placement_4skills_test_score ?? (matchesFlat ? user?.placement_test_score : null)
    : user?.placement_2skills_test_score ?? (matchesFlat ? user?.placement_test_score : null)

  const lrSum = Math.min(MAX_LR_SCORE, listening + reading)
  const explicitNum = explicitTotal != null ? num(explicitTotal) : 0
  // Bảo vệ dữ liệu cũ từng cộng gộp > 990: ưu tiên L+R hoặc kẹp tối đa 990.
  const lrTotal =
    explicitNum > 0
      ? explicitNum > MAX_LR_SCORE
        ? lrSum > 0
          ? lrSum
          : MAX_LR_SCORE
        : explicitNum
      : lrSum
  const swTotal = is4 ? Math.min(MAX_SW_SCORE, speaking + writing) : 0

  const rawTarget = is4
    ? num(user?.target_toeic_4skills_score ?? (matchesFlat ? user?.target_toeic_score : 0))
    : num(user?.target_toeic_2skills_score ?? (matchesFlat ? user?.target_toeic_score : 0))
  const target = rawTarget > MAX_LR_SCORE ? MAX_LR_SCORE : rawTarget

  return {
    total: lrTotal,
    lrTotal,
    swTotal,
    listening,
    reading,
    speaking,
    writing,
    target,
    maxScore: MAX_LR_SCORE,
    swMaxScore: MAX_SW_SCORE,
    skillsType: activeMode,
  }
}

export function isHigherPlacement(
  next: ScoreUpgrade,
  current: ReturnType<typeof currentPlacementScores>,
): boolean {
  const hasAnyScore = next.newLrTotal > 0 || (next.is4Skills && next.newSwTotal > 0)
  // So sánh theo TỔNG điểm (L&R, và S&W với đề 4 kỹ năng), không theo từng kỹ năng lẻ
  return (
    hasAnyScore &&
    (next.newLrTotal > current.lrTotal || (next.is4Skills && next.newSwTotal > current.swTotal))
  )
}

/** Điểm mới có khác điểm hồ sơ hay không (dùng cho bài test đầu vào: cập nhật cả khi thấp hơn). */
export function isDifferentPlacement(
  next: ScoreUpgrade,
  current: ReturnType<typeof currentPlacementScores>,
): boolean {
  const hasAnyScore = next.newLrTotal > 0 || (next.is4Skills && next.newSwTotal > 0)
  return (
    hasAnyScore &&
    (next.newLrTotal !== current.lrTotal ||
      next.newListening !== current.listening ||
      next.newReading !== current.reading ||
      (next.is4Skills &&
        (next.newSwTotal !== current.swTotal ||
          next.newSpeaking !== current.speaking ||
          next.newWriting !== current.writing)))
  )
}

export function placementProfilePayload(next: ScoreUpgrade, user: PlacementProfile | null | undefined) {
  const rawExistingTarget = next.is4Skills
    ? num(user?.target_toeic_4skills_score ?? user?.target_toeic_score)
    : num(user?.target_toeic_2skills_score ?? user?.target_toeic_score)
  const existingTarget = Math.min(MAX_LR_SCORE, rawExistingTarget)
  const resolvedTarget =
    existingTarget && existingTarget > next.newLrTotal
      ? existingTarget
      : Math.min(MAX_LR_SCORE, Math.ceil((next.newLrTotal + 50) / 10) * 10)

  return {
    placement_test_score: next.newLrTotal,
    placement_listening_score: next.newListening,
    placement_reading_score: next.newReading,
    placement_speaking_score: next.is4Skills ? next.newSpeaking : undefined,
    placement_writing_score: next.is4Skills ? next.newWriting : undefined,
    ...(next.is4Skills
      ? {
          placement_4skills_test_score: next.newLrTotal,
          placement_4skills_listening_score: next.newListening,
          placement_4skills_reading_score: next.newReading,
          placement_4skills_speaking_score: next.newSpeaking,
          placement_4skills_writing_score: next.newWriting,
          target_toeic_4skills_score: resolvedTarget,
        }
      : {
          placement_2skills_test_score: next.newLrTotal,
          placement_2skills_listening_score: next.newListening,
          placement_2skills_reading_score: next.newReading,
          target_toeic_2skills_score: resolvedTarget,
        }),
    placement_skills_type: next.is4Skills ? ('4SKILLS' as const) : ('2SKILLS' as const),
    target_toeic_score: resolvedTarget,
    current_estimated_score: next.newLrTotal,
    is_score_manually_edited: false,
    placement_tested_at: new Date().toISOString(),
  }
}
