// Modal chọn mục tiêu điểm TOEIC cho cả 2 kỹ năng (LR) và 4 kỹ năng (LR + SW) đồng bộ với Backend trên di động
import { useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { Check, Headphones, Sparkles } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useTheme } from '@/contexts/theme.context'

type TargetSkillsType = '2SKILLS' | '4SKILLS'

interface UserScoreEditModalProps {
  visible: boolean
  onClose: () => void
}

export function UserScoreEditModal({ visible, onClose }: UserScoreEditModalProps) {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors } = useTheme()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const remoteSkillsType: TargetSkillsType =
    user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS'

  const remote2SkillsScore =
    typeof user?.target_toeic_2skills_score === 'number' && user.target_toeic_2skills_score > 0
      ? user.target_toeic_2skills_score
      : user?.placement_skills_type !== '4SKILLS' &&
          typeof user?.target_toeic_score === 'number' &&
          user.target_toeic_score > 0 &&
          user.target_toeic_score <= 990
        ? user.target_toeic_score
        : 650

  const remote4SkillsScore =
    typeof user?.target_toeic_4skills_score === 'number' && user.target_toeic_4skills_score > 0
      ? user.target_toeic_4skills_score
      : user?.placement_skills_type === '4SKILLS' &&
          typeof user?.target_toeic_score === 'number' &&
          user.target_toeic_score > 0
        ? user.target_toeic_score
        : 1000

  const [draftSkillsType, setDraftSkillsType] = useState<TargetSkillsType | null>(null)
  const [draft2SkillsScore, setDraft2SkillsScore] = useState<number | null>(null)
  const [draft4SkillsScore, setDraft4SkillsScore] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const skillsType = draftSkillsType ?? remoteSkillsType
  const selected2SkillsScore = draft2SkillsScore ?? remote2SkillsScore
  const selected4SkillsScore = draft4SkillsScore ?? remote4SkillsScore

  const resetDrafts = () => {
    setDraftSkillsType(null)
    setDraft2SkillsScore(null)
    setDraft4SkillsScore(null)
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
        score: 700,
        desc: isVi ? 'Nền tảng 4 kỹ năng (LR ~500 + SW ~200)' : 'Foundation 4 Skills (LR ~500 + SW ~200)',
      },
      {
        score: 850,
        desc: isVi ? 'Trung cấp toàn diện (LR ~600 + SW ~250)' : 'Intermediate 4 Skills (LR ~600 + SW ~250)',
      },
      {
        score: 1000,
        desc: isVi ? 'Khá giỏi 4 kỹ năng (LR ~700 + SW ~300)' : 'Upper-Intermediate (LR ~700 + SW ~300)',
      },
      {
        score: 1150,
        desc: isVi ? 'Chuyên nghiệp đa quốc gia (LR ~800 + SW ~350)' : 'Professional (LR ~800 + SW ~350)',
      },
      {
        score: 1250,
        desc: isVi ? 'Thành thạo cao cấp (LR ~880 + SW ~370)' : 'Advanced Mastery (LR ~880 + SW ~370)',
      },
      {
        score: 1350,
        desc: isVi ? 'Xuất sắc chuẩn bản ngữ (LR ~960 + SW ~390)' : 'Near-Native Excellence (LR ~960 + SW ~390)',
      },
    ],
    [isVi],
  )

  const is4Skills = skillsType === '4SKILLS'
  const activeMilestones = is4Skills ? milestones4Skills : milestones2Skills
  const activeSelectedScore = is4Skills ? selected4SkillsScore : selected2SkillsScore

  const handleSelectScore = (score: number) => {
    if (is4Skills) {
      setDraft4SkillsScore(score)
    } else {
      setDraft2SkillsScore(score)
    }
  }

  const handleSave = async () => {
    try {
      setIsSubmitting(true)
      const payload = {
        placement_skills_type: skillsType,
        target_toeic_score: activeSelectedScore,
        target_toeic_2skills_score: selected2SkillsScore,
        target_toeic_4skills_score: selected4SkillsScore,
      }
      await userService.updateProfile(payload)

      if (user) {
        setUser({
          ...user,
          placement_skills_type: skillsType,
          target_score: activeSelectedScore,
          target_toeic_score: activeSelectedScore,
          target_toeic_2skills_score: selected2SkillsScore,
          target_toeic_4skills_score: selected4SkillsScore,
        })
      }

      showToast({
        type: 'success',
        message: isVi
          ? `Đã lưu mục tiêu TOEIC ${is4Skills ? '4 kỹ năng' : '2 kỹ năng'}: ${activeSelectedScore}+`
          : `Saved TOEIC ${is4Skills ? '4-Skills' : '2-Skills'} target: ${activeSelectedScore}+`,
      })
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
          ? 'Chọn hệ 2 kỹ năng (LR) hoặc 4 kỹ năng (LR + SW) và mức điểm mục tiêu'
          : 'Choose 2-Skills (LR) or 4-Skills (LR + SW) and your target score'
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
      <View className="flex-row p-1 bg-surfaceSubtle rounded-2xl border border-border mb-3.5 gap-1.5">
        <TouchableOpacity
          onPress={() => setDraftSkillsType('2SKILLS')}
          activeOpacity={0.82}
          className={`flex-1 py-2.5 px-2 rounded-xl items-center justify-center ${
            !is4Skills ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <View className="flex-row items-center gap-1.5">
            <Headphones size={13} color={!is4Skills ? '#ffffff' : colors.textSecondary} />
            <Text
              className={`text-xs font-black ${
                !is4Skills ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'TOEIC 2 Kỹ năng' : 'TOEIC 2 Skills'}
            </Text>
          </View>
          <Text
            className={`text-[10px] font-semibold mt-0.5 ${
              !is4Skills ? 'text-indigo-100' : 'text-textTertiary'
            }`}
          >
            {isVi ? 'Nghe & Đọc • Tối đa 990' : 'L&R • Max 990'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setDraftSkillsType('4SKILLS')}
          activeOpacity={0.82}
          className={`flex-1 py-2.5 px-2 rounded-xl items-center justify-center ${
            is4Skills ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <View className="flex-row items-center gap-1.5">
            <Sparkles size={13} color={is4Skills ? '#ffffff' : colors.textSecondary} />
            <Text
              className={`text-xs font-black ${
                is4Skills ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {isVi ? 'TOEIC 4 Kỹ năng' : 'TOEIC 4 Skills'}
            </Text>
          </View>
          <Text
            className={`text-[10px] font-semibold mt-0.5 ${
              is4Skills ? 'text-indigo-100' : 'text-textTertiary'
            }`}
          >
            {isVi ? 'LR + Nói & Viết • Tối đa 1390' : 'LR + SW • Max 1390'}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="gap-2 pb-2">
        {activeMilestones.map((item) => {
          const isSelected = activeSelectedScore === item.score

          return (
            <TouchableOpacity
              key={`${skillsType}-${item.score}`}
              className={`flex-row justify-between items-center border rounded-2xl px-4 py-3 ${
                isSelected ? 'border-primary bg-primarySoft/60' : 'border-border bg-background'
              }`}
              onPress={() => handleSelectScore(item.score)}
              activeOpacity={0.75}
            >
              <View className="flex-1 pr-2">
                <View className="flex-row items-center gap-2">
                  <Text
                    className={`text-base font-black ${
                      isSelected ? 'text-primary' : 'text-textPrimary'
                    }`}
                  >
                    {item.score}+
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
            </TouchableOpacity>
          )
        })}
      </View>
    </AppBottomSheet>
  )
}
