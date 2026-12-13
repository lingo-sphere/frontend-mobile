// Modal chọn mục tiêu điểm TOEIC và nhập điểm hiện tại (2 kỹ năng LR / 4 kỹ năng LR + SW) đồng bộ với Web trên di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { Check, Headphones, Sparkles } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'

type TargetSkillsType = '2SKILLS' | '4SKILLS'

interface UserScoreEditModalProps {
  visible: boolean
  onClose: () => void
}

function clampScore(raw: string, max: number): number {
  const parsed = Number.parseInt(raw.replace(/[^\d]/g, ''), 10)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

export function UserScoreEditModal({ visible, onClose }: UserScoreEditModalProps) {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = i18n.language !== 'en'
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const remoteSkillsType: TargetSkillsType =
    user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS'

  const remote2SkillsScore =
    typeof user?.target_toeic_2skills_score === 'number' && user.target_toeic_2skills_score > 0
      ? Math.min(990, user.target_toeic_2skills_score)
      : user?.placement_skills_type !== '4SKILLS' &&
          typeof user?.target_toeic_score === 'number' &&
          user.target_toeic_score > 0 &&
          user.target_toeic_score <= 990
        ? user.target_toeic_score
        : 650

  const remote4SkillsScore =
    typeof user?.target_toeic_4skills_score === 'number' && user.target_toeic_4skills_score > 0
      ? Math.min(990, user.target_toeic_4skills_score)
      : user?.placement_skills_type === '4SKILLS' &&
          typeof user?.target_toeic_score === 'number' &&
          user.target_toeic_score > 0
        ? Math.min(990, user.target_toeic_score)
        : 700

  // Mục tiêu Nói & Viết (0 - 400) của thang 4 kỹ năng, tách riêng với mục tiêu L&R
  const remoteSwScore =
    typeof user?.target_toeic_4skills_sw_score === 'number' && user.target_toeic_4skills_sw_score > 0
      ? Math.min(400, user.target_toeic_4skills_sw_score)
      : 260

  const [draftSkillsType, setDraftSkillsType] = useState<TargetSkillsType | null>(null)
  const [draftSwScore, setDraftSwScore] = useState<number | null>(null)
  const [customSwInput, setCustomSwInput] = useState<string>('')
  const [draft2SkillsScore, setDraft2SkillsScore] = useState<number | null>(null)
  const [draft4SkillsScore, setDraft4SkillsScore] = useState<number | null>(null)
  const [customTargetInput, setCustomTargetInput] = useState<string>('')
  const [listeningInput, setListeningInput] = useState<string>(
    user?.placement_listening_score != null ? String(user.placement_listening_score) : '',
  )
  const [readingInput, setReadingInput] = useState<string>(
    user?.placement_reading_score != null ? String(user.placement_reading_score) : '',
  )
  const [speakingInput, setSpeakingInput] = useState<string>(
    user?.placement_speaking_score != null ? String(user.placement_speaking_score) : '',
  )
  const [writingInput, setWritingInput] = useState<string>(
    user?.placement_writing_score != null ? String(user.placement_writing_score) : '',
  )
  const [isSubmitting, setIsSubmitting] = useState(false)

  const skillsType = draftSkillsType ?? remoteSkillsType
  const selected2SkillsScore = draft2SkillsScore ?? remote2SkillsScore
  const selected4SkillsScore = draft4SkillsScore ?? remote4SkillsScore
  const selectedSwScore = draftSwScore ?? remoteSwScore

  const resetDrafts = () => {
    setDraftSkillsType(null)
    setDraft2SkillsScore(null)
    setDraft4SkillsScore(null)
    setDraftSwScore(null)
    setCustomTargetInput('')
    setCustomSwInput('')
  }

  const handleClose = () => {
    resetDrafts()
    onClose()
  }

  const milestones2Skills = useMemo(
    () => [
      { score: 450, desc: t('modals.milestone450') },
      { score: 550, desc: t('modals.milestone550') },
      { score: 650, desc: t('modals.milestone650') },
      { score: 750, desc: t('modals.milestone750') },
      { score: 850, desc: t('modals.milestone850') },
      { score: 900, desc: t('modals.milestone900') },
    ],
    [t],
  )

  const milestones4Skills = useMemo(
    () => [
      {
        score: 500,
        swScore: 180,
        desc: isVi ? 'Nền tảng 4 kỹ năng (L&R 500/990 + S&W 180/400)' : 'Foundation 4 Skills (L&R 500/990 + S&W 180/400)',
      },
      {
        score: 600,
        swScore: 220,
        desc: isVi ? 'Trung cấp toàn diện (L&R 600/990 + S&W 220/400)' : 'Intermediate 4 Skills (L&R 600/990 + S&W 220/400)',
      },
      {
        score: 700,
        swScore: 260,
        desc: isVi ? 'Khá giỏi 4 kỹ năng (L&R 700/990 + S&W 260/400)' : 'Upper-Intermediate (L&R 700/990 + S&W 260/400)',
      },
      {
        score: 800,
        swScore: 310,
        desc: isVi ? 'Chuyên nghiệp đa quốc gia (L&R 800/990 + S&W 310/400)' : 'Professional (L&R 800/990 + S&W 310/400)',
      },
      {
        score: 880,
        swScore: 350,
        desc: isVi ? 'Thành thạo cao cấp (L&R 880/990 + S&W 350/400)' : 'Advanced Mastery (L&R 880/990 + S&W 350/400)',
      },
      {
        score: 950,
        swScore: 380,
        desc: isVi ? 'Xuất sắc chuẩn bản ngữ (L&R 950/990 + S&W 380/400)' : 'Near-Native Excellence (L&R 950/990 + S&W 380/400)',
      },
    ],
    [isVi],
  )

  const is4Skills = skillsType === '4SKILLS'
  const maxTargetScore = 990
  const activeMilestones: Array<{ score: number; swScore?: number; desc: string }> = is4Skills
    ? milestones4Skills
    : milestones2Skills
  const maxSwTargetScore = 400
  const activeSwScore = customSwInput.trim() ? clampScore(customSwInput, maxSwTargetScore) : selectedSwScore
  const activeSelectedScore = customTargetInput.trim()
    ? clampScore(customTargetInput, maxTargetScore)
    : is4Skills
      ? selected4SkillsScore
      : selected2SkillsScore

  const hasManualCurrentScores = Boolean(
    listeningInput.trim() ||
      readingInput.trim() ||
      (is4Skills && (speakingInput.trim() || writingInput.trim())),
  )

  const manualListening = clampScore(listeningInput, 495)
  const manualReading = clampScore(readingInput, 495)
  const manualSpeaking = is4Skills ? clampScore(speakingInput, 200) : 0
  const manualWriting = is4Skills ? clampScore(writingInput, 200) : 0
  const manualLrTotal = Math.min(990, manualListening + manualReading)
  const manualSwTotal = is4Skills ? Math.min(400, manualSpeaking + manualWriting) : 0

  const handleSelectScore = (score: number, swScore?: number) => {
    setCustomTargetInput('')
    if (is4Skills) {
      setDraft4SkillsScore(score)
      if (typeof swScore === 'number') {
        setCustomSwInput('')
        setDraftSwScore(swScore)
      }
    } else {
      setDraft2SkillsScore(score)
    }
  }

  const handleSave = async () => {
    if (activeSelectedScore <= 0 || activeSelectedScore > maxTargetScore) {
      showToast({
        type: 'warning',
        message: isVi
          ? `Điểm mục tiêu L&R phải nằm trong khoảng 1 - ${maxTargetScore}.`
          : `L&R target score must be between 1 and ${maxTargetScore}.`,
      })
      return
    }
    if (hasManualCurrentScores && manualLrTotal > 0 && activeSelectedScore <= manualLrTotal) {
      showToast({
        type: 'warning',
        message: isVi
          ? `Điểm mục tiêu L&R (${activeSelectedScore}) cần cao hơn điểm L&R hiện tại (${manualLrTotal}).`
          : `L&R target score (${activeSelectedScore}) must exceed your current L&R score (${manualLrTotal}).`,
      })
      return
    }

    if (is4Skills && (activeSwScore <= 0 || activeSwScore > maxSwTargetScore)) {
      showToast({
        type: 'warning',
        message: isVi
          ? `Điểm mục tiêu S&W phải nằm trong khoảng 1 - ${maxSwTargetScore}.`
          : `S&W target score must be between 1 and ${maxSwTargetScore}.`,
      })
      return
    }
    if (is4Skills && hasManualCurrentScores && manualSwTotal > 0 && manualSwTotal < 400 && activeSwScore <= manualSwTotal) {
      showToast({
        type: 'warning',
        message: isVi
          ? `Điểm mục tiêu S&W (${activeSwScore}) cần cao hơn điểm Nói + Viết hiện tại (${manualSwTotal}).`
          : `S&W target score (${activeSwScore}) must exceed your current Speaking + Writing score (${manualSwTotal}).`,
      })
      return
    }

    try {
      setIsSubmitting(true)
      const next2SkillsTarget = Math.min(990, is4Skills ? selected2SkillsScore : activeSelectedScore)
      const next4SkillsTarget = Math.min(990, is4Skills ? activeSelectedScore : selected4SkillsScore)

      const payload: Record<string, unknown> = {
        placement_skills_type: skillsType,
        target_toeic_score: activeSelectedScore,
        target_toeic_2skills_score: next2SkillsTarget,
        target_toeic_4skills_score: next4SkillsTarget,
        ...(is4Skills ? { target_toeic_4skills_sw_score: activeSwScore } : {}),
      }

      if (hasManualCurrentScores) {
        payload.is_score_manually_edited = true
        payload.placement_test_score = manualLrTotal
        payload.current_estimated_score = manualLrTotal
        payload.placement_listening_score = manualListening
        payload.placement_reading_score = manualReading
        if (is4Skills) {
          payload.placement_speaking_score = manualSpeaking
          payload.placement_writing_score = manualWriting
          payload.placement_4skills_test_score = manualLrTotal
          payload.placement_4skills_listening_score = manualListening
          payload.placement_4skills_reading_score = manualReading
          payload.placement_4skills_speaking_score = manualSpeaking
          payload.placement_4skills_writing_score = manualWriting
        } else {
          payload.placement_2skills_test_score = manualLrTotal
          payload.placement_2skills_listening_score = manualListening
          payload.placement_2skills_reading_score = manualReading
        }
      }

      await userService.updateProfile(payload)

      if (user) {
        setUser({
          ...user,
          placement_skills_type: skillsType,
          target_score: activeSelectedScore,
          target_toeic_score: activeSelectedScore,
          target_toeic_2skills_score: next2SkillsTarget,
          target_toeic_4skills_score: next4SkillsTarget,
          ...(is4Skills ? { target_toeic_4skills_sw_score: activeSwScore } : {}),
          ...(hasManualCurrentScores
            ? {
                is_score_manually_edited: true,
                placement_test_score: manualLrTotal,
                current_estimated_score: manualLrTotal,
                placement_listening_score: manualListening,
                placement_reading_score: manualReading,
                ...(is4Skills
                  ? {
                      placement_speaking_score: manualSpeaking,
                      placement_writing_score: manualWriting,
                      placement_4skills_test_score: manualLrTotal,
                      placement_4skills_listening_score: manualListening,
                      placement_4skills_reading_score: manualReading,
                      placement_4skills_speaking_score: manualSpeaking,
                      placement_4skills_writing_score: manualWriting,
                    }
                  : {
                      placement_2skills_test_score: manualLrTotal,
                      placement_2skills_listening_score: manualListening,
                      placement_2skills_reading_score: manualReading,
                    }),
              }
            : {}),
        })
      }

      handleClose()
    } catch {
      showToast({
        type: 'error',
        message: t('modals.scoreTargetError'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppBottomSheet
      visible={visible}
      onClose={handleClose}
      title={t('modals.editScoreTitle')}
      subtitle={
        isVi
          ? 'Chọn hệ 2 kỹ năng (LR) hoặc 4 kỹ năng (LR + SW), nhập điểm hiện tại & mục tiêu'
          : 'Choose 2-Skills (LR) or 4-Skills (LR + SW), current scores & target score'
      }
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={handleClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{t('common.cancel')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center shadow-xs"
            onPress={handleSave}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <>
                <Check size={15} color="#ffffff" style={{ marginRight: 6 }} />
                <Text className="text-xs font-bold text-white">{t('modals.saveScore')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="mb-3.5">
        <AnimatedSegmentedControl
          value={skillsType}
          onChange={setDraftSkillsType}
          options={[
            {
              value: '2SKILLS' as const,
              label: isVi ? 'TOEIC 2 Kỹ năng' : 'TOEIC 2 Skills',
              subtitle: isVi ? 'Nghe & Đọc • L&R /990' : 'L&R • Max 990',
              icon: Headphones,
            },
            {
              value: '4SKILLS' as const,
              label: isVi ? 'TOEIC 4 Kỹ năng' : 'TOEIC 4 Skills',
              subtitle: 'L&R /990 + S&W /400',
              icon: Sparkles,
            },
          ]}
        />
      </View>

      {/* Nhập điểm hiện tại thủ công chuẩn ETS tách L&R (/990) và S&W (/400) */}
      <View className="mb-3.5 p-3.5 rounded-2xl bg-surfaceSubtle border border-border gap-2.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-xs font-extrabold text-textPrimary">
            {isVi ? 'Điểm hiện tại (tùy chọn)' : 'Current scores (optional)'}
          </Text>
          {hasManualCurrentScores ? (
            <Text className="text-[11px] font-black text-primary">
              {is4Skills
                ? `L&R ${manualLrTotal}/990 • S&W ${manualSwTotal}/400`
                : `${manualLrTotal}/990`}
            </Text>
          ) : null}
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 gap-1">
            <Text className="text-[10px] font-bold text-textSecondary">Listening (0-495)</Text>
            <TextInput
              value={listeningInput}
              onChangeText={setListeningInput}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
            />
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-[10px] font-bold text-textSecondary">Reading (0-495)</Text>
            <TextInput
              value={readingInput}
              onChangeText={setReadingInput}
              keyboardType="number-pad"
              maxLength={3}
              placeholder="0"
              placeholderTextColor={colors.textTertiary}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
            />
          </View>
        </View>
        {is4Skills ? (
          <View className="flex-row gap-2">
            <View className="flex-1 gap-1">
              <Text className="text-[10px] font-bold text-textSecondary">Speaking (0-200)</Text>
              <TextInput
                value={speakingInput}
                onChangeText={setSpeakingInput}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="0"
                placeholderTextColor={colors.textTertiary}
                className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
              />
            </View>
            <View className="flex-1 gap-1">
              <Text className="text-[10px] font-bold text-textSecondary">Writing (0-200)</Text>
              <TextInput
                value={writingInput}
                onChangeText={setWritingInput}
                keyboardType="number-pad"
                maxLength={3}
                placeholder="0"
                placeholderTextColor={colors.textTertiary}
                className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
              />
            </View>
          </View>
        ) : null}

        <View className="gap-1 pt-1">
          <Text className="text-[10px] font-bold text-textSecondary">
            {isVi
              ? `Hoặc nhập điểm mục tiêu L&R tùy chỉnh (tối đa ${maxTargetScore})`
              : `Or enter custom L&R target score (max ${maxTargetScore})`}
          </Text>
          <TextInput
            value={customTargetInput}
            onChangeText={setCustomTargetInput}
            keyboardType="number-pad"
            maxLength={3}
            placeholder={String(activeSelectedScore)}
            placeholderTextColor={colors.textTertiary}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
          />
        </View>

        {is4Skills ? (
          <View className="gap-1 pt-1">
            <Text className="text-[10px] font-bold text-textSecondary">
              {isVi
                ? `Điểm mục tiêu S&W - Nói & Viết (tối đa ${maxSwTargetScore})`
                : `S&W target - Speaking & Writing (max ${maxSwTargetScore})`}
            </Text>
            <TextInput
              value={customSwInput}
              onChangeText={setCustomSwInput}
              keyboardType="number-pad"
              maxLength={3}
              placeholder={String(activeSwScore)}
              placeholderTextColor={colors.textTertiary}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-textPrimary"
            />
          </View>
        ) : null}
      </View>

      <View className="gap-2 pb-2">
        {activeMilestones.map((item) => {
          const isSelected = !customTargetInput.trim() && activeSelectedScore === item.score

          return (
            <AnimatedPressable
              key={`${skillsType}-${item.score}`}
              scaleTo={0.975}
              className={`flex-row justify-between items-center border rounded-2xl px-4 py-3 ${
                isSelected ? 'border-primary bg-primarySoft/60' : 'border-border bg-background'
              }`}
              onPress={() => handleSelectScore(item.score, item.swScore)}
            >
              <View className="flex-1 pr-2">
                <View className="flex-row items-center gap-2">
                  <Text
                    className={`text-base font-black ${
                      isSelected ? 'text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {item.score}+
                    {typeof item.swScore === 'number' ? (
                      <Text className="text-xs font-extrabold text-textTertiary">{`  •  S&W ${item.swScore}+`}</Text>
                    ) : null}
                  </Text>
                  <View
                    className={`px-1.5 py-0.5 rounded-md ${
                      isSelected ? 'bg-primary/15' : 'bg-surfaceSubtle'
                    }`}
                  >
                    <Text
                      className={`text-[9.5px] font-extrabold ${
                        isSelected ? 'text-primary' : 'text-textTertiary'
                      }`}
                    >
                      {is4Skills ? (isVi ? '4 kỹ năng' : '4 skills') : isVi ? '2 kỹ năng' : '2 skills'}
                    </Text>
                  </View>
                </View>
                <Text className="text-[11px] text-textTertiary mt-0.5">{item.desc}</Text>
              </View>

              <View
                className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                  isSelected ? 'border-primary' : 'border-border'
                }`}
              >
                {isSelected ? <View className="w-2.5 h-2.5 rounded-full bg-primary" /> : null}
              </View>
            </AnimatedPressable>
          )
        })}
      </View>
    </AppBottomSheet>
  )
}
