import { useEffect, useRef, useState } from 'react'
import { AppState, Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import * as Speech from 'expo-speech'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react-native'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { useTheme } from '@/contexts/theme.context'
import type { ListeningResult } from '@/features/practice/types/listening.lifecycle'
import { Action } from '@/features/practice/components/practice.ui'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { dictationWordDiff } from '@/features/practice/lib/dictation.word.diff'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'

function ResultImage({ source, label }: { source: string; label: string }) {
  const image = useWritingImage(source)
  return image.data ? (
    <Image
      source={{ uri: image.data }}
      accessibilityLabel={label}
      contentFit="contain"
      style={{ width: '100%', height: 200, borderRadius: 16 }}
    />
  ) : image.error ? (
    <Text accessibilityRole="alert">{image.error.message}</Text>
  ) : null
}

function WordDiff({ actual, expected, vi }: { actual: string; expected: string; vi: boolean }) {
  const { colors, isDark } = useTheme()
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ color: colors.textTertiary, fontSize: 11, fontWeight: '600' }}>
        {vi ? 'Thiếu: + · Thừa: −' : 'Missing: + · Extra: −'}
      </Text>
      <Text style={{ color: colors.textPrimary, fontSize: 13.5, lineHeight: 22 }}>
        {dictationWordDiff(actual, expected).map((change, index) => (
          <Text
            key={index}
            style={{
              color:
                change.kind === 'extra'
                  ? isDark
                    ? '#FDA4AF'
                    : '#BE123C'
                  : change.kind === 'missing'
                    ? isDark
                      ? '#6EE7B7'
                      : '#047857'
                    : colors.textPrimary,
              textDecorationLine: change.kind === 'extra' ? 'line-through' : 'none',
              fontWeight: change.kind === 'match' ? '400' : '700',
            }}
          >
            {change.kind === 'missing' ? '+' : change.kind === 'extra' ? '−' : ''}
            {change.word}{' '}
          </Text>
        ))}
      </Text>
    </View>
  )
}

