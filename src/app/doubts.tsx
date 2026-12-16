import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Button, Card, Chip, ErrorText, Loading, Message, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { useDashboard, useDoubts } from "@/lib/queries";
import { C, F, subjectStyle } from "@/lib/theme";

const SUBJECTS = ["Maths", "English", "Science", "Social Studies", "Other"];
const when = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function Doubts() {
  const dashboard = useDashboard();
  const doubts = useDoubts();
  const queryClient = useQueryClient();
  const [pickedBatch, setPickedBatch] = useState<string | null>(null);
  const [subject, setSubject] = useState(SUBJECTS[0]!);
  const [text, setText] = useState("");
  const enrollments = dashboard.data?.enrollments ?? [];
  const batchId = pickedBatch ?? dashboard.data?.selectedBatchId ?? enrollments[0]?.batchId;

  const ask = useMutation({
    mutationFn: () => api("/api/support/doubts", { body: { batchId, subject, text: text.trim() } }),
    onSuccess: () => {
      setText("");
      Keyboard.dismiss();
      return queryClient.invalidateQueries({ queryKey: ["doubts"] });
    },
  });

  if (dashboard.isPending || doubts.isPending) return <Loading />;
  if (dashboard.isError || doubts.isError) {
    return (
      <Message
        icon="cloud-offline"
        title="Could not load your questions"
        text={errorText(dashboard.error ?? doubts.error)}
        action={{
          label: "Try again",
          onPress: () => {
            void dashboard.refetch();
            void doubts.refetch();
          },
        }}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={doubts.isRefetching} onRefresh={() => void doubts.refetch()} colors={[C.brand]} tintColor={C.brand} />}
      >
        {batchId ? (
          <Card style={{ gap: 12 }}>
            <T v="heading">What are you stuck on?</T>
            {enrollments.length > 1 ? (
              <View style={s.chips}>
                {enrollments.map((e) => (
                  <Chip key={e.batchId} label={e.courseTitle} selected={e.batchId === batchId} onPress={() => setPickedBatch(e.batchId)} />
                ))}
              </View>
            ) : null}
            <View style={s.chips}>
              {SUBJECTS.map((x) => (
                <Chip key={x} label={x} selected={x === subject} onPress={() => setSubject(x)} />
              ))}
            </View>
            <TextInput
              style={s.input}
              multiline
              maxLength={1000}
              value={text}
              onChangeText={setText}
              placeholder="Type your question"
              placeholderTextColor={C.muted}
              accessibilityLabel="Your question"
            />
            <ErrorText>{ask.isError ? errorText(ask.error) : null}</ErrorText>
            <Button title="Ask my teacher" icon="send" busy={ask.isPending} disabled={text.trim().length < 3} onPress={() => ask.mutate()} />
          </Card>
        ) : (
          <Card style={{ gap: 12 }}>
            <T v="heading">Join a program to ask doubts</T>
            <Button title="See programs" kind="outline" onPress={() => router.navigate("/")} />
          </Card>
        )}

        {doubts.data.length > 0 ? <T v="heading">Your questions</T> : null}
        {doubts.data.map((d) => (
          <Card key={d.id} style={{ gap: 8 }}>
            <View style={s.row}>
              <T v="small" color={subjectStyle(d.subject).colors[1]}>
                {d.subject}
              </T>
              <T v="small">{when(d.askedAt)}</T>
            </View>
            <T v="strong">{d.text}</T>
            {d.answer ? (
              <View style={s.answer}>
                <T v="small" color={C.green}>
                  {d.answeredBy}
                </T>
                <T>{d.answer}</T>
              </View>
            ) : (
              <T v="small">Waiting for your teacher</T>
            )}
          </Card>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  answer: { backgroundColor: C.greenSoft, borderRadius: 14, padding: 12, gap: 2 },
  input: {
    minHeight: 100,
    textAlignVertical: "top",
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 14,
    padding: 14,
    fontFamily: F.semi,
    fontSize: 16,
    color: C.ink,
  },
});
