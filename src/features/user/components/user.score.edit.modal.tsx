// Modal điều chỉnh điểm số mục tiêu TOEIC của học viên với các mốc điểm chuẩn
import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native'
import { X, Target, Check } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'

const SCORE_MILESTONES = [
  { score: 450, desc: 'Cơ bản - Tốt nghiệp CĐ/ĐH' },
  { score: 550, desc: 'Trung cấp - Doanh nghiệp tiêu chuẩn' },
  { score: 650, desc: 'Khá - Giao tiếp làm việc tự tin' },
  { score: 750, desc: 'Nâng cao - Tập đoàn Đa quốc gia' },
  { score: 850, desc: 'Chuyên nghiệp - Thành thạo cao cấp' },
  { score: 900, desc: 'Xuất sắc - Gần như bản ngữ' },
]

interface UserScoreEditModalProps {
  visible: boolean
  onClose: () => void
}

export function UserScoreEditModal({ visible, onClose }: UserScoreEditModalProps) {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const currentTarget = user?.target_toeic_score ?? user?.target_score ?? 650
  const [selectedScore, setSelectedScore] = useState(currentTarget)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSave = async () => {
    try {
      setIsSubmitting(true)
      await userService.updateProfile({
        target_toeic_score: selectedScore,
      })

      if (user) {
        setUser({
          ...user,
          target_score: selectedScore,
          target_toeic_score: selectedScore,
        })
      }

      Alert.alert('Thành công', `Đã cập nhật mục tiêu TOEIC: ${selectedScore}+ điểm`)
      onClose()
    } catch {
      Alert.alert('Lỗi', 'Không thể cập nhật mục tiêu. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.titleRow}>
              <Target size={20} color={theme.colors.primary} />
              <Text style={styles.modalTitle}>Mục tiêu điểm TOEIC</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <X size={20} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <Text style={styles.modalSubtitle}>
            Chọn mức điểm TOEIC bạn muốn hướng tới để hệ thống đề xuất lộ trình phù hợp.
          </Text>

          <View style={styles.milestoneList}>
            {SCORE_MILESTONES.map((item) => {
              const isSelected = selectedScore === item.score

              return (
                <TouchableOpacity
                  key={item.score}
                  style={[
                    styles.milestoneCard,
                    isSelected && styles.milestoneCardSelected,
                  ]}
                  onPress={() => setSelectedScore(item.score)}
                  activeOpacity={0.7}
                >
                  <View style={styles.milestoneLeft}>
                    <Text
                      style={[
                        styles.milestoneScore,
                        isSelected && styles.milestoneScoreSelected,
                      ]}
                    >
                      {item.score}+
                    </Text>
                    <Text style={styles.milestoneDesc}>{item.desc}</Text>
                  </View>

                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioCircleSelected,
                    ]}
                  >
                    {isSelected ? <View style={styles.radioInner} /> : null}
                  </View>
                </TouchableOpacity>
              )
            })}
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={isSubmitting}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Check size={16} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={styles.saveBtnText}>Lưu mục tiêu</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: theme.colors.card,
    borderRadius: 16,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  milestoneList: {
    gap: 8,
  },
  milestoneCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  milestoneCardSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  milestoneLeft: {
    flex: 1,
  },
  milestoneScore: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  milestoneScoreSelected: {
    color: theme.colors.primary,
  },
  milestoneDesc: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleSelected: {
    borderColor: theme.colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: theme.colors.primary,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFF',
  },
})
