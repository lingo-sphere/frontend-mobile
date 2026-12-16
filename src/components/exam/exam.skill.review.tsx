// Hiển thị chi tiết kết quả chấm AI cho câu Speaking/Writing trong đề thi: audio/trạng thái phát, Azure pronunciation, điểm mạnh/yếu, lỗi từ vựng/ngữ pháp và bài mẫu.
import { useEffect, useRef, useState } from 'react'
import { View, Text, TouchableOpacity, Share, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Volume2, Square, Sparkles, AlertTriangle, Copy, CheckCircle2, BookOpen } from 'lucide-react-native'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { isAudioUrl, preparePlayableAudioUri } from '@/lib/media.utils'
import { useTheme } from '@/contexts/theme.context'

interface GrammarDiffItem {
  original?: string
  corrected?: string
  correction?: string
  suggestion?: string
  explanation?: string
  type?: string
}

type VocabErrorItem = GrammarDiffItem | string

interface AzureAssessmentEntry {
  turn_number?: number
  assessment?: {
    accuracy?: number
    fluency?: number
    words?: Array<{
      word: string
      accuracy?: number
      phonemes?: Array<{ phoneme: string; accuracy?: number }>
    }>
  }
}

export interface ExamSkillReviewItem {
  question_id?: string | {
    _id?: string
    part_number?: number | string
    skill_type?: string
    question_type?: string
    question_text_en?: string
  }
  part_number?: number | string
  question_number?: number
  question_text?: string
  skill_type?: string
  question_type?: string
  is_skipped?: boolean
  selected_option?: string
  whisper_transcript?: string
  ai_score?: number
  ai_feedback?: {
    pronunciation_score?: number
    fluency_score?: number
    task_achievement_score?: number
    coherence_score?: number
    grammar_score?: number
    vocabulary_score?: number
    detailed_comment?: string
    improvement_tips?: string[]
    strengths?: string[]
    weaknesses?: string[]
    evaluation_failed?: boolean
    grammar_errors?: GrammarDiffItem[]
    vocabulary_errors?: VocabErrorItem[]
    improved_version?: string
    suggested_version?: string
    sample_essay?: string
    revised_essay?: string
    better_alternative?: string
    mispronounced_words?: string[]
    azure_assessments?: AzureAssessmentEntry[]
    task_assessment?: {
      outcome?: 'ON_TASK' | 'PARTIAL' | 'OFF_TOPIC' | 'UNGRADABLE' | 'UNCERTAIN' | string
      reason?: string
    }
    score_policy?: {
      pre_policy_score?: number
      final_score?: number
      applied_cap?: number | null
      reason_code?: string
      cap_reasons?: Array<{ code?: string; cap?: number; detail?: string }>
    }
  }
}

function resolveMobileReviewSkill(item: ExamSkillReviewItem): 'SPEAKING' | 'WRITING' | null {
  const populated = item.question_id && typeof item.question_id === 'object' ? item.question_id : null
  const skillType = String(item.skill_type || populated?.skill_type || '').toUpperCase()
  const qType = String(item.question_type || populated?.question_type || '').toUpperCase()
  const partNum = Number(item.part_number ?? populated?.part_number)
  const rawPart = String(item.part_number ?? populated?.part_number ?? '').toLowerCase()

  if (
    skillType === 'SPEAKING' ||
    qType === 'SPEAKING' ||
    partNum === 8 ||
    rawPart.includes('speak') ||
    Boolean(item.whisper_transcript) ||
    item.ai_feedback?.pronunciation_score !== undefined ||
    item.ai_feedback?.fluency_score !== undefined
  ) {
    return 'SPEAKING'
  }
  if (
    skillType === 'WRITING' ||
    qType === 'WRITING' ||
    qType === 'ESSAY' ||
    partNum === 9 ||
    rawPart.includes('writ') ||
    item.ai_feedback?.task_achievement_score !== undefined ||
    item.ai_feedback?.coherence_score !== undefined
  ) {
    return 'WRITING'
  }
  return null
}

