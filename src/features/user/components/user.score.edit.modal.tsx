// Modal điều chỉnh điểm số mục tiêu TOEIC của học viên với các mốc điểm chuẩn
import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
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
      <View className="flex-1 bg-black/50 justify-center items-center p-5">
        <View className="w-full max-w-[420px] bg-card rounded-2xl p-5 gap-3.5 border border-border">
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center gap-2">
              <Target size={20} color={theme.colors.primary} />
              <Text className="text-[17px] font-bold text-textPrimary">Mục tiêu điểm TOEIC</Text>
            </View>
            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full items-center justify-center" activeOpacity={0.7}>
              <X size={20} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <Text className="text-[13px] text-textSecondary leading-[18px]">
            Chọn mức điểm TOEIC bạn muốn hướng tới để hệ thống đề xuất lộ trình phù hợp.
          </Text>

          <View className="gap-2">
            {SCORE_MILESTONES.map((item) => {
              const isSelected = selectedScore === item.score

              return (
                <TouchableOpacity
                  key={item.score}
                  className={`flex-row justify-between items-center bg-background border rounded-xl px-3.5 py-2.5 ${
                    isSelected ? 'border-primary bg-primaryLight' : 'border-border'
                  }`}
                  onPress={() => setSelectedScore(item.score)}
                  activeOpacity={0.7}
                >
                  <View className="flex-1">
                    <Text
                      className={`text-base font-extrabold ${
                        isSelected ? 'text-primary' : 'text-textPrimary'
                      }`}
                    >
                      {item.score}+
                    </Text>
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

          <View className="flex-row gap-2.5 mt-1.5">
            <TouchableOpacity
              className="flex-1 py-3 rounded-xl bg-background items-center border border-border"
              onPress={onClose}
              disabled={isSubmitting}
              activeOpacity={0.7}
            >
              <Text className="text-sm font-semibold text-textSecondary">Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center"
              onPress={handleSave}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Check size={16} color="#FFF" style={{ marginRight: 6 }} />
                  <Text className="text-sm font-bold text-white">Lưu mục tiêu</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}