// Grades remain authoritative server results. Word diff only explains the answer.
export function ListeningSavedResult({
  result,
  onRetry,
  onBack,
  busy = false,
  hideBackButton = false,
}: {
  result: ListeningResult
  onRetry?: () => void
  onBack?: () => void
  busy?: boolean
  hideBackButton?: boolean
}) {
  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = !i18n.language?.toLowerCase().startsWith('en')
  const [tab, setTab] = useState<'all' | 'wrong'>('all')
  const [speaking, setSpeaking] = useState('')
  const [speechError, setSpeechError] = useState('')
  const speechRequest = useRef(0)

  useEffect(() => {
    const stop = () => {
      speechRequest.current++
      void Speech.stop().catch(() => undefined)
    }
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        stop()
        setSpeaking('')
      }
    })
    return () => {
      listener.remove()
      stop()
    }
  }, [])

  const speak = async (text: string, id: string) => {
    const request = ++speechRequest.current
    try {
      await Speech.stop()
      if (request !== speechRequest.current) return
      if (speaking === id) {
        setSpeaking('')
        return
      }
      await ensurePlaybackAudioMode()
      if (request !== speechRequest.current) return
      setSpeechError('')
      setSpeaking(id)
      const finish = () => {
        if (request === speechRequest.current) setSpeaking('')
      }
      Speech.speak(text, {
        language: 'en-US',
        useApplicationAudioSession: true,
        onDone: finish,
        onStopped: finish,
        onError: () => {
          if (request !== speechRequest.current) return
          finish()
          setSpeechError(
            vi
              ? 'Không đọc được nội dung. Hãy thử lại.'
              : 'Unable to read this text. Please try again.',
          )
        },
      })
    } catch {
      if (request === speechRequest.current) {
        setSpeaking('')
        setSpeechError(vi ? 'Không khởi động được giọng đọc.' : 'Unable to start speech.')
      }
    }
  }

  const renderSpeechPill = (text: string | undefined, id: string, label: string) => {
    if (!text?.trim()) return null
    const isActive = speaking === id
    return (
      <TouchableOpacity
        key={id}
        accessibilityRole="button"
        accessibilityLabel={isActive ? (vi ? 'Dừng đọc' : 'Stop reading') : label}
        activeOpacity={0.75}
        onPress={() => void speak(text, id)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          backgroundColor: isActive ? colors.primary : colors.surfaceSubtle,
          borderWidth: 1,
          borderColor: isActive ? colors.primary : colors.border,
        }}
      >
        {isActive ? (
          <Square size={11} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Volume2 size={13} color={colors.primary} />
        )}
        <Text
          style={{
            fontSize: 11.5,
            fontWeight: '700',
            color: isActive ? '#FFFFFF' : colors.textPrimary,
          }}
        >
          {isActive ? (vi ? 'Dừng' : 'Stop') : label}
        </Text>
      </TouchableOpacity>
    )
  }

  const details = result.details || []
  const segments = result.segment_results || []
  const total =
    result.total_questions ??
    result.total_blanks ??
    (details.length || segments.reduce((sum, row) => sum + row.answers.length, 0))
  const wrong = Math.max(0, total - result.correct_count)
  const seconds = Math.max(0, Math.floor(result.total_time_seconds || 0))
  const formattedTime = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const percent = Math.max(0, Math.min(100, Math.round(result.score_percent || 0)))
  const filteredDetails = details.filter((row) => tab === 'all' || !row.is_correct)
  const filteredSegments = segments.filter(
    (row) => tab === 'all' || row.answers.some((answer) => !answer.is_correct),
  )

  const scoreTone =
    percent >= 80
      ? {
          color: colors.success,
          softBg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
          softBorder: isDark ? 'rgba(16, 185, 129, 0.35)' : '#A7F3D0',
          label: vi ? 'Xuất sắc' : 'Excellent',
          subtitle: vi
            ? 'Bạn nắm bắt tốt thông tin và từ khóa trong bài nghe.'
            : 'Great comprehension of audio details and keywords.',
        }
      : percent >= 50
        ? {
            color: colors.warning,
            softBg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB',
            softBorder: isDark ? 'rgba(245, 158, 11, 0.35)' : '#FDE68A',
            label: vi ? 'Khá tốt' : 'Good progress',
            subtitle: vi
              ? 'Xem lại transcript và các câu sai bên dưới để tránh bẫy nghe.'
              : 'Review the transcript and mistakes below to sharpen accuracy.',
          }
        : {
            color: colors.error,
            softBg: isDark ? 'rgba(244, 63, 94, 0.16)' : '#FFF1F2',
            softBorder: isDark ? 'rgba(244, 63, 94, 0.35)' : '#FECDD3',
            label: vi ? 'Cần luyện thêm' : 'Needs practice',
            subtitle: vi
              ? 'Nghe lại từng câu kèm transcript để quen tốc độ phát âm.'
              : 'Replay with transcript to get used to pacing and pronunciation.',
          }

  const successSoftBg = isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5'
  const successBorder = isDark ? 'rgba(16, 185, 129, 0.32)' : '#A7F3D0'
  const errorSoftBg = isDark ? 'rgba(244, 63, 94, 0.15)' : '#FFF1F2'
  const errorBorder = isDark ? 'rgba(244, 63, 94, 0.32)' : '#FECDD3'
  const warningSoftBg = isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB'
  const warningBorder = isDark ? 'rgba(245, 158, 11, 0.32)' : '#FDE68A'
  const infoSoftBg = isDark ? 'rgba(79, 70, 229, 0.16)' : '#EEF2FF'
  const infoBorder = isDark ? 'rgba(129, 140, 248, 0.32)' : '#C7D2FE'

  const cardStyle = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: isDark ? 0.22 : 0.05,
    shadowRadius: 10,
    elevation: 2,
  } as const

  return (
    <View style={{ gap: 14 }}>
      {/* Executive Studio Hero Card */}
      <View style={cardStyle}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <CircularScoreGauge
            score={`${percent}%`}
            sublabel={vi ? 'CHÍNH XÁC' : 'ACCURACY'}
            percent={percent}
            size={86}
            strokeWidth={7}
            strokeColor={scoreTone.color}
          />
          <View style={{ flex: 1, gap: 6 }}>
            <View
              style={{
                alignSelf: 'flex-start',
                paddingHorizontal: 10,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: scoreTone.softBg,
                borderWidth: 1,
                borderColor: scoreTone.softBorder,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '800', color: scoreTone.color }}>
                {scoreTone.label}
              </Text>
            </View>
            <Text
              accessibilityRole="header"
              style={{
                fontSize: 16,
                fontWeight: '800',
                color: colors.textPrimary,
                letterSpacing: -0.2,
              }}
            >
              {vi ? 'Tổng kết phiên luyện nghe' : 'Listening Summary'}
            </Text>
            <Text style={{ fontSize: 12, lineHeight: 17, color: colors.textSecondary }}>
              {scoreTone.subtitle}
            </Text>
          </View>
        </View>

        {/* 3 Clean KPI Pills: Correct, Wrong, Time */}
        <View
          style={{
            flexDirection: 'row',
            gap: 8,
            paddingTop: 12,
            borderTopWidth: 1,
            borderTopColor: colors.border,
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: colors.surfaceSubtle,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 10,
              paddingVertical: 9,
              gap: 3,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase' }}>
                {vi ? 'Đúng' : 'Correct'}
              </Text>
              <CheckCircle2 size={13} color={colors.success} />
            </View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '900',
                color: colors.textPrimary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {result.correct_count}/{total}
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: colors.surfaceSubtle,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 10,
              paddingVertical: 9,
              gap: 3,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase' }}>
                {vi ? 'Chưa đúng' : 'Wrong'}
              </Text>
              <XCircle size={13} color={wrong > 0 ? colors.error : colors.success} />
            </View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '900',
                color: wrong > 0 ? colors.error : colors.success,
                fontVariant: ['tabular-nums'],
              }}
            >
              {wrong}
            </Text>
          </View>

          <View
            style={{
              flex: 1,
              backgroundColor: colors.surfaceSubtle,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: 10,
              paddingVertical: 9,
              gap: 3,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: colors.textTertiary, textTransform: 'uppercase' }}>
                {vi ? 'Thời gian' : 'Time'}
              </Text>
              <Clock size={13} color={colors.primary} />
            </View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '900',
                color: colors.textPrimary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formattedTime}
            </Text>
          </View>
        </View>

        {onRetry || (onBack && !hideBackButton) ? (
          <View style={{ gap: 8 }}>
            {onRetry ? (
              <Action
                label={vi ? 'Luyện lại bài này' : 'Practice again'}
                onPress={onRetry}
                busy={busy}
              />
            ) : null}
            {onBack && !hideBackButton ? (
              <Action
                secondary
                label={vi ? 'Quay lại danh sách' : 'Back to list'}
                onPress={onBack}
                disabled={busy}
              />
            ) : null}
          </View>
        ) : null}
      </View>

      {/* All / Mistakes Filter Pill Tabs with Counts */}
      <AnimatedSegmentedControl
        compact
        value={tab}
        onChange={(value) => setTab(value as 'all' | 'wrong')}
        options={[
          { value: 'all', label: vi ? `Tất cả (${total})` : `All (${total})` },
          { value: 'wrong', label: vi ? `Câu làm sai (${wrong})` : `Mistakes (${wrong})` },
        ]}
      />

      {speechError ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 14,
            backgroundColor: errorSoftBg,
            borderWidth: 1,
            borderColor: errorBorder,
          }}
        >
          <AlertCircle size={15} color={colors.error} />
          <Text accessibilityRole="alert" style={{ flex: 1, fontSize: 12, fontWeight: '600', color: colors.error }}>
            {speechError}
          </Text>
        </View>
      ) : null}

      {tab === 'wrong' && !filteredDetails.length && !filteredSegments.length ? (
        <View
          style={{
            backgroundColor: successSoftBg,
            borderColor: successBorder,
            borderWidth: 1,
            borderRadius: 20,
            padding: 20,
            alignItems: 'center',
            gap: 6,
          }}
        >
          <CheckCircle2 size={28} color={colors.success} />
          <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary, textAlign: 'center' }}>
            {vi ? 'Xuất sắc! Không có câu làm sai.' : 'Great job! No mistakes.'}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center' }}>
            {vi
              ? 'Chuyển sang tab Tất cả để xem lại transcript và giải thích chi tiết.'
              : 'Switch to All to review transcripts and detailed explanations.'}
          </Text>
        </View>
      ) : null}

      {/* Per-Question Review Cards (Part 1-4) */}
      {filteredDetails.map((row) => {
        const questionPos = details.indexOf(row) + 1
        const rowKey = row.question_id || String(row.question_index ?? questionPos)
        const explanationText = vi
          ? row.explanation_vi || row.explanation
          : row.explanation || row.explanation_vi
        const distractorText = vi
          ? row.distractor_reason_vi || row.distractor_reason
          : row.distractor_reason || row.distractor_reason_vi
        const hasSpeechActions = Boolean(
          row.question_text?.trim() || row.correct_answer?.trim() || row.transcript?.trim(),
        )

        return (
          <View key={rowKey} style={cardStyle}>
            {/* Card Header: Question Number + Clear Correct/Wrong Badge */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: infoSoftBg,
                  borderWidth: 1,
                  borderColor: infoBorder,
                }}
              >
                <Text accessibilityRole="header" style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
                  {vi ? 'Câu' : 'Question'} {questionPos}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: row.is_correct ? successSoftBg : errorSoftBg,
                  borderWidth: 1,
                  borderColor: row.is_correct ? successBorder : errorBorder,
                }}
              >
                {row.is_correct ? (
                  <CheckCircle2 size={13} color={colors.success} />
                ) : (
                  <XCircle size={13} color={colors.error} />
                )}
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: row.is_correct ? colors.success : colors.error,
                  }}
                >
                  {row.is_correct ? (vi ? 'Chính xác' : 'Correct') : vi ? 'Chưa đúng' : 'Incorrect'}
                </Text>
              </View>
            </View>

            {row.image_url ? (
              <ResultImage source={row.image_url} label={vi ? 'Ảnh câu hỏi' : 'Question image'} />
            ) : null}

            {row.question_text ? (
              <Text style={{ fontSize: 14, fontWeight: '700', lineHeight: 20, color: colors.textPrimary }}>
                {row.question_text}
              </Text>
            ) : null}

            {/* Color-coded User Answer vs Correct Answer Comparison Pills */}
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 8,
                padding: 10,
                borderRadius: 14,
                backgroundColor: colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textSecondary }}>
                  {vi ? 'Bạn chọn:' : 'Yours:'}
                </Text>
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 8,
                    backgroundColor: row.is_correct ? successSoftBg : errorSoftBg,
                    borderWidth: 1,
                    borderColor: row.is_correct ? successBorder : errorBorder,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      color: row.is_correct ? colors.success : colors.error,
                      textDecorationLine: !row.is_correct && row.user_answer ? 'line-through' : 'none',
                    }}
                  >
                    {row.user_answer || (vi ? 'Bỏ trống' : 'Unanswered')}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textTertiary }}>→</Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textSecondary }}>
                  {vi ? 'Đáp án đúng:' : 'Correct:'}
                </Text>
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 8,
                    backgroundColor: successSoftBg,
                    borderWidth: 1,
                    borderColor: successBorder,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.success }}>
                    {row.correct_answer}
                  </Text>
                </View>
              </View>
            </View>

            {/* Transcript Box */}
            {row.transcript ? (
              <View
                style={{
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 12,
                  gap: 5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FileText size={13} color={colors.primary} />
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      letterSpacing: 0.5,
                      textTransform: 'uppercase',
                      color: colors.textSecondary,
                    }}
                  >
                    Transcript
                  </Text>
                </View>
                <Text style={{ fontSize: 13.5, lineHeight: 20, color: colors.textPrimary }}>
                  {row.transcript}
                </Text>
              </View>
            ) : null}

            {/* Explanation Box */}
            {explanationText ? (
              <View
                style={{
                  backgroundColor: infoSoftBg,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: infoBorder,
                  padding: 12,
                  gap: 5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Lightbulb size={13} color={colors.primary} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.primary }}>
                    {vi ? 'Giải thích' : 'Explanation'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: colors.textPrimary }}>
                  {explanationText}
                </Text>
              </View>
            ) : null}

            {/* Distractor Reason Box */}
            {distractorText ? (
              <View
                style={{
                  backgroundColor: warningSoftBg,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: warningBorder,
                  padding: 12,
                  gap: 5,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={13} color={colors.warning} />
                  <Text style={{ fontSize: 11, fontWeight: '800', color: colors.warning }}>
                    {vi ? 'Lý do đáp án nhiễu' : 'Distractor note'}
                  </Text>
                </View>
                <Text style={{ fontSize: 12.5, lineHeight: 19, color: colors.textPrimary }}>
                  {distractorText}
                </Text>
              </View>
            ) : null}

            {/* Compact Inline TTS Pills */}
            {hasSpeechActions ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {renderSpeechPill(
                  row.question_text,
                  `q-${rowKey}`,
                  vi ? 'Câu hỏi' : 'Question',
                )}
                {renderSpeechPill(
                  row.correct_answer,
                  `a-${rowKey}`,
                  vi ? 'Đáp án' : 'Answer',
                )}
                {renderSpeechPill(row.transcript, `t-${rowKey}`, 'Transcript')}
              </View>
            ) : null}
          </View>
        )
      })}

      {/* Dictation Segment Review Cards */}
      {filteredSegments.map((row) => {
        const segmentHasMistake = row.answers.some((answer) => !answer.is_correct)
        return (
          <View key={row.segment_index} style={cardStyle}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: infoSoftBg,
                  borderWidth: 1,
                  borderColor: infoBorder,
                }}
              >
                <Text accessibilityRole="header" style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>
                  {vi ? 'Đoạn' : 'Segment'} {row.segment_index + 1}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: segmentHasMistake ? errorSoftBg : successSoftBg,
                  borderWidth: 1,
                  borderColor: segmentHasMistake ? errorBorder : successBorder,
                }}
              >
                {segmentHasMistake ? (
                  <XCircle size={13} color={colors.error} />
                ) : (
                  <CheckCircle2 size={13} color={colors.success} />
                )}
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: segmentHasMistake ? colors.error : colors.success,
                  }}
                >
                  {segmentHasMistake
                    ? vi
                      ? 'Có lỗi cần xem'
                      : 'Needs review'
                    : vi
                      ? 'Chính xác'
                      : 'All correct'}
                </Text>
              </View>
            </View>

            {row.text ? (
              <View
                style={{
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 12,
                  gap: 8,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FileText size={13} color={colors.primary} />
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '800',
                      letterSpacing: 0.5,
                      textTransform: 'uppercase',
                      color: colors.textSecondary,
                    }}
                  >
                    Transcript
                  </Text>
                </View>
                <Text style={{ fontSize: 13.5, lineHeight: 20, color: colors.textPrimary }}>
                  {row.text}
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {renderSpeechPill(row.text, `seg-${row.segment_index}`, 'Transcript')}
                </View>
              </View>
            ) : null}

            {row.answers
              .filter((answer) => tab === 'all' || !answer.is_correct)
              .map((answer) => (
                <View
                  key={answer.blank_index}
                  style={{
                    backgroundColor: colors.surfaceSubtle,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: answer.is_correct ? successBorder : errorBorder,
                    padding: 12,
                    gap: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={{ fontSize: 12, fontWeight: '800', color: colors.textPrimary }}>
                      {vi ? 'Ô trống' : 'Blank'} {answer.blank_index + 1}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {renderSpeechPill(
                        answer.correct_answer,
                        `blank-${row.segment_index}-${answer.blank_index}`,
                        vi ? 'Đáp án' : 'Answer',
                      )}
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        backgroundColor: answer.is_correct ? successSoftBg : errorSoftBg,
                        borderWidth: 1,
                        borderColor: answer.is_correct ? successBorder : errorBorder,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: answer.is_correct ? colors.success : colors.error,
                          textDecorationLine: !answer.is_correct && answer.user_answer ? 'line-through' : 'none',
                        }}
                      >
                        {answer.user_answer || (vi ? 'Bỏ trống' : 'Unanswered')}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textTertiary }}>→</Text>
                    <View
                      style={{
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: 8,
                        backgroundColor: successSoftBg,
                        borderWidth: 1,
                        borderColor: successBorder,
                      }}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '800', color: colors.success }}>
                        {answer.correct_answer}
                      </Text>
                    </View>
                  </View>

                  <WordDiff actual={answer.user_answer} expected={answer.correct_answer} vi={vi} />
                </View>
              ))}
          </View>
        )
      })}
    </View>
  )
}