export function ExamSkillReview({
  answers,
  items,
}: {
  answers?: ExamSkillReviewItem[]
  items?: ExamSkillReviewItem[]
}) {
  const list = (items ?? answers ?? []).filter(
    (item) =>
      resolveMobileReviewSkill(item) !== null ||
      Boolean(item.ai_feedback) ||
      Boolean(item.whisper_transcript),
  )
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const { colors, isDark } = useTheme()
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  const [loadingKey, setLoadingKey] = useState<string | null>(null)
  const mountedRef = useRef(true)
  const requestSeqRef = useRef(0)

  const { playUrl, stop } = useImperativeAudioPlayer({
    onFinish: () => {
      if (mountedRef.current) {
        setPlayingKey(null)
      }
    },
  })

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stop()
    }
  }, [stop])

  const handleToggleAudio = async (itemKey: string, rawAudio: string) => {
    if (playingKey === itemKey) {
      requestSeqRef.current += 1
      stop()
      setPlayingKey(null)
      setLoadingKey(null)
      return
    }

    const reqId = requestSeqRef.current + 1
    requestSeqRef.current = reqId
    stop()
    setPlayingKey(null)
    setLoadingKey(itemKey)

    try {
      const playableUri = await preparePlayableAudioUri(rawAudio)
      if (!mountedRef.current || requestSeqRef.current !== reqId) return
      if (!playableUri) {
        setLoadingKey(null)
        return
      }
      const started = await playUrl(playableUri)
      if (!mountedRef.current || requestSeqRef.current !== reqId) return
      setLoadingKey(null)
      setPlayingKey(started ? itemKey : null)
    } catch {
      if (mountedRef.current && requestSeqRef.current === reqId) {
        setLoadingKey(null)
        setPlayingKey(null)
      }
    }
  }

  if (!list.length) return null

  const warningTextColor = isDark ? '#FCD34D' : '#92400E'
  const errorTextColor = isDark ? '#FDA4AF' : '#BE123C'
  const successTextColor = isDark ? '#6EE7B7' : '#047857'
  const aiTextColor = isDark ? '#D8B4FE' : '#6B21A8'
  const infoTextColor = isDark ? '#7DD3FC' : '#0369A1'

  return (
    <View className="gap-3">
      {list.map((item, idx) => {
        const fb = item.ai_feedback || {}
        const answer = item.selected_option || ''
        const isAudio =
          answer.startsWith('data:audio') ||
          answer.startsWith('file://') ||
          answer.startsWith('content://') ||
          answer.startsWith('blob:') ||
          isAudioUrl(answer)
        const populatedQ = item.question_id && typeof item.question_id === 'object' ? item.question_id : null
        const itemKey = String(populatedQ?._id || (typeof item.question_id === 'string' ? item.question_id : '') || item.question_number || idx)
        const resolvedSkill = resolveMobileReviewSkill(item)
        const isSpeaking = resolvedSkill === 'SPEAKING' || isAudio
        const isItemPlaying = playingKey === itemKey
        const isItemLoading = loadingKey === itemKey

        const rubric = [
          { label: isEn ? 'Pronunciation' : 'Phát âm', val: fb.pronunciation_score },
          { label: isEn ? 'Fluency' : 'Trôi chảy', val: fb.fluency_score },
          { label: isEn ? 'Task' : 'Nội dung', val: fb.task_achievement_score },
          { label: isEn ? 'Coherence' : 'Mạch lạc', val: fb.coherence_score },
          { label: isEn ? 'Grammar' : 'Ngữ pháp', val: fb.grammar_score },
          { label: isEn ? 'Vocab' : 'Từ vựng', val: fb.vocabulary_score },
        ].filter((r) => typeof r.val === 'number')

        const sampleText =
          fb.improved_version ||
          fb.suggested_version ||
          fb.sample_essay ||
          fb.revised_essay ||
          fb.better_alternative ||
          ''

        const strengths = Array.isArray(fb.strengths) ? fb.strengths.filter(Boolean) : []
        const weaknesses = Array.isArray(fb.weaknesses) ? fb.weaknesses.filter(Boolean) : []
        const grammarDiffs = Array.isArray(fb.grammar_errors) ? fb.grammar_errors : []
        const vocabErrors = Array.isArray(fb.vocabulary_errors) ? fb.vocabulary_errors : []
        const azureList = Array.isArray(fb.azure_assessments) ? fb.azure_assessments : []
        const mispronounced = Array.isArray(fb.mispronounced_words) ? fb.mispronounced_words : []
        const taskAssessment = fb.task_assessment
        const scorePolicy = fb.score_policy
        const capReasons = Array.isArray(scorePolicy?.cap_reasons)
          ? scorePolicy.cap_reasons.filter((r) => Boolean(r?.detail))
          : []
        const outcome = String(taskAssessment?.outcome || '').toUpperCase()
        const showTaskGateBanner =
          Boolean(outcome && outcome !== 'ON_TASK') ||
          capReasons.length > 0 ||
          (typeof scorePolicy?.applied_cap === 'number' &&
            typeof scorePolicy?.pre_policy_score === 'number' &&
            scorePolicy.final_score !== scorePolicy.pre_policy_score)

        return (
          <View key={itemKey} className="bg-surface rounded-2xl p-4 border border-border/80 gap-2.5">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-xs font-black text-primary uppercase">
                {isSpeaking ? 'Speaking' : 'Writing'} #{item.question_number || idx + 1}
              </Text>
              {typeof item.ai_score === 'number' ? (
                <View className="bg-primarySoft px-2.5 py-0.5 rounded-full border border-primary/20">
                  <Text className="text-xs font-black text-primary">
                    {Math.round(item.ai_score)} / 100
                  </Text>
                </View>
              ) : null}
            </View>

            {item.question_text ? (
              <Text className="text-xs font-bold text-textPrimary leading-4">
                {item.question_text}
              </Text>
            ) : null}

            {isAudio ? (
              <TouchableOpacity
                onPress={() => void handleToggleAudio(itemKey, answer)}
                disabled={isItemLoading}
                activeOpacity={0.8}
                className="flex-row items-center gap-2 bg-primarySoft px-3 py-2 rounded-xl border border-primary/25 self-start"
              >
                {isItemLoading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : isItemPlaying ? (
                  <Square size={14} color={colors.primary} fill={colors.primary} />
                ) : (
                  <Volume2 size={15} color={colors.primary} />
                )}
                <Text className="text-xs font-bold text-primary">
                  {isItemLoading
                    ? isEn
                      ? 'Preparing audio...'
                      : 'Đang chuẩn bị bản thu...'
                    : isItemPlaying
                      ? isEn
                        ? 'Stop playback'
                        : 'Dừng phát bản thu'
                      : isEn
                        ? 'Play your recording'
                        : 'Nghe lại bản ghi âm'}
                </Text>
              </TouchableOpacity>
            ) : answer ? (
              <View className="bg-surfaceSubtle rounded-xl p-3 border border-border/60">
                <Text selectable className="text-xs text-textPrimary leading-5">
                  {answer}
                </Text>
              </View>
            ) : null}

            {item.whisper_transcript ? (
              <View className="bg-surfaceSubtle rounded-xl p-2.5 border border-border/60">
                <Text className="text-[10px] font-bold uppercase text-textTertiary mb-0.5">
                  Transcript
                </Text>
                <Text selectable className="text-xs text-textSecondary italic leading-4">
                  "{item.whisper_transcript}"
                </Text>
              </View>
            ) : null}

            {fb.evaluation_failed ? (
              <View
                className="flex-row items-center gap-1.5 rounded-xl p-2.5 border"
                style={{
                  backgroundColor: colors.warningSoft,
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.3)',
                }}
              >
                <AlertTriangle size={14} color={colors.warning} />
                <Text className="text-xs font-semibold flex-1" style={{ color: warningTextColor }}>
                  {isEn
                    ? 'AI grading failed for this response.'
                    : 'Chưa thể chấm AI cho câu trả lời này.'}
                </Text>
              </View>
            ) : null}

            {showTaskGateBanner && !fb.evaluation_failed ? (
              <View
                className="rounded-xl p-3 gap-1.5 border"
                style={{
                  backgroundColor:
                    outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
                      ? colors.errorSoft
                      : colors.warningSoft,
                  borderColor:
                    outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
                      ? isDark ? 'rgba(244, 63, 94, 0.35)' : 'rgba(225, 29, 72, 0.25)'
                      : isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(217, 119, 6, 0.3)',
                }}
              >
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-1.5 flex-1">
                    <AlertTriangle
                      size={13}
                      color={outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE' ? colors.error : colors.warning}
                    />
                    <Text
                      className="text-[11px] font-black"
                      style={{
                        color:
                          outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
                            ? errorTextColor
                            : warningTextColor,
                      }}
                    >
                      {outcome === 'OFF_TOPIC'
                        ? isEn ? 'Off-topic response' : 'Trả lời lạc đề'
                        : outcome === 'UNGRADABLE'
                          ? isEn ? 'Insufficient speech / text' : 'Chưa đủ dữ liệu chấm điểm'
                          : outcome === 'PARTIAL'
                            ? isEn ? 'Partially fulfilled task' : 'Mới đáp ứng một phần đề bài'
                            : isEn ? 'Score policy cap applied' : 'Áp dụng trần điểm theo quy chuẩn'}
                    </Text>
                  </View>
                  {typeof scorePolicy?.applied_cap === 'number' ? (
                    <Text
                      className="text-[11px] font-extrabold"
                      style={{
                        color:
                          outcome === 'OFF_TOPIC' || outcome === 'UNGRADABLE'
                            ? errorTextColor
                            : warningTextColor,
                      }}
                    >
                      {isEn ? `Cap ${scorePolicy.applied_cap}` : `Trần ${scorePolicy.applied_cap}/100`}
                    </Text>
                  ) : null}
                </View>
                {taskAssessment?.reason ? (
                  <Text className="text-xs text-textPrimary leading-4">
                    {taskAssessment.reason}
                  </Text>
                ) : null}
                {capReasons.map((cr, crIdx) => (
                  <Text key={`${cr.code || 'cap'}-${crIdx}`} className="text-xs text-textSecondary leading-4">
                    • {cr.detail}
                  </Text>
                ))}
              </View>
            ) : null}

            {rubric.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5">
                {rubric.map((r) => (
                  <View
                    key={r.label}
                    className="px-2.5 py-1 rounded-lg bg-surfaceSubtle border border-border/70"
                  >
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {r.label}: <Text className="text-primary">{Math.round(r.val!)}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {strengths.length > 0 ? (
              <View
                className="rounded-xl p-3 gap-1 border"
                style={{
                  backgroundColor: colors.successSoft,
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.32)' : 'rgba(16, 185, 129, 0.25)',
                }}
              >
                <View className="flex-row items-center gap-1.5 mb-0.5">
                  <CheckCircle2 size={13} color={colors.success} />
                  <Text className="text-[11px] font-black" style={{ color: successTextColor }}>
                    {isEn ? 'Strengths' : 'Điểm mạnh'}
                  </Text>
                </View>
                {strengths.map((point, sIdx) => (
                  <Text key={sIdx} className="text-xs text-textPrimary leading-4">
                    • {point}
                  </Text>
                ))}
              </View>
            ) : null}

            {weaknesses.length > 0 ? (
              <View
                className="rounded-xl p-3 gap-1 border"
                style={{
                  backgroundColor: colors.warningSoft,
                  borderColor: isDark ? 'rgba(245, 158, 11, 0.32)' : 'rgba(217, 119, 6, 0.25)',
                }}
              >
                <View className="flex-row items-center gap-1.5 mb-0.5">
                  <AlertTriangle size={13} color={colors.warning} />
                  <Text className="text-[11px] font-black" style={{ color: warningTextColor }}>
                    {isEn ? 'Areas to Improve' : 'Điểm cần cải thiện'}
                  </Text>
                </View>
                {weaknesses.map((point, wIdx) => (
                  <Text key={wIdx} className="text-xs text-textPrimary leading-4">
                    • {point}
                  </Text>
                ))}
              </View>
            ) : null}

            {azureList.length > 0 || mispronounced.length > 0 ? (
              <View
                className="rounded-xl p-3 gap-1.5 border"
                style={{
                  backgroundColor: colors.aiSoft,
                  borderColor: isDark ? 'rgba(168, 85, 247, 0.32)' : 'rgba(147, 51, 234, 0.22)',
                }}
              >
                <Text className="text-[11px] font-black" style={{ color: aiTextColor }}>
                  {isEn ? 'Azure Pronunciation Assessment' : 'Đánh giá phát âm Azure'}
                </Text>
                {azureList.map((entry, aIdx) => (
                  <View key={aIdx} className="gap-1">
                    {typeof entry.assessment?.accuracy === 'number' ? (
                      <Text className="text-[11px] text-textSecondary font-semibold">
                        {isEn ? 'Accuracy' : 'Độ chính xác'}: {Math.round(entry.assessment.accuracy)}%
                        {typeof entry.assessment.fluency === 'number'
                          ? ` · ${isEn ? 'Fluency' : 'Trôi chảy'}: ${Math.round(entry.assessment.fluency)}%`
                          : ''}
                      </Text>
                    ) : null}
                    {Array.isArray(entry.assessment?.words) && entry.assessment.words.length > 0 ? (
                      <View className="flex-row flex-wrap gap-1">
                        {entry.assessment.words
                          .filter((w) => typeof w.accuracy === 'number' && w.accuracy < 75)
                          .slice(0, 8)
                          .map((w, wIdx) => (
                            <View
                              key={wIdx}
                              className="px-2 py-0.5 rounded-md border"
                              style={{
                                backgroundColor: colors.errorSoft,
                                borderColor: isDark ? 'rgba(244, 63, 94, 0.35)' : 'rgba(225, 29, 72, 0.25)',
                              }}
                            >
                              <Text className="text-[10px] font-bold" style={{ color: errorTextColor }}>
                                {w.word} ({Math.round(w.accuracy || 0)}%)
                              </Text>
                            </View>
                          ))}
                      </View>
                    ) : null}
                  </View>
                ))}
                {mispronounced.length > 0 ? (
                  <Text className="text-[11px] font-medium" style={{ color: errorTextColor }}>
                    {isEn ? 'Words to practice: ' : 'Từ cần luyện phát âm: '}
                    {mispronounced.join(', ')}
                  </Text>
                ) : null}
              </View>
            ) : null}

            {grammarDiffs.length > 0 ? (
              <View
                className="rounded-xl p-3 gap-2 border"
                style={{
                  backgroundColor: colors.errorSoft,
                  borderColor: isDark ? 'rgba(244, 63, 94, 0.32)' : 'rgba(225, 29, 72, 0.22)',
                }}
              >
                <Text className="text-[11px] font-black" style={{ color: errorTextColor }}>
                  {isEn ? 'Grammar & Expression Corrections' : 'Sửa lỗi ngữ pháp & diễn đạt'}
                </Text>
                {grammarDiffs.map((g, gIdx) => {
                  const fix = g.corrected || g.correction || g.suggestion || ''
                  return (
                    <View
                      key={gIdx}
                      className="gap-0.5 pt-1.5 border-t"
                      style={{ borderTopColor: isDark ? 'rgba(244, 63, 94, 0.2)' : 'rgba(225, 29, 72, 0.12)' }}
                    >
                      {g.original ? (
                        <Text className="text-xs line-through" style={{ color: errorTextColor }}>
                          {g.original}
                        </Text>
                      ) : null}
                      {fix ? (
                        <Text className="text-xs font-bold" style={{ color: successTextColor }}>
                          → {fix}
                        </Text>
                      ) : null}
                      {g.explanation ? (
                        <Text className="text-[11px] text-textSecondary leading-4">
                          {g.explanation}
                        </Text>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ) : null}

            {vocabErrors.length > 0 ? (
              <View
                className="rounded-xl p-3 gap-2 border"
                style={{
                  backgroundColor: colors.infoSoft,
                  borderColor: isDark ? 'rgba(56, 189, 248, 0.32)' : 'rgba(2, 132, 199, 0.22)',
                }}
              >
                <View className="flex-row items-center gap-1.5">
                  <BookOpen size={13} color={colors.info} />
                  <Text className="text-[11px] font-black" style={{ color: infoTextColor }}>
                    {isEn ? 'Vocabulary Suggestions' : 'Gợi ý & sửa lỗi từ vựng'}
                  </Text>
                </View>
                {vocabErrors.map((v, vIdx) => {
                  if (typeof v === 'string') {
                    return (
                      <Text key={vIdx} className="text-xs text-textPrimary leading-4">
                        • {v}
                      </Text>
                    )
                  }
                  const fix = v.corrected || v.correction || v.suggestion || ''
                  return (
                    <View
                      key={vIdx}
                      className="gap-0.5 pt-1.5 border-t"
                      style={{ borderTopColor: isDark ? 'rgba(56, 189, 248, 0.2)' : 'rgba(2, 132, 199, 0.12)' }}
                    >
                      {v.original ? (
                        <Text className="text-xs line-through" style={{ color: errorTextColor }}>
                          {v.original}
                        </Text>
                      ) : null}
                      {fix ? (
                        <Text className="text-xs font-bold" style={{ color: successTextColor }}>
                          → {fix}
                        </Text>
                      ) : null}
                      {v.explanation ? (
                        <Text className="text-[11px] text-textSecondary leading-4">
                          {v.explanation}
                        </Text>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            ) : null}

            {sampleText ? (
              <View
                className="rounded-xl p-3 gap-1.5 border"
                style={{
                  backgroundColor: colors.successSoft,
                  borderColor: isDark ? 'rgba(16, 185, 129, 0.32)' : 'rgba(16, 185, 129, 0.25)',
                }}
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1">
                    <Sparkles size={13} color={colors.success} />
                    <Text className="text-[11px] font-black" style={{ color: successTextColor }}>
                      {isEn ? 'Revised / Sample Response' : 'Bài sửa mẫu tham khảo'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => void Share.share({ message: sampleText })}
                    className="flex-row items-center gap-1 px-2 py-0.5 rounded-md"
                    style={{ backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.12)' }}
                  >
                    <Copy size={11} color={colors.success} />
                    <Text className="text-[10px] font-bold" style={{ color: successTextColor }}>
                      {isEn ? 'Copy' : 'Sao chép'}
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text selectable className="text-xs text-textPrimary leading-5">
                  {sampleText}
                </Text>
              </View>
            ) : null}

            {fb.detailed_comment ? (
              <Text className="text-xs text-textSecondary leading-5">
                {fb.detailed_comment}
              </Text>
            ) : null}

            {Array.isArray(fb.improvement_tips) && fb.improvement_tips.length > 0 ? (
              <View className="gap-1">
                {fb.improvement_tips.map((tip, tIdx) => (
                  <Text key={tIdx} className="text-[11px] text-textSecondary leading-4">
                    • {tip}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        )
      })}
    </View>
  )
}
