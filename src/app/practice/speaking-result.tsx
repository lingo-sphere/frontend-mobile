import { View, Text, ActivityIndicator, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api.client";
import { SpeakingResultView } from "@/features/practice/components/speaking-result-view";

export default function SpeakingResultScreen() {
  const params = useLocalSearchParams<{ submission_id?: string }>();
  const id =
    typeof params.submission_id === "string" ? params.submission_id : "";
  const query = useQuery({
    queryKey: ["speaking-result", id],
    enabled: /^[a-f\d]{24}$/i.test(id),
    queryFn: () =>
      api.get<Record<string, any>>(
        `/practice/review-results/SPEAKING/${id}/submission`,
      ),
  });
  return (
    <SafeAreaView className="flex-1 bg-surfaceSubtle">
      {query.isPending && /^[a-f\d]{24}$/i.test(id) ? (
        <ActivityIndicator />
      ) : query.data?.exercise ? (
        <SpeakingResultView
          attempt={query.data as any}
          exercise={query.data.exercise}
          onClose={() => router.back()}
          onPracticeAgain={() => router.replace("/practice/speaking")}
        />
      ) : (
        <View className="gap-3 p-5">
          <Text>Không tải được kết quả bài luyện nói.</Text>
          <TouchableOpacity onPress={() => void query.refetch()}>
            <Text>Thử lại</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()}>
            <Text>Quay lại</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}
