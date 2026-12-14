// Server-calculated reference estimate. Do not derive this from the course target.
export interface ToeicEstimate {
  scoring_version: string
  listening_scaled_score: number | null
  reading_scaled_score: number | null
  speaking_scaled_score: number | null
  writing_scaled_score: number | null
  total_scaled_score: number | null
  sw_total_scaled_score: number | null
}
