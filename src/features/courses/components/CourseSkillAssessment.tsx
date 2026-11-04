import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioRecorder,
} from "expo-audio";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  courseService,
  type CourseSkillSubmission,
} from "../services/course.service";
import { showToast } from "@/components/ui/feedback/feedback.service";

interface Props {
  courseId: string;
  sessionId: string;
  skill: "SPEAKING" | "WRITING";
  prompt: string;
  initial?: CourseSkillSubmission;
  locked: boolean;
  onResult: (result: CourseSkillSubmission) => void;
}

export function CourseSkillAssessment({
  courseId,
  sessionId,
  skill,
  prompt,
  initial,
  locked,
  onResult,
}: Props) {
  const [text, setText] = useState(initial?.essay_text || "");
  const [audio, setAudio] = useState(initial?.audio_url || "");
  const [uri, setUri] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [sent, setSent] = useState(!!initial);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState(initial);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useAudioPlayer(uri);
  const key = `course-skill:${sessionId}:${skill}`;
  const graded =
    result?.status === "AI_GRADED" || result?.status === "TEACHER_REVIEWED";
  const inputLocked = locked || sent || !!result || busy || !ready;
  useEffect(() => {
    setResult(initial);
    if (initial) {
      setSent(true);
      setText(initial.essay_text || "");
      setAudio(initial.audio_url || "");
    }
  }, [initial]);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (active && raw) {
          const draft = JSON.parse(raw);
          setText(draft.text || "");
          setAudio(draft.audio || "");
          setSent(!!draft.sent);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, [key]);
  const save = (newText: string, newAudio: string, submitted: boolean) =>
    AsyncStorage.setItem(
      key,
      JSON.stringify({ text: newText, audio: newAudio, sent: submitted }),
    ).catch(() => {});
  const toggleRecord = async () => {
    try {
      if (recording) {
        await recorder.stop();
        setRecording(false);
        setUri(recorder.uri);
        if (recorder.uri) {
          const blob = await (await fetch(recorder.uri)).blob();
          if (blob.size > 8 * 1024 * 1024)
            throw new Error("Audio vượt quá 8MB. Vui lòng thu âm ngắn hơn.");
          const rawAudio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const data = rawAudio.replace(/^data:[^;]+;/, "data:audio/mp4;");
          setAudio(data);
          await save(text, data, false);
        }
      } else {
        const permission = await requestRecordingPermissionsAsync();
        if (!permission.granted)
          throw new Error("Cần quyền microphone để thu âm.");
        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });
        await recorder.prepareToRecordAsync();
        recorder.record();
        setRecording(true);
      }
    } catch (error) {
      showToast({
        type: "error",
        message: error instanceof Error ? error.message : "Không thu âm được.",
      });
    }
  };
  const submit = async () => {
    setBusy(true);
    setSent(true);
    await save(text, audio, true);
    try {
      const response =
        skill === "SPEAKING"
          ? await courseService.submitCourseSpeaking(courseId, {
              session_id: sessionId,
              audio_url: audio,
            })
          : await courseService.submitCourseWriting(courseId, {
              session_id: sessionId,
              essay_text: text,
            });
      setResult(response);
      onResult(response);
      if (
        response.status === "AI_GRADED" ||
        response.status === "TEACHER_REVIEWED"
      )
        await AsyncStorage.removeItem(key);
      else
        showToast({
          type: "info",
          message:
            response.grading_error ||
            "Chưa chấm được bài. Nội dung đã được giữ để thử lại.",
        });
    } catch (error) {
      showToast({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Chưa chấm được bài. Hãy thử lại.",
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <View className="my-3 gap-3 rounded-2xl border border-border bg-surface p-4">
      <Text className="font-bold text-textPrimary">{skill}</Text>
      <Text className="text-textPrimary">{prompt}</Text>
      {!graded && (
        <>
          {skill === "WRITING" ? (
            <TextInput
              multiline
              editable={!inputLocked}
              value={text}
              maxLength={20000}
              onChangeText={(value) => {
                setText(value);
                void save(value, audio, false);
              }}
              className="min-h-36 rounded-xl border border-border p-3 text-textPrimary"
              placeholder="Nhập bài viết tiếng Anh…"
            />
          ) : (
            <>
              <TouchableOpacity
                disabled={inputLocked && !recording}
                onPress={toggleRecord}
                className="rounded-xl bg-primary p-3"
              >
                <Text className="text-white">
                  {recording ? "Dừng ghi âm" : "Bắt đầu ghi âm"}
                </Text>
              </TouchableOpacity>
              {uri && (
                <TouchableOpacity
                  onPress={() => {
                    void setAudioModeAsync({
                      allowsRecording: false,
                      playsInSilentMode: true,
                    });
                    player.replace(uri);
                    player.play();
                  }}
                >
                  <Text className="text-primary">Nghe lại bản thu</Text>
                </TouchableOpacity>
              )}
            </>
          )}
          {!!result?.grading_error && (
            <Text className="text-warning">{result.grading_error}</Text>
          )}
          <TouchableOpacity
            disabled={
              busy ||
              !ready ||
              recording ||
              !(skill === "WRITING" ? text.trim() : audio) ||
              (locked && !sent)
            }
            onPress={submit}
            className="rounded-xl bg-primary p-3"
          >
            {busy ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-bold text-white">
                {sent ? "Chấm lại bài đã nộp" : "Nộp bài để AI chấm"}
              </Text>
            )}
          </TouchableOpacity>
        </>
      )}
      {graded && (
        <>
          <Text className="font-bold text-primary">
            {result?.final_score ?? result?.ai_score}/100
          </Text>
          <Text className="text-textPrimary">
            {result?.ai_evaluation?.detailed_feedback}
          </Text>
          {Object.entries(result?.ai_evaluation?.criteria_scores || {}).map(
            ([criterion, score]) => (
              <Text key={criterion} className="text-textSecondary">
                {criterion}: {score === null ? "Không áp dụng" : `${score}/100`}
              </Text>
            ),
          )}
          {result?.ai_evaluation?.actionable_tips?.map((tip, i) => (
            <Text key={i} className="text-textSecondary">
              • {tip}
            </Text>
          ))}
        </>
      )}
    </View>
  );
}
