import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, Icon, Loading, Message, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { C } from "@/lib/theme";
import type { TestResult, TestReview } from "@/lib/types";

export default function Result() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const q = useQuery({
    queryKey: ["result", id],
    queryFn: async () => {
      const [result, review] = await Promise.all([
        api<TestResult>(`/api/tests/attempts/${id}/result`),
        api<TestReview>(`/api/tests/attempts/${id}/review`),
      ]);
      return { ...result, questions: review.questions };
    },
  });
  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: ["progress"] });
    void queryClient.invalidateQueries({ queryKey: ["fun-zone"] });
    void queryClient.invalidateQueries({ queryKey: ["streak"] });
    void queryClient.invalidateQueries({ queryKey: ["tests"] });
  }, [queryClient]);
  if (q.isPending) return <Loading />;
  if (q.isError) {
    return <Message icon="alert-circle" title="Could not load your result" text={errorText(q.error)} action={{ label: "Try again", onPress: () => void q.refetch() }} />;
  }
  const { summary, questions, test } = q.data;
  const share = summary.maxScore ? summary.totalScore / summary.maxScore : 0;
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Card style={{ alignItems: "center", gap: 6, backgroundColor: C.brandSoft, borderColor: "#FBD5B5" }}>
        <Icon name={share >= 0.6 ? "trophy" : "ribbon"} size={48} color={share >= 0.6 ? C.gold : C.brand} />
        <T v="heading" style={{ textAlign: "center" }}>
          {share >= 0.8 ? "Superstar!" : share >= 0.6 ? "Well done!" : "Good try! Practise and come back"}
        </T>
        <T v="title">
          {summary.totalScore} / {summary.maxScore}
        </T>
        <T v="small">{test.title}</T>
      </Card>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Figure label="Right" value={summary.correct} color={C.green} />
        <Figure label="Wrong" value={summary.incorrect} color={C.red} />
        <Figure label="Skipped" value={summary.skipped} color={C.muted} />
      </View>
      <T v="heading">Answers</T>
      {questions.map((x, i) => (
        <Card key={x.id} style={{ gap: 10 }}>
          <T v="strong">
            {i + 1}. {x.text}
          </T>
          {x.options.map((o) => {
            const right = o.id === x.correctOptionId;
            const wrong = o.id === x.selectedOptionId && !right;
            return (
              <View key={o.id} style={[s.option, right && { backgroundColor: C.greenSoft }, wrong && { backgroundColor: C.redSoft }]}>
                <Icon
                  name={right ? "checkmark-circle" : wrong ? "close-circle" : "ellipse-outline"}
                  size={20}
                  color={right ? C.green : wrong ? C.red : C.muted}
                  accessibilityLabel={right ? "Correct answer" : wrong ? "Your answer" : undefined}
                />
                <T style={{ flex: 1 }}>{o.text}</T>
              </View>
            );
          })}
          {x.status === "skipped" ? <T v="small">You skipped this question</T> : null}
          {x.explanation ? <T v="small">{x.explanation}</T> : null}
        </Card>
      ))}
      <Button title="Done" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} />
    </ScrollView>
  );
}

function Figure({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <Card style={{ flex: 1, alignItems: "center" }}>
      <T v="title" color={color}>
        {value}
      </T>
      <T v="small">{label}</T>
    </Card>
  );
}

const s = StyleSheet.create({
  option: { flexDirection: "row", gap: 10, alignItems: "center", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
});
