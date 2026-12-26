import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, ErrorText, Icon, Loading, Message, T } from "@/components/ui";
import { ApiError, api, errorText, serverNow } from "@/lib/api";
import { C } from "@/lib/theme";
import type { Attempt } from "@/lib/types";

export default function AttemptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const showResult = useCallback(() => router.replace({ pathname: "/result/[id]", params: { id } }), [id]);
  const q = useQuery({
    queryKey: ["attempt", id],
    queryFn: () => api<Attempt | { finalized: true }>(`/api/tests/attempts/${id}`),
    staleTime: Infinity,
  });
  const finished = (q.data && "finalized" in q.data) || (q.error instanceof ApiError && q.error.status === 409);
  useEffect(() => {
    if (finished) showResult();
  }, [finished, showResult]);

  if (q.isPending || finished) return <Loading />;
  if (q.isError || "finalized" in q.data) {
    return <Message icon="alert-circle" title="Could not open this test" text={errorText(q.error)} action={{ label: "Go back", onPress: () => (router.canGoBack() ? router.back() : router.replace("/")) }} />;
  }
  return <Paper id={id} data={q.data} onDone={showResult} />;
}

function Paper({ id, data, onDone }: { id: string; data: Attempt; onDone: () => void }) {
  const endsAt = Date.parse(data.attempt.endsAt);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((endsAt - serverNow()) / 1000)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spent = useRef<Record<string, number>>({});
  const sending = useRef(false);
  const question = data.questions[index]!;

  const submit = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/tests/attempts/${id}/submit`, {
        body: {
          answers: data.questions.map((x) => ({
            questionId: x.id,
            selectedOptionId: answers[x.id] ?? null,
            timeSpentSec: spent.current[x.id] ?? 0,
          })),
        },
      });
      onDone();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) onDone();
      else setError(errorText(e));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }, [answers, data.questions, id, onDone]);

  useEffect(() => {
    const t = setInterval(() => {
      spent.current[question.id] = (spent.current[question.id] ?? 0) + 1;
      setLeft(Math.max(0, Math.ceil((endsAt - serverNow()) / 1000)));
    }, 1000);
    return () => clearInterval(t);
  }, [endsAt, question.id]);

  // Submits once when time runs out. If that fails, the button below sends it again.
  const autoSubmitted = useRef(false);
  useEffect(() => {
    if (left === 0 && !autoSubmitted.current) {
      autoSubmitted.current = true;
      void submit();
    }
  }, [left, submit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      Alert.alert("Leave the test?", "The timer keeps running and answers you have not submitted are lost.", [
        { text: "Stay", style: "cancel" },
        { text: "Leave", style: "destructive", onPress: () => (router.canGoBack() ? router.back() : router.replace("/")) },
      ]);
      return true;
    });
    return () => sub.remove();
  }, []);

  const unanswered = data.questions.length - Object.keys(answers).length;
  const confirm = () =>
    Alert.alert("Submit the test?", unanswered ? `${unanswered} question${unanswered > 1 ? "s are" : " is"} not answered yet.` : "You answered every question.", [
      { text: "Keep going", style: "cancel" },
      { text: "Submit", onPress: () => void submit() },
    ]);
  const last = index === data.questions.length - 1;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={s.top}>
        <T v="strong">
          Question {index + 1} of {data.questions.length}
        </T>
        <View style={[s.timer, left <= 60 && { backgroundColor: C.redSoft }]}>
          <Icon name="timer-outline" size={18} color={left <= 60 ? C.red : C.brandDark} />
          <T v="strong" color={left <= 60 ? C.red : C.brandDark}>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </T>
        </View>
      </View>
      <View style={s.progress}>
        {data.questions.map((x, i) => (
          <Pressable key={x.id} hitSlop={{ top: 14, bottom: 14 }} accessibilityRole="button" accessibilityLabel={`Go to question ${i + 1}`} style={[s.step, answers[x.id] ? { backgroundColor: "#FDBA74" } : null, i === index && { backgroundColor: C.brand }]} onPress={() => setIndex(i)} />
        ))}
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <T v="heading">{question.text}</T>
        <T v="small">
          {question.marks} mark{question.marks === 1 ? "" : "s"}
          {question.negativeMarks ? ` · ${question.negativeMarks} taken away for a wrong answer` : ""}
        </T>
        {question.options.map((o) => {
          const on = answers[question.id] === o.id;
          return (
            <Pressable
              key={o.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              disabled={left === 0}
              onPress={() => setAnswers((a) => ({ ...a, [question.id]: o.id }))}
              style={[s.option, on && { borderColor: C.brand, backgroundColor: C.brandSoft }]}
            >
              <Icon name={on ? "radio-button-on" : "radio-button-off"} size={22} color={on ? C.brand : C.muted} />
              <T style={{ flex: 1 }}>{o.text}</T>
            </Pressable>
          );
        })}
        <ErrorText>{error}</ErrorText>
      </ScrollView>
      <View style={s.bottom}>
        <Button title="Back" kind="outline" style={{ flex: 1 }} disabled={index === 0} onPress={() => setIndex(index - 1)} />
        {last || left === 0 ? (
          <Button title="Submit" style={{ flex: 2 }} busy={busy} onPress={left === 0 ? () => void submit() : confirm} />
        ) : (
          <Button title="Next" style={{ flex: 2 }} onPress={() => setIndex(index + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingVertical: 10 },
  timer: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: C.brandSoft, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6 },
  progress: { flexDirection: "row", gap: 4, paddingHorizontal: 20 },
  step: { flex: 1, height: 6, borderRadius: 3, backgroundColor: C.line },
  option: { flexDirection: "row", gap: 12, alignItems: "center", minHeight: 56, borderRadius: 16, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 16, paddingVertical: 10 },
  bottom: { flexDirection: "row", gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
});
