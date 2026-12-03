import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity } from "react-native";
import { useTranslation } from "react-i18next";
import type { usePracticeReview } from "../hooks/use.practice.review";

export function PracticeReviewPanel({
  state,
}: {
  state: ReturnType<typeof usePracticeReview>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith("vi");
  if (!state.enabled) return null;
  const data = state.query.data,
    review = data?.review;
  return (
    <View className="gap-3 rounded-2xl border border-orange-200 bg-surface p-4 my-3">
      {state.query.isPending && (
        <Text>
          {vi ? "Đang tải trạng thái phúc khảo…" : "Loading review status…"}
        </Text>
      )}
      {state.query.isError && (
        <TouchableOpacity onPress={() => void state.query.refetch()}>
          <Text className="text-red-600">
            {vi
              ? "Chưa tải được phúc khảo. Nhấn để thử lại."
              : "Unable to load review. Tap to retry."}
          </Text>
        </TouchableOpacity>
      )}
      {review?.status === "REQUESTED" && (
        <>
          <Text className="font-bold text-orange-600">
            {vi
              ? "Đã yêu cầu phúc khảo — Chờ giáo viên"
              : "Review requested — Awaiting teacher"}
          </Text>
          <Text className="text-textPrimary">{review.reason}</Text>
          <Text className="text-textSecondary">
            {vi
              ? "Bài được ưu tiên kiểm tra. Điểm hiện tại được giữ trong khi chờ."
              : "Your submission is prioritized. Your current score remains while waiting."}
          </Text>
        </>
      )}
      {review?.status === "RESOLVED" && (
        <>
          <Text className="font-bold text-orange-600">
            {vi ? "Giáo viên đã kiểm tra bài" : "Teacher review completed"}
          </Text>
          <Text className="text-textPrimary">
            {vi ? "Điểm AI ban đầu" : "Original AI score"}:{" "}
            {data?.grading_standard === "TOEIC"
              ? `${data.original_ai_raw_score}/${data.max_score}`
              : `${data?.ai_score}/100`}
          </Text>
          <Text className="text-textPrimary">
            {vi ? "Điểm hiện tại" : "Current score"}:{" "}
            {data?.grading_standard === "TOEIC"
              ? `${data.raw_score}/${data.max_score}`
              : `${data?.overall_score}/100`}
          </Text>
          <Text className="text-textSecondary">{review.reviewer_name}</Text>
          <Text className="text-textPrimary">{review.feedback}</Text>
        </>
      )}
      {data?.can_request && !open && (
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          className="rounded-xl bg-orange-600 px-4 py-3"
        >
          <Text className="text-center font-bold text-white">
            {vi ? "Yêu cầu phúc khảo điểm" : "Request a score review"}
          </Text>
        </TouchableOpacity>
      )}
      {data?.can_request && open && (
        <>
          <Text className="text-textPrimary">
            {vi
              ? "Bạn muốn giáo viên kiểm tra lại điều gì?"
              : "What would you like the teacher to review?"}
          </Text>
          <TextInput
            accessibilityLabel="Lý do phúc khảo"
            multiline
            maxLength={2000}
            value={reason}
            onChangeText={setReason}
            placeholder={
              vi
                ? "Nêu tiêu chí hoặc nhận xét chưa phù hợp (ít nhất 10 ký tự)"
                : "Describe your concern (at least 10 characters)"
            }
            className="min-h-24 rounded-xl border border-border p-3 text-textPrimary"
          />
          {state.request.isError && (
            <Text className="text-red-600">{state.request.error.message}</Text>
          )}
          <TouchableOpacity
            accessibilityRole="button"
            disabled={state.request.isPending || reason.trim().length < 10}
            onPress={() =>
              state.request.mutate(reason, { onSuccess: () => setOpen(false) })
            }
            className="rounded-xl bg-orange-600 p-3"
          >
            <Text className="text-center font-bold text-white">
              {state.request.isPending
                ? vi
                  ? "Đang gửi…"
                  : "Submitting…"
                : vi
                ? "Gửi yêu cầu phúc khảo"
                : "Submit review request"}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            disabled={state.request.isPending}
            onPress={() => setOpen(false)}
          >
            <Text className="text-center text-textSecondary">
              {vi ? "Hủy" : "Cancel"}
            </Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}
