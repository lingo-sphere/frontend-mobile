// Modal gợi ý học viên làm bài test hoặc nhập điểm đầu vào trước khi mua khóa học
import { useState, useMemo, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  useWindowDimensions,
  Platform,
  UIManager,
  LayoutAnimation,
  KeyboardAvoidingView,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native'
import { router } from 'expo-router'
import {
  Sparkles,
  ArrowRight,
  Headphones,
  Mic,
  FileText,
  X,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Award,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { userService } from '@/features/user/services/user.service'
import { examService } from '@/features/toeic/services/exam.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true)
}

export interface CoursePlacementPromptModalProps {
  open: boolean
  onClose: () => void
  onProceedPurchase: () => void
  courseTitle?: string
  courseCategory?: string
  courseSkills?: string[]
  courseTargetScore?: number
}

export function CoursePlacementPromptModal({
  
  open,
  onClose,
  onProceedPurchase,
  courseTitle,
  courseCategory,
  courseSkills,
  courseTargetScore,
}: CoursePlacementPromptModalProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const { height: screenHeight } = useWindowDimensions()
  const modalMaxHeight = Math.min(Math.round(screenHeight * 0.85), 640)

  const [visible, setVisible] = useState(open)
  const [showManualInput, setShowManualInput] = useState(false)
  const [listeningScore, setListeningScore] = useState('300')
  const [readingScore, setReadingScore] = useState('300')
  const [speakingScore, setSpeakingScore] = useState('120')
  const [writingScore, setWritingScore] = useState('120')
  const [isSavingScore, setIsSavingScore] = useState(false)

  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.92)).current
  const translateYAnim = useRef(new Animated.Value(15)).current
  const chevronRotateAnim = useRef(new Animated.Value(0)).current

  if (open && !visible) {
    setVisible(true)
  }

  useEffect(() => {
    if (open) {
      fadeAnim.setValue(0)
      scaleAnim.setValue(0.92)
      translateYAnim.setValue(15)
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
      ]).start()
    } else if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 170,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.94,
          duration: 170,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setVisible(false)
      })
    }
  }, [open])

  const handleCloseInternal = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 170,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setVisible(false)
      onClose()
      callback?.()
    })
  }

  const chevronInterpolate = chevronRotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  })

  const toggleManualInput = () => {
    LayoutAnimation.configureNext({
      duration: 280,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
        springDamping: 0.85,
      },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    })

    Animated.timing(chevronRotateAnim, {
      toValue: showManualInput ? 0 : 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start()

    setShowManualInput((prev) => !prev)
  }

  const is4SkillsCourse = useMemo(() => {
    if (courseCategory === 'TOEIC_4_SKILLS') return true
    if (courseCategory === 'TOEIC_2_SKILLS') return false
    return Boolean(
      courseSkills &&
        (courseSkills.includes('SPEAKING') || courseSkills.includes('WRITING'))
    )
  }, [courseCategory, courseSkills])

  const calculatedLrTotal = useMemo(() => {
    const l = Math.min(495, Math.max(0, Number(listeningScore) || 0))
    const r = Math.min(495, Math.max(0, Number(readingScore) || 0))
    return Math.min(990, l + r)
  }, [listeningScore, readingScore])

  const calculatedSwTotal = useMemo(() => {
    if (!is4SkillsCourse) return 0
    const s = Math.min(200, Math.max(0, Number(speakingScore) || 0))
    const w = Math.min(200, Math.max(0, Number(writingScore) || 0))
    return Math.min(400, s + w)
  }, [is4SkillsCourse, speakingScore, writingScore])

  const skillBadgeText = is4SkillsCourse
    ? t('courses.skills4Course')
    : t('courses.skills2Course')

  const handleGoToPlacementTest = async (type: '2skills' | '4skills') => {
    handleCloseInternal(async () => {
      try {
        const placementExams = await examService.getActivePlacementExams()
        const matched =
          placementExams?.find((e) => {
            const isFour =
              e.placement_type === '4SKILLS' ||
              e.skills_enabled === 'ALL' ||
              e.skills_enabled === '4SKILLS' ||
              e.skills_enabled === 'LRSW' ||
              Boolean(e.title?.toLowerCase().includes('4'))
            if (type === '4skills') {
              return e.is_system_placement && isFour
            }
            return e.is_system_placement && !isFour
          }) || placementExams?.[0]

        if (matched?._id) {
          showConfirm({
            title: t('courseExam.startConfirmTitle'),
            message: t('courseExam.startConfirmWithMetaMsg', {
              title: matched.title,
              questions: matched.total_questions,
              minutes: matched.duration_minutes,
            }),
            confirmText: t('courseExam.startConfirmBtn'),
            cancelText: t('courseExam.startCancelBtn'),
            variant: 'primary',
            onConfirm: () => {
              router.push({
                pathname: '/toeic/[examId]',
                params: { examId: matched._id },
              })
            },
          })
          return
        }
      } catch {}

      router.push('/toeic')
    })
  }

  const handleSaveManualScore = async () => {
    const l = Number(listeningScore)
    const r = Number(readingScore)

    if (isNaN(l) || l < 0 || l > 495) {
      showToast({
        title: t('courses.invalidScoreTitle'),
        message: t('courses.invalidListeningScore'),
        type: 'warning',
      })
      return
    }
    if (isNaN(r) || r < 0 || r > 495) {
      showToast({
        title: t('courses.invalidScoreTitle'),
        message: t('courses.invalidReadingScore'),
        type: 'warning',
      })
      return
    }

    let s = 0
    let w = 0
    if (is4SkillsCourse) {
      s = Number(speakingScore)
      w = Number(writingScore)
      if (isNaN(s) || s < 0 || s > 200) {
        showToast({
          title: t('courses.invalidScoreTitle'),
          message: t('courses.invalidSpeakingScore'),
          type: 'warning',
        })
        return
      }
      if (isNaN(w) || w < 0 || w > 200) {
        showToast({
          title: t('courses.invalidScoreTitle'),
          message: t('courses.invalidWritingScore'),
          type: 'warning',
        })
        return
      }
    }

    const { isAuthenticated, user, setUser } = useAuthStore.getState()
    if (!isAuthenticated) {
      showToast({
        title: t('auth.login'),
        message: t('courses.loginToSaveScore'),
        type: 'info',
      })
      return
    }

    try {
      setIsSavingScore(true)
      const skillsType = is4SkillsCourse ? '4SKILLS' : '2SKILLS'
      const normalizedTarget =
        courseTargetScore && courseTargetScore > 0 ? Math.min(990, courseTargetScore) : undefined
      const payload = {
        placement_test_score: calculatedLrTotal,
        placement_listening_score: l,
        placement_reading_score: r,
        placement_speaking_score: is4SkillsCourse ? s : undefined,
        placement_writing_score: is4SkillsCourse ? w : undefined,
        ...(is4SkillsCourse
          ? {
              placement_4skills_test_score: calculatedLrTotal,
              placement_4skills_listening_score: l,
              placement_4skills_reading_score: r,
              placement_4skills_speaking_score: s,
              placement_4skills_writing_score: w,
              ...(normalizedTarget ? { target_toeic_4skills_score: normalizedTarget } : {}),
            }
          : {
              placement_2skills_test_score: calculatedLrTotal,
              placement_2skills_listening_score: l,
              placement_2skills_reading_score: r,
              ...(normalizedTarget ? { target_toeic_2skills_score: normalizedTarget } : {}),
            }),
        placement_skills_type: skillsType,
        target_toeic_score: normalizedTarget,
        current_estimated_score: calculatedLrTotal,
        is_score_manually_edited: true,
        placement_tested_at: new Date().toISOString(),
      }

      await userService.updateProfile(payload)
      if (user) {
        setUser({
          ...user,
          ...payload,
        })
      }

      handleCloseInternal(onProceedPurchase)
    } catch {
      showToast({
        title: t('common.error'),
        message: t('courses.saveScoreError'),
        type: 'error',
      })
    } finally {
      setIsSavingScore(false)
    }
  }

  if (!visible && !open) return null

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="none" onRequestClose={() => handleCloseInternal()}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-center items-center p-4"
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => handleCloseInternal()}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          className="w-[92%] max-w-[390px] bg-surface rounded-3xl border border-border shadow-2xl overflow-hidden flex-col"
          style={{
            maxHeight: modalMaxHeight,
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateY: translateYAnim },
            ],
          }}
        >
          <View className="flex-row justify-between items-center px-4 py-3 border-b border-borderLight bg-surface">
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                <Sparkles size={16} color={colors.primary} />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-1.5 flex-wrap">
                  <Text className="text-xs font-black text-textPrimary">
                    {t('courses.placementModalTitle')}
                  </Text>
                  <View className="px-1.5 py-0.5 rounded-full bg-primarySoft border border-primary/20">
                    <Text className="text-[9px] font-extrabold text-primary">
                      {skillBadgeText}
                    </Text>
                  </View>
                </View>
                <Text className="text-[9px] text-textTertiary font-medium" numberOfLines={1}>
                  {t('courses.placementModalSubtitle')}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() => handleCloseInternal()}
              className="w-7 h-7 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
              activeOpacity={0.7}
            >
              <X size={13} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexGrow: 0, flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: 14,
              paddingTop: 10,
              paddingBottom: 12,
              gap: 10,
            }}
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            <View className="p-3 rounded-2xl bg-warningSoft border border-warning/30 flex-row items-start gap-2.5">
              <AlertTriangle size={18} color={colors.warning} style={{ marginTop: 2 }} />
              <View className="flex-1 gap-1">
                <Text className="text-[11px] font-bold" style={{ color: isDark ? '#FCD34D' : '#92400E' }}>
                  {t('courses.noPlacementYet')}
                </Text>
                <Text className="text-[10px] text-textSecondary leading-4">
                  {t('courses.placementRecommendationDesc', { title: courseTitle || t('courses.thisCourse') })}
                </Text>
              </View>
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between px-0.5">
                <Text className="text-[11px] font-bold text-textPrimary">
                  {t('courses.choosePlacementTest')}
                </Text>
                <Text className="text-[10px] font-extrabold text-success">
                  {t('courses.free100')}
                </Text>
              </View>

              {is4SkillsCourse ? (
                <>
                  <View className="p-3 rounded-2xl border-2 border-primary bg-primarySoft/30 gap-2 shadow-xs">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <View className="px-1.5 py-0.5 rounded bg-primary">
                          <Text className="text-[8px] font-black text-white uppercase">
                            {t('courses.recommended')}
                          </Text>
                        </View>
                        <Text className="text-[11px] font-black text-textPrimary">
                          {t('courses.test4SkillsTitle')}
                        </Text>
                      </View>
                      <Text className="text-[10px] font-bold text-primary">{t('courses.test4SkillsDuration')}</Text>
                    </View>

                    <Text className="text-[10px] text-textSecondary leading-4">
                      {t('courses.test4SkillsDesc')}
                    </Text>

                    <TouchableOpacity
                      className="w-full flex-row items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary shadow-xs"
                      onPress={() => handleGoToPlacementTest('4skills')}
                      activeOpacity={0.85}
                    >
                      <Mic size={13} color="#ffffff" />
                      <Text className="text-white text-[11px] font-bold">
                        {t('courses.start4SkillsTestNow')}
                      </Text>
                      <ArrowRight size={13} color="#ffffff" />
                    </TouchableOpacity>
                  </View>

                  <View className="p-2.5 rounded-xl border border-border bg-surfaceSubtle flex-row items-center justify-between gap-2">
                    <View className="flex-1">
                      <View className="flex-row items-center gap-1">
                        <Headphones size={12} color={colors.textSecondary} />
                        <Text className="text-[10px] font-bold text-textPrimary">
                          {t('courses.only2SkillsQuestion')}
                        </Text>
                      </View>
                      <Text className="text-[9px] text-textTertiary">
                        {t('courses.test2SkillsSub')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface"
                      onPress={() => handleGoToPlacementTest('2skills')}
                      activeOpacity={0.7}
                    >
                      <Text className="text-[10px] font-bold text-textPrimary">
                        {t('courses.take2SkillsTest')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              ) : (
                <>
                  <View className="p-3 rounded-2xl border-2 border-primary bg-primarySoft/30 gap-2 shadow-xs">
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-1.5">
                        <View className="px-1.5 py-0.5 rounded bg-primary">
                          <Text className="text-[8px] font-black text-white uppercase">
                            {t('courses.recommended')}
                          </Text>
                        </View>
                        <Text className="text-[11px] font-black text-textPrimary">
                          {t('courses.test2SkillsTitle')}
                        </Text>
                      </View>
                      <Text className="text-[10px] font-bold text-primary">{t('courses.test2SkillsDuration')}</Text>
                    </View>

                    <Text className="text-[10px] text-textSecondary leading-4">
                      {t('courses.test2SkillsDesc')}
                    </Text>

                    <TouchableOpacity
                      className="w-full flex-row items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-primary shadow-xs"
                      onPress={() => handleGoToPlacementTest('2skills')}
                      activeOpacity={0.85}
                    >
                      <Headphones size={13} color="#ffffff" />
                      <Text className="text-white text-[11px] font-bold">
                        {t('courses.start2SkillsTestNow')}
                      </Text>
                      <ArrowRight size={13} color="#ffffff" />
                    </TouchableOpacity>
                  </View>

                  <View className="p-2.5 rounded-xl border border-border bg-surfaceSubtle flex-row items-center justify-between gap-2">
                    <View className="flex-1">
                      <View className="flex-row items-center gap-1">
                        <Mic size={12} color={colors.textSecondary} />
                        <Text className="text-[10px] font-bold text-textPrimary">
                          {t('courses.want4SkillsQuestion')}
                        </Text>
                      </View>
                      <Text className="text-[9px] text-textTertiary">
                        {t('courses.test4SkillsSub')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-surface"
                      onPress={() => handleGoToPlacementTest('4skills')}
                      activeOpacity={0.7}
                    >
                      <Text className="text-[10px] font-bold text-textPrimary">
                        {t('courses.take4SkillsTest')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </View>

            <View className="border border-border rounded-2xl overflow-hidden bg-surfaceSubtle/50">
              <TouchableOpacity
                className="p-3 flex-row items-center justify-between"
                onPress={toggleManualInput}
                activeOpacity={0.7}
              >
                <View className="flex-row items-center gap-2 flex-1 pr-2">
                  <View className="w-7 h-7 rounded-lg bg-primarySoft items-center justify-center">
                    <FileText size={14} color={colors.primary} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] font-bold text-textPrimary">
                      {t('courses.alreadyHaveCertificate')}
                    </Text>
                    <Text className="text-[9px] text-textTertiary">
                      {t('courses.enterScoreToSave')}
                    </Text>
                  </View>
                </View>
                <Animated.View style={{ transform: [{ rotate: chevronInterpolate }] }}>
                  <ChevronDown size={14} color={colors.textTertiary} />
                </Animated.View>
              </TouchableOpacity>

              {showManualInput && (
                <View className="p-3 pt-2 border-t border-border bg-surface gap-2.5">
                  <View className="flex-row gap-2">
                    <View className="flex-1 gap-1">
                      <Text className="text-[9px] font-bold text-textSecondary">
                        {t('courses.listeningScorePlaceholder')}
                      </Text>
                      <TextInput
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-surfaceSubtle text-[11px] font-bold text-textPrimary font-mono"
                        keyboardType="numeric"
                        value={listeningScore}
                        onChangeText={setListeningScore}
                      />
                    </View>
                    <View className="flex-1 gap-1">
                      <Text className="text-[9px] font-bold text-textSecondary">
                        {t('courses.readingScorePlaceholder')}
                      </Text>
                      <TextInput
                        className="px-2.5 py-1.5 rounded-lg border border-border bg-surfaceSubtle text-[11px] font-bold text-textPrimary font-mono"
                        keyboardType="numeric"
                        value={readingScore}
                        onChangeText={setReadingScore}
                      />
                    </View>
                  </View>

                  {is4SkillsCourse && (
                    <View className="flex-row gap-2">
                      <View className="flex-1 gap-1">
                        <Text className="text-[9px] font-bold text-textSecondary">
                          {t('courses.speakingScorePlaceholder')}
                        </Text>
                        <TextInput
                          className="px-2.5 py-1.5 rounded-lg border border-border bg-surfaceSubtle text-[11px] font-bold text-textPrimary font-mono"
                          keyboardType="numeric"
                          value={speakingScore}
                          onChangeText={setSpeakingScore}
                        />
                      </View>
                      <View className="flex-1 gap-1">
                        <Text className="text-[9px] font-bold text-textSecondary">
                          {t('courses.writingScorePlaceholder')}
                        </Text>
                        <TextInput
                          className="px-2.5 py-1.5 rounded-lg border border-border bg-surfaceSubtle text-[11px] font-bold text-textPrimary font-mono"
                          keyboardType="numeric"
                          value={writingScore}
                          onChangeText={setWritingScore}
                        />
                      </View>
                    </View>
                  )}

                  <View className="flex-row items-center justify-between p-2 rounded-xl bg-surfaceSubtle border border-borderLight gap-2">
                    <View className="flex-row items-center gap-1.5">
                      <Award size={13} color={colors.warning} />
                      <Text className="text-[10px] font-bold text-textSecondary">
                        {t('courses.estimatedTotalScore')}
                      </Text>
                    </View>
                    <Text className="text-[11px] font-black text-primary">
                      {is4SkillsCourse
                        ? `L&R ${calculatedLrTotal}/990 • S&W ${calculatedSwTotal}/400`
                        : `${calculatedLrTotal} / 990`}
                    </Text>
                  </View>

                  <TouchableOpacity
                    className="w-full py-2 px-3 rounded-xl bg-primary items-center justify-center flex-row gap-1.5 shadow-xs"
                    onPress={handleSaveManualScore}
                    disabled={isSavingScore}
                    activeOpacity={0.85}
                  >
                    {isSavingScore ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <>
                        <CheckCircle2 size={13} color="#ffffff" />
                        <Text className="text-white text-[10px] font-bold">
                          {t('courses.saveScoreAndBuy')}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </ScrollView>

          <View className="px-4 py-2.5 border-t border-borderLight bg-surface flex-row items-center justify-between gap-2">
            <TouchableOpacity onPress={() => handleCloseInternal()} activeOpacity={0.7}>
              <Text className="text-[10px] font-medium text-textTertiary">
                {t('courses.closeDialog')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-surfaceSubtle"
              onPress={() => handleCloseInternal(onProceedPurchase)}
              activeOpacity={0.7}
            >
              <Text className="text-[10px] font-bold text-textSecondary">
                {t('courses.skipAndBuy')}
              </Text>
              <ArrowRight size={12} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
