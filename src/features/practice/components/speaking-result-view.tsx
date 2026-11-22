import { useTranslation } from 'react-i18next'
import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio'
import {
  Award,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Compass,
  Mic,
  FileText,
  AlertTriangle,
  Layers,
  BookOpen,
  Clock,
  Check,
  Info,
} from 'lucide-react-native'
import { router } from 'expo-router'
import { theme } from '@/styles/theme'
import { CircularScoreGauge } from './circular-score-gauge'
import { resolveMediaUrl } from '@/lib/media.utils'
import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from './PracticeReviewPanel'
import type {
  SpeakingAttempt,
  SpeakingExercise,
  SpeakingLearningIssue,
} from '@/features/practice/types/speaking'

interface SpeakingResultViewProps {
  attempt?: SpeakingAttempt | null
  assessmentData?: any | null
  exercise: SpeakingExercise | any
  onPracticeAgain?: () => void
  onClose?: () => void
}

type TabType = 'recording' | 'corrections' | 'criteria'

export function SpeakingResultView({
  attempt,
  assessmentData,
  exercise,
  onPracticeAgain,
  onClose,
}: SpeakingResultViewProps) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const [activeTab, setActiveTab] = useState<TabType>('recording')
  const [selectedIssueCategory, setSelectedIssueCategory] = useState<string>('ALL')

  const reviewState = usePracticeReview(
    'SPEAKING',
    attempt?.id || assessmentData?.submission_id,
    Number.isFinite(attempt?.overall_score ?? assessmentData?.overall_score),
  )

  const evaluation = attempt?.ai_evaluation || assessmentData?.ai_evaluation
  const taskAssessment = reviewState.query.data?.review?.teacher_grading?.task_assessment || evaluation?.task_assessment
  const taskPolicy = reviewState.query.data?.review?.teacher_grading?.score_policy || evaluation?.score_policy
  const exType = (exercise.exercise_type || 'READ_ALOUD').toUpperCase()
  const isDialogue = exType === 'SHORT_DIALOGUE'
  const isControlled = ['READ_ALOUD', 'REPEAT_AFTER_AUDIO', 'SHADOW_SPEAKING'].includes(exType)
  const isGuided = ['DESCRIBE_PICTURE', 'ANSWER_QUESTION'].includes(exType)

  // Chuẩn hóa điểm 0-100 (xử lý điểm legacy nếu có)
  const toScore100 = (val: number | null | undefined): number | null => {
    if (val === null || val === undefined) return null
    if (!Number.isFinite(val)) return null
    const num = Math.round(val)
    if (
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3'].includes(attempt?.grading_version || '') ||
      attempt?.grading_version?.startsWith('teacher:') ||
      ['speaking-v2', 'azure-speaking-v1', 'speaking-v3'].includes(evaluation?.grading_version || '')
    ) {
      return num
    }
    return num <= 10 && num > 0 ? num * 10 : num
  }

  const overallScore =
    toScore100(reviewState.query.data?.overall_score ?? attempt?.overall_score ?? assessmentData?.overall_score)

  const pronScore = toScore100(attempt?.pronunciation_score ?? assessmentData?.pronunciation_score)
  const fluencyScore = toScore100(attempt?.fluency_score ?? assessmentData?.fluency_score)
  const grammarScore = toScore100(attempt?.grammar_score ?? assessmentData?.grammar_score)
  const vocabScore = toScore100(attempt?.vocabulary_score ?? assessmentData?.vocabulary_score)
  const coherenceScore = toScore100(attempt?.coherence_score ?? assessmentData?.coherence_score)
  const contentScore = toScore100(attempt?.content_score ?? assessmentData?.content_score)

  // Sub-scores list áp dụng quy chuẩn sư phạm:
  // Với bài Controlled (đọc/lặp lại/shadowing): ẩn Ngữ pháp và Từ vựng theo quy chuẩn ETS & Backend
  const subScores = [
    { label: 'Phát âm', score: pronScore, color: 'text-primary', barColor: 'bg-primary', visible: true },
    { label: 'Lưu loát', score: fluencyScore, color: 'text-emerald-600', barColor: 'bg-emerald-500', visible: true },
    { label: 'Ngữ pháp', score: grammarScore, color: 'text-indigo-600', barColor: 'bg-indigo-500', visible: !isControlled },
    { label: 'Từ vựng', score: vocabScore, color: 'text-amber-600', barColor: 'bg-amber-500', visible: !isControlled },
    { label: 'Tự nhiên', score: coherenceScore, color: 'text-rose-600', barColor: 'bg-rose-500', visible: !isControlled && !isGuided },
    { label: 'Nhiệm vụ', score: contentScore, color: 'text-cyan-600', barColor: 'bg-cyan-500', visible: !isControlled },
  ].filter((s) => s.visible)

  const transcribedText =
    attempt?.transcription ?? assessmentData?.transcribed_text ?? ''

  const feedbackVi =
    evaluation?.overall_feedback ??
    evaluation?.detailed_feedback ??
    assessmentData?.feedback_vi ??
    'Chưa có nhận xét từ AI.'

  const betterVersion =
    assessmentData?.better_version ??
    (attempt as any)?.better_alternative ??
    (exercise.prompt_text_en || '')

  // Audio Player
  const audioSrc = resolveMediaUrl(
    attempt?.audio_url || attempt?.recording_media_id || assessmentData?.audio_url,
  )
  const player = useAudioPlayer(audioSrc || null)
  const playerStatus = useAudioPlayerStatus(player)

  useEffect(() => {
    return () => {
      try {
        if (playerStatus.playing) player.pause()
      } catch {}
    }
  }, [player, playerStatus])

  const togglePlayback = () => {
    if (!audioSrc) return
    if (playerStatus.playing) {
      player.pause()
    } else {
      player.play()
    }
  }

  // WPM metrics
  const wordCount = transcribedText ? transcribedText.split(/\s+/).filter(Boolean).length : 0
  const durationSecs =
    attempt?.recording_duration_seconds ?? assessmentData?.duration ?? 0
  const estimatedWpm =
    durationSecs > 0 && transcribedText ? Math.round((wordCount / durationSecs) * 60) : null

  // Score Badge
  const getScoreBadge = (score: number) => {
    if (score >= 80) return { text: 'Xuất Sắc', color: 'text-emerald-700', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' }
    if (score >= 65) return { text: 'Khá Tốt', color: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/30' }
    if (score >= 50) return { text: 'Đạt Chuẩn', color: 'text-amber-700', bg: 'bg-amber-500/10', border: 'border-amber-500/30' }
    return { text: 'Cần Luyện Thêm', color: 'text-rose-700', bg: 'bg-rose-500/10', border: 'border-rose-500/30' }
  }

  const scoreBadge =
    overallScore === null
      ? { text: 'Chưa có điểm', color: 'text-textSecondary', bg: 'bg-surfaceSubtle', border: 'border-border' }
      : getScoreBadge(overallScore)

  // Learning issues trích xuất từ AI
  const learningIssues: SpeakingLearningIssue[] =
    evaluation?.learning_issues || assessmentData?.learning_issues || []

  // Filter chips cho sửa lỗi
  const issueCategories = [
    { id: 'ALL', label: 'Tất cả', count: learningIssues.length },
    {
      id: 'PRONUNCIATION',
      label: 'Phát âm',
      count: learningIssues.filter((i) => i.kind === 'PRONUNCIATION').length,
    },
    {
      id: 'TRANSFER',
      label: 'Chuyển di TV',
      count: learningIssues.filter((i) => (i.category || '').toUpperCase().includes('TRANSFER')).length,
    },
    {
      id: 'GRAMMAR',
      label: 'Ngữ pháp',
      count: learningIssues.filter((i) => i.kind === 'GRAMMAR').length,
    },
    {
      id: 'VOCABULARY',
      label: 'Từ vựng',
      count: learningIssues.filter((i) => i.kind === 'VOCABULARY').length,
    },
  ].filter((c) => c.id === 'ALL' || c.count > 0)

  const filteredIssues = learningIssues.filter((item) => {
    if (selectedIssueCategory === 'ALL') return true
    if (selectedIssueCategory === 'TRANSFER') return (item.category || '').toUpperCase().includes('TRANSFER')
    return item.kind === selectedIssueCategory
  })

  // Dialogue Turns nếu có
  const dialogueTurns =
    attempt?.dialogue_turns ||
    (attempt as any)?.dialogue_turns_results ||
    assessmentData?.turn_evaluations ||
    []

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Practice Review Panel (phúc khảo) */}
      <PracticeReviewPanel state={reviewState} />
      {taskAssessment && <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
        <Text className="text-sm font-bold text-textPrimary">{vi ? 'Đáp ứng nhiệm vụ nói' : 'Speaking task fulfillment'}</Text>
        <Text className="text-sm text-textSecondary">{taskAssessment.reason}</Text>
        {taskPolicy && <Text className="text-sm text-textSecondary">{vi ? 'Điểm trước điều kiện' : 'Score before task gate'}: {taskPolicy.pre_policy_score} · {vi ? 'Điểm cuối' : 'Final score'}: {taskPolicy.final_score}</Text>}
        <Text className="text-sm text-textSecondary">{vi ? 'Điểm phát âm và lưu loát được giữ riêng; không bù cho việc chưa thực hiện nhiệm vụ.' : 'Pronunciation and fluency diagnostics are retained separately and cannot compensate for an unfulfilled task.'}</Text>
      </View>}

      {/* 1. EXECUTIVE HERO CARD (Thẻ điểm tổng thể) */}
      <View className={`rounded-3xl border ${scoreBadge.border} bg-surface p-4 sm:p-5 shadow-xs`}>
        <View className="flex-row items-center gap-4">
          {/* Circular SVG Score Gauge */}
          <CircularScoreGauge
            score={overallScore ?? '—'}
            sublabel="/ 100"
            percent={overallScore ?? 75}
            size={84}
            strokeWidth={7}
            strokeColor={
              (overallScore ?? 0) >= 80
                ? theme.colors.success
                : (overallScore ?? 0) >= 60
                ? theme.colors.primary
                : theme.colors.warning
            }
            trackColor="#e2e8f0"
          />

          {/* Title & Metadata */}
          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-2 flex-wrap mb-1">
              <View className={`px-2.5 py-0.5 rounded-full ${scoreBadge.bg}`}>
                <Text className={`text-[11px] font-bold ${scoreBadge.color}`}>
                  {scoreBadge.text}
                </Text>
              </View>
              <View className="px-2 py-0.5 rounded-full bg-surfaceSubtle border border-border">
                <Text className="text-[11px] font-bold text-textSecondary">
                  CEFR {exercise.cefr_level || 'B1+'}
                </Text>
              </View>
            </View>

            <Text numberOfLines={2} className="text-sm font-black text-textPrimary leading-5">
              {exercise.title_vi || exercise.title}
            </Text>
            {exercise.toeic_part && (
              <Text className="text-xs text-textSecondary mt-0.5">
                TOEIC Speaking · Part {exercise.toeic_part}
              </Text>
            )}
          </View>
        </View>

        {/* 4 Quick Stat Cards */}
        <View className="flex-row flex-wrap gap-2 mt-4 pt-3 border-t border-border/60">
          <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Thời lượng</Text>
              <Clock size={13} color={theme.colors.primary} />
            </View>
            <Text className="text-base font-black text-textPrimary mt-0.5">
              {durationSecs > 0 ? `${durationSecs}s` : '—'}
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Tiêu chí</Text>
              <Mic size={13} color={theme.colors.info} />
            </View>
            <Text className="text-base font-black text-textPrimary mt-0.5">
              {subScores.length} kỹ năng
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Phát âm</Text>
              <Compass size={13} color={theme.colors.warning} />
            </View>
            <Text className="text-base font-black text-textPrimary mt-0.5">
              {pronScore ?? '—'} <Text className="text-xs font-normal text-textTertiary">/ 100</Text>
            </Text>
          </View>

          <View className="flex-1 min-w-[45%] bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">Góp ý</Text>
              <Sparkles size={13} color={theme.colors.success} />
            </View>
            <Text className="text-base font-black text-primary mt-0.5">
              {learningIssues.length} lưu ý
            </Text>
          </View>
        </View>

        {/* Compact Sub-score Metrics Strip with Progress Bars */}
        {subScores.length > 0 && (
          <View className="mt-3.5 pt-3 border-t border-border/60">
            <View className="flex-row gap-2">
              {subScores.map((item) => (
                <View
                  key={item.label}
                  className="flex-1 rounded-xl border border-border/70 bg-surfaceSubtle px-2 py-1.5 items-center"
                >
                  <Text numberOfLines={1} className="text-[10px] font-semibold text-textSecondary">
                    {item.label}
                  </Text>
                  <Text className={`text-sm font-bold ${item.color}`}>
                    {item.score ?? '—'}
                  </Text>
                  <View className="w-full h-1 bg-border/60 rounded-full mt-1 overflow-hidden">
                    <View
                      style={{ width: `${Math.min(100, Math.max(0, item.score ?? 0))}%` }}
                      className={`h-full rounded-full ${item.barColor}`}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* AI Overall Feedback Quote */}
        {feedbackVi ? (
          <View className="mt-3 pt-3 border-t border-border/60">
            <View className="flex-row items-center gap-1.5 mb-1">
              <Sparkles size={13} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-primary">Nhận xét tổng thể AI</Text>
            </View>
            <Text selectable className="text-xs leading-5 text-textPrimary">
              {feedbackVi}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 2. SEGMENTED TABS (3 Tabs: Bản ghi | Sửa lỗi | Trụ cột) */}
      <View className="flex-row rounded-2xl bg-surface border border-border p-1 gap-1">
        <TouchableOpacity
          onPress={() => setActiveTab('recording')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'recording' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Mic
            size={14}
            color={activeTab === 'recording' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'recording' ? 'text-white' : 'text-textSecondary'
            }`}
          >
            {isDialogue ? 'Hội thoại' : 'Bản ghi'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('corrections')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'corrections' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Sparkles
            size={14}
            color={activeTab === 'corrections' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'corrections' ? 'text-white' : 'text-textSecondary'
            }`}
          >
            Sửa lỗi ({learningIssues.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('criteria')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'criteria' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Layers
            size={14}
            color={activeTab === 'criteria' ? '#ffffff' : theme.colors.textSecondary}
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'criteria' ? 'text-white' : 'text-textSecondary'
            }`}
          >
            Trụ cột & Gợi ý
          </Text>
        </TouchableOpacity>
      </View>

      {/* ==================== TAB 1: BẢN GHI & ĐỐI CHIẾU ==================== */}
      {activeTab === 'recording' && (
        <View className="gap-3">
          {/* Audio Player Card */}
          {audioSrc ? (
            <View className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <TouchableOpacity
                onPress={togglePlayback}
                activeOpacity={0.8}
                className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-border/80"
              >
                <View className="flex-row items-center gap-3">
                  <View className="w-10 h-10 rounded-xl bg-primary items-center justify-center shadow-xs">
                    {playerStatus.playing ? (
                      <Pause size={18} color="#ffffff" />
                    ) : (
                      <Play size={18} color="#ffffff" className="ml-0.5" />
                    )}
                  </View>
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      {playerStatus.playing ? 'Đang phát bài nói...' : 'Nghe lại bản ghi âm của bạn'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary mt-0.5">
                      Thời lượng: {durationSecs}s · WPM: {estimatedWpm ?? '—'}
                    </Text>
                  </View>
                </View>
                <Volume2 size={18} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* User STT Transcription */}
          {transcribedText ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-primary" />
                <Text className="text-xs font-bold text-textPrimary">
                  Văn bản nhận diện từ giọng nói (STT)
                </Text>
              </View>
              <View className="rounded-xl border border-border/60 bg-surfaceSubtle p-3.5">
                <Text selectable className="text-xs leading-5 text-textPrimary italic">
                  "{transcribedText}"
                </Text>
              </View>
            </View>
          ) : null}

          {/* Better Native Phrasing / Model Alternative */}
          {betterVersion ? (
            <View className="rounded-2xl border border-emerald-500/30 bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">
                    Cách diễn đạt tự nhiên hơn (Bản xứ)
                  </Text>
                </View>
                <View className="px-2 py-0.5 rounded-full bg-emerald-500/10">
                  <Text className="text-[10px] font-bold text-emerald-700">Native Flow</Text>
                </View>
              </View>
              <View className="rounded-xl border border-emerald-200/80 bg-emerald-50/20 p-3.5">
                <Text selectable className="text-xs leading-5 text-emerald-950 font-semibold">
                  {betterVersion}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Dialogue Turns (nếu là bài hội thoại SHORT_DIALOGUE) */}
          {isDialogue && dialogueTurns.length > 0 && (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
              <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
                Chi tiết từng lượt hội thoại ({dialogueTurns.length} lượt)
              </Text>
              <View className="gap-2.5">
                {dialogueTurns.map((turn: any, idx: number) => {
                  const turnNum = turn.turn_number ?? idx + 1
                  const goalAccomplished = turn.goal_accomplished
                  return (
                    <View key={idx} className="rounded-xl border border-border/70 bg-surfaceSubtle p-3 gap-2">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-bold text-textPrimary">Lượt #{turnNum}</Text>
                        {goalAccomplished && (
                          <View
                            className={`px-2 py-0.5 rounded-full ${
                              goalAccomplished === 'YES'
                                ? 'bg-emerald-500/10'
                                : goalAccomplished === 'PARTIAL'
                                ? 'bg-amber-500/10'
                                : 'bg-rose-500/10'
                            }`}
                          >
                            <Text
                              className={`text-[10px] font-bold ${
                                goalAccomplished === 'YES'
                                  ? 'text-emerald-700'
                                  : goalAccomplished === 'PARTIAL'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {goalAccomplished === 'YES'
                                ? 'Đạt mục tiêu'
                                : goalAccomplished === 'PARTIAL'
                                ? 'Một phần'
                                : 'Chưa đạt'}
                            </Text>
                          </View>
                        )}
                      </View>
                      {turn.prompt_text_en && (
                        <Text className="text-xs text-textSecondary leading-4">
                          🤖 Bot: "{turn.prompt_text_en}"
                        </Text>
                      )}
                      {(turn.user_transcript || turn.user_transcription) && (
                        <Text className="text-xs font-semibold text-textPrimary leading-4">
                          👤 Bạn: "{turn.user_transcript || turn.user_transcription}"
                        </Text>
                      )}
                      {turn.better_alternative && (
                        <Text className="text-[11px] text-emerald-800 italic">
                          💡 Gợi ý: "{turn.better_alternative}"
                        </Text>
                      )}
                    </View>
                  )
                })}
              </View>
            </View>
          )}

          {/* WPM & Fluency Speed Meter */}
          <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <TrendingUp size={15} color="#10b981" />
                <Text className="text-xs font-bold text-textPrimary">Tốc độ & Nhịp điệu nói (Fluency)</Text>
              </View>
              <View className="bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                <Text className="text-[10px] font-bold text-emerald-600">WPM Meter</Text>
              </View>
            </View>

            <View className="flex-row justify-around py-2.5 bg-surfaceSubtle rounded-xl border border-border/60">
              <View className="items-center">
                <Text className="text-lg font-black text-primary">{estimatedWpm ?? '—'}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">WPM</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-emerald-600">110-150</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">Bản xứ</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-indigo-600">{durationSecs}s</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">Thời lượng</Text>
              </View>
            </View>

            <Text className="text-[11px] text-textSecondary leading-4">
              {estimatedWpm === null
                ? 'Chưa đủ dữ liệu thời lượng để nhận xét tốc độ nói.'
                : estimatedWpm >= 110 && estimatedWpm <= 150
                ? '✓ Tốc độ nói của bạn đạt nhịp điệu tự nhiên lý tưởng của người bản xứ.'
                : estimatedWpm < 110
                ? '⚡ Nhịp điệu hơi chậm. Bạn có thể tập ngắt hơi dứt khoát theo từng cụm nghĩa để tăng độ trôi chảy.'
                : '⚡ Tốc độ nói khá nhanh. Hãy giảm nhịp một chút để phát âm rõ các âm đuôi (ending sounds).'}
            </Text>
          </View>
        </View>
      )}

      {/* ==================== TAB 2: SỬA LỖI & LUYỆN TẬP ==================== */}
      {activeTab === 'corrections' && (
        <View className="gap-3">
          {/* Filter Chips */}
          {issueCategories.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="py-0.5">
              <View className="flex-row gap-1.5">
                {issueCategories.map((cat) => {
                  const isSelected = selectedIssueCategory === cat.id
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedIssueCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full border ${
                        isSelected ? 'bg-primary border-primary' : 'bg-surface border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-textSecondary'
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </ScrollView>
          )}

          {/* Learning Issues List */}
          {filteredIssues.length > 0 ? (
            filteredIssues.map((issue, idx) => {
              const isPron = issue.kind === 'PRONUNCIATION'
              const isTransfer = (issue.category || '').toUpperCase().includes('TRANSFER')
              return (
                <View
                  key={idx}
                  className="rounded-2xl border border-border bg-surface p-4 gap-2.5 shadow-xs"
                >
                  {/* Category Header */}
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-1.5">
                      <View
                        className={`h-2 w-2 rounded-full ${
                          isTransfer ? 'bg-amber-500' : isPron ? 'bg-rose-500' : 'bg-indigo-500'
                        }`}
                      />
                      <Text
                        className={`text-xs font-extrabold uppercase tracking-wide ${
                          isTransfer
                            ? 'text-amber-700'
                            : isPron
                            ? 'text-rose-600'
                            : 'text-indigo-600'
                        }`}
                      >
                        {isTransfer
                          ? 'Chuyển di tiếng Việt (Tư duy dịch)'
                          : isPron
                          ? 'Phát âm & Âm vị (Phoneme)'
                          : issue.category || issue.kind}
                      </Text>
                    </View>
                    <Text className="text-[11px] font-bold text-textTertiary">#{idx + 1}</Text>
                  </View>

                  {/* Diff Box: Original vs Corrected */}
                  <View className="rounded-xl border border-border/80 bg-surfaceSubtle p-3 gap-2">
                    <View className="flex-row items-start gap-2">
                      <View className="px-1.5 py-0.5 rounded bg-rose-500/10">
                        <Text className="text-[10px] font-bold text-rose-600">Đã nói</Text>
                      </View>
                      <Text selectable className="flex-1 text-xs text-rose-700 line-through">
                        {issue.original}
                      </Text>
                    </View>

                    <View className="flex-row items-start gap-2 pt-1 border-t border-border/50">
                      <View className="px-1.5 py-0.5 rounded bg-emerald-500/15">
                        <Text className="text-[10px] font-bold text-emerald-700">Chuẩn</Text>
                      </View>
                      <Text selectable className="flex-1 text-xs font-bold text-emerald-700">
                        {issue.corrected}
                      </Text>
                    </View>
                  </View>

                  {/* Explanation */}
                  {issue.explanation && (
                    <Text selectable className="text-xs leading-5 text-textSecondary">
                      {issue.explanation}
                    </Text>
                  )}

                  {/* Practice Drill Sentence */}
                  {issue.practice && (
                    <View className="p-2.5 rounded-xl bg-primary/5 border border-primary/20">
                      <Text className="text-[10px] font-bold uppercase text-primary mb-0.5">
                        Câu luyện tập đề xuất:
                      </Text>
                      <Text selectable className="text-xs font-semibold text-textPrimary leading-4">
                        "{issue.practice}"
                      </Text>
                    </View>
                  )}
                </View>
              )
            })
          ) : (
            <View className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 items-center justify-center gap-2">
              <CheckCircle2 size={36} color={theme.colors.success} />
              <Text className="text-sm font-bold text-emerald-800">
                Không phát hiện lỗi nghiêm trọng trong nhóm này!
              </Text>
              <Text className="text-xs text-textSecondary text-center">
                Phát âm, nhịp điệu và phản xạ ngôn ngữ của bạn diễn đạt rất mượt mà.
              </Text>
            </View>
          )}

          {/* Lối tắt sang Sổ tay lỗi sai Speaking */}
          <TouchableOpacity
            onPress={() => router.push('/practice/mistakes')}
            className="p-3.5 rounded-2xl border border-primary/20 bg-primary/5 flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <BookOpen size={16} color={theme.colors.primary} />
              <View>
                <Text className="text-xs font-bold text-textPrimary">
                  Mở Sổ Tay Lỗi Sai Speaking (SRS)
                </Text>
                <Text className="text-[10px] text-textSecondary">
                  Ôn lại âm vị và cấu trúc câu ngắt quãng theo lịch lặp lại
                </Text>
              </View>
            </View>
            <ChevronRight size={15} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      {/* ==================== TAB 3: TRỤ CỘT KỸ NĂNG & LỜI KHUYÊN AI ==================== */}
      {activeTab === 'criteria' && (
        <View className="gap-3">
          {/* Subskills Breakdown Card */}
          <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
            <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
              Phân tích các trụ cột kỹ năng ({subScores.length} kỹ năng)
            </Text>

            {isControlled && (
              <View className="rounded-xl border border-border bg-surfaceSubtle p-2.5">
                <Text className="text-[11px] text-textSecondary leading-4">
                  ℹ️ Dạng bài đọc mẫu/shadowing chỉ đánh giá Phát âm & Lưu loát; tiêu chí Ngữ pháp và Từ vựng không áp dụng do người học đọc theo văn bản có sẵn.
                </Text>
              </View>
            )}

            <View className="gap-2.5 pt-1">
              {subScores.map((item) => (
                <View key={item.label} className="gap-1 pb-2 border-b border-border/40">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-textPrimary">{item.label}</Text>
                    <Text className={`text-xs font-black ${item.color}`}>
                      {item.score ?? '—'}/100
                    </Text>
                  </View>
                  <View className="h-1.5 rounded-full bg-surfaceSubtle overflow-hidden">
                    <View
                      className={`h-full rounded-full ${item.barColor}`}
                      style={{ width: `${Math.min(100, Math.max(0, item.score ?? 0))}%` }}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Đánh giá Ngữ Cảnh Giao Tiếp (nếu có) */}
          {(assessmentData?.context_evaluation || (attempt as any)?.analysis?.context_evaluation) && (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Compass size={15} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-textPrimary">Đánh Giá Ngữ Cảnh Giao Tiếp</Text>
                </View>
                <View className="bg-primary/10 px-2 py-0.5 rounded-lg">
                  <Text className="text-[10px] font-bold text-primary">
                    {(assessmentData?.context_evaluation?.appropriateness_score ?? '—')}/100
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {assessmentData?.context_evaluation?.feedback_vi ||
                  (attempt as any)?.analysis?.context_evaluation?.feedback_vi ||
                  'Phản xạ và văn phong phù hợp với nghi thức giao tiếp trong ngữ cảnh này.'}
              </Text>
            </View>
          )}

          {/* Vận dụng Ngữ Pháp Mục Tiêu (nếu có) */}
          {Array.isArray(assessmentData?.grammar_target_evaluation) &&
            assessmentData.grammar_target_evaluation.length > 0 && (
              <View className="rounded-2xl border border-border bg-surface p-4 gap-2.5 shadow-xs">
                <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
                  Vận dụng ngữ pháp trọng tâm
                </Text>
                <View className="gap-2">
                  {assessmentData.grammar_target_evaluation.map((gt: any, idx: number) => (
                    <View key={idx} className="p-3 bg-surfaceSubtle rounded-xl border border-border/60">
                      <View className="flex-row items-center justify-between mb-1">
                        <Text className="text-xs font-bold text-textPrimary">
                          {gt.grammar_name || gt.grammar_id || 'Ngữ pháp mục tiêu'}
                        </Text>
                        <View
                          className={`px-2 py-0.5 rounded-lg ${
                            gt.is_correct ? 'bg-emerald-500/10' : 'bg-amber-500/10'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              gt.is_correct ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {gt.is_correct ? '✓ Chuẩn xác' : '⚡ Cần sửa'}
                          </Text>
                        </View>
                      </View>
                      {gt.evidence_sentence ? (
                        <Text className="text-[11px] text-textSecondary italic mb-0.5">
                          "{gt.evidence_sentence}"
                        </Text>
                      ) : null}
                      {gt.feedback_vi ? (
                        <Text className="text-[11px] text-textTertiary leading-4">{gt.feedback_vi}</Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </View>
            )}

          {/* 3 Hộp Lời Khuyên AI (Điểm mạnh | Cần cải thiện | Lời khuyên) */}
          {[
            {
              label: 'Điểm mạnh (Strengths)',
              icon: <CheckCircle2 size={13} color={theme.colors.success} />,
              bg: 'bg-emerald-500/5',
              border: 'border-emerald-500/20',
              items: evaluation?.strengths || evaluation?.pronunciation_analysis?.suggestions || [],
            },
            {
              label: 'Cần cải thiện (Areas to improve)',
              icon: <AlertTriangle size={13} color={theme.colors.warning} />,
              bg: 'bg-amber-500/5',
              border: 'border-amber-500/20',
              items: evaluation?.weaknesses || evaluation?.fluency_analysis?.issues || [],
            },
            {
              label: 'Lời khuyên bứt phá điểm số',
              icon: <TrendingUp size={13} color={theme.colors.primary} />,
              bg: 'bg-primary/5',
              border: 'border-primary/20',
              items: evaluation?.improvement_tips || [],
            },
          ].map((box, bIdx) => (
            <View key={bIdx} className={`rounded-2xl border ${box.border} ${box.bg} p-4 gap-2`}>
              <View className="flex-row items-center gap-1.5">
                {box.icon}
                <Text className="text-xs font-bold text-textPrimary">{box.label}</Text>
              </View>
              {box.items.length > 0 ? (
                box.items.map((text: string, i: number) => (
                  <Text selectable key={i} className="text-xs leading-5 text-textSecondary">
                    • {text}
                  </Text>
                ))
              ) : (
                <Text className="text-xs text-textTertiary italic">
                  Không có nhận xét bổ sung.
                </Text>
              )}
            </View>
          ))}

          {/* Lối Tắt Sang Bảng 44 Âm IPA */}
          <TouchableOpacity
            onPress={() => router.push('/vocabulary/ipa')}
            className="bg-primary/10 border border-primary/20 p-4 rounded-3xl flex-row items-center justify-between shadow-xs"
            activeOpacity={0.85}
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
                <Volume2 size={20} color="#ffffff" />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-black text-textPrimary">Luyện Bảng 44 Âm IPA</Text>
                <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                  Nâng điểm Pronunciation với 44 âm và các cặp âm tối thiểu (Minimal Pairs)
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      )}

      {/* 4. Nút Hành Động Cuối Cùng */}
      <View className="flex-row gap-2.5 pt-2">
        {onPracticeAgain && (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-3.5 rounded-2xl border border-border/80 gap-1.5"
            onPress={onPracticeAgain}
            activeOpacity={0.8}
          >
            <RotateCcw size={15} color={theme.colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">Luyện Tập Lại</Text>
          </TouchableOpacity>
        )}

        {onClose && (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-1.5"
            onPress={onClose}
            activeOpacity={0.85}
          >
            <CheckCircle2 size={15} color="#ffffff" />
            <Text className="text-xs font-bold text-primaryForeground">Hoàn Tất</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  )
}
