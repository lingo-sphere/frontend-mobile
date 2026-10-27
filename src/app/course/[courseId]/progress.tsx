import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import type { CourseMeasurementReport } from '@/features/courses/types/measurement'

const names: Record<string, string> = { LISTENING: 'Listening', READING: 'Reading', SPEAKING: 'Speaking', WRITING: 'Writing', LISTENING_READING: 'TOEIC Listening & Reading' }
const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`
export default function CourseProgressScreen() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>()
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['course-measurement', courseId], enabled: !!courseId,
    queryFn: () => api.get<{ measurement_report: CourseMeasurementReport; is_baseline_established: boolean }>(`/progress/courses/${courseId}/growth-chart`), staleTime: 0,
  })
  const [source, setSource] = useState<'PRE_TEST_2K' | 'SELF_DECLARED'>('PRE_TEST_2K'), [value, setValue] = useState('')
  const baseline = useMutation({ mutationFn: () => api.post(`/progress/courses/${courseId}/baseline`, source === 'PRE_TEST_2K' ? { baseline_source: source, attempt_id: value.trim() } : { baseline_source: source, baseline_score: Number(value) }),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['course-measurement', courseId] }) },
  })
  const report = query.data?.measurement_report
  return <SafeAreaView className="flex-1 bg-surfaceSubtle"><ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
    <TouchableOpacity onPress={() => router.back()}><Text className="text-primary">Quay lại khóa học</Text></TouchableOpacity>
    <Text className="text-xl font-bold text-textPrimary">Tiến bộ & TOEIC ước tính</Text>
    {query.isPending && <ActivityIndicator />}{query.isError && <TouchableOpacity onPress={() => void query.refetch()}><Text className="text-red-600">Chưa tải được báo cáo. Nhấn để thử lại.</Text></TouchableOpacity>}
    {report && <><Text className="text-sm text-textSecondary">Điểm nội bộ 0–100 được theo dõi riêng. TOEIC ước tính chỉ xuất hiện khi có hiệu chuẩn phù hợp; không phải điểm thi chính thức.</Text>
      <Text className="text-sm text-textSecondary">Kết quả đo là lần cuối khóa hoàn tất gần nhất. Điểm cao nhất được dùng riêng để xét đạt khóa học.</Text>
      {report.declared_baseline && <Text className="text-sm text-orange-600">Mốc tự khai {report.declared_baseline.score}/990 chưa được xác minh, không dùng để khẳng định mức tăng.</Text>}
      {report.toeic.rows.map(row => <View key={row.skill} className="gap-2 rounded-2xl border border-border bg-surface p-4"><Text className="font-bold text-textPrimary">{names[row.skill]}</Text>
        <Text className="text-lg font-bold text-primary">{row.current ? `${row.current.score}/${row.current.max}` : 'Chưa có hiệu chuẩn phù hợp'}</Text>
        {row.current && <Text className="text-sm text-textSecondary">Khoảng tham chiếu {row.current.lower}–{row.current.upper} · Phiên bản {row.current.profile_version}</Text>}
        {row.baseline && <Text className="text-sm text-textPrimary">Mốc tham chiếu: {row.baseline.score}/{row.baseline.max}</Text>}
        <Text className="text-sm text-textSecondary">{row.comparable && row.delta !== null ? `Thay đổi ước tính: ${signed(row.delta)} điểm` : row.reason}</Text>
      </View>)}
      <View className="gap-3 rounded-2xl bg-surface p-4"><Text className="font-bold text-textPrimary">Các chặng nội bộ · 0–100</Text>{report.timeline.map(point => <View key={point.attempt_id} className="gap-1 border-b border-border pb-3"><Text className="text-textPrimary">{point.stage}: {point.score}/100</Text><Text className="text-xs text-textSecondary">{new Date(point.assessed_at).toLocaleDateString('vi-VN')}</Text><View className="h-2 rounded bg-surfaceSubtle"><View className="h-2 rounded bg-primary" style={{ width: `${point.score}%` }} /></View></View>)}<Text className="text-sm text-textSecondary">{report.internal.delta === null ? report.internal.reason : `Chênh lệch hai mốc tương đương: ${signed(report.internal.delta)} điểm nội bộ`}</Text></View>
      <View className="gap-2 rounded-2xl bg-surface p-4"><Text className="font-bold text-textPrimary">Kỹ năng hiện tại</Text>{report.internal.skills.map(row => <Text key={row.skill} className="text-sm text-textPrimary">{names[row.skill]}: {row.current === null ? 'Chưa có điểm' : `${row.current}/100`}{row.delta !== null ? ` · ${signed(row.delta)} điểm` : ''}</Text>)}{report.recommendations.map(row => <Text key={row.skill} className="text-sm text-textSecondary">{row.message}</Text>)}</View>
      {!query.data?.is_baseline_established && !report.timeline.length && <View className="gap-3 rounded-2xl bg-surface p-4"><Text className="font-bold text-textPrimary">Mốc đầu vào trước khi bắt đầu học</Text><TouchableOpacity onPress={() => { setSource(source === 'PRE_TEST_2K' ? 'SELF_DECLARED' : 'PRE_TEST_2K'); setValue('') }}><Text className="text-primary">{source === 'PRE_TEST_2K' ? 'Bài thi thử L&R đủ 200 câu của tôi' : 'Điểm tự khai, chưa xác minh'} · Nhấn để đổi nguồn</Text></TouchableOpacity><TextInput accessibilityLabel="Mốc đầu vào" value={value} onChangeText={setValue} placeholder={source === 'PRE_TEST_2K' ? 'ID lượt thi trong lịch sử' : 'Điểm từ 10 đến 990'} className="rounded-xl border border-border p-3 text-textPrimary" /><Text className="text-xs text-textSecondary">Ghi một lần trước khi học. Bài thi thử cần được đo trong 90 ngày trước ghi danh hoặc trước khi bắt đầu học.</Text>{baseline.isError && <Text className="text-red-600">{baseline.error.message}</Text>}<TouchableOpacity disabled={baseline.isPending || !value.trim()} onPress={() => baseline.mutate()} className="rounded-xl bg-primary p-3"><Text className="text-center font-bold text-white">{baseline.isPending ? 'Đang lưu…' : 'Lưu mốc đầu vào'}</Text></TouchableOpacity></View>}
      <Text className="text-xs text-textSecondary">Chặng đầu tiên trong khóa học không mặc nhiên là năng lực trước học. Chênh lệch điểm không chứng minh toàn bộ tác động do khóa học tạo ra.</Text>
    </>}
  </ScrollView></SafeAreaView>
}
