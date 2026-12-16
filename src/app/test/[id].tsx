import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, View } from "react-native";
import { Button, Card, ErrorText, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { C } from "@/lib/theme";
import type { Attempt, TestDetail } from "@/lib/types";

export default function TestIntro() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const test = useQuery({ queryKey: ["test", id], queryFn: async () => (await api<{ test: TestDetail }>(`/api/tests/${id}`)).test });
  const start = useMutation({
    mutationFn: () => api<Attempt>(`/api/tests/${id}/attempts`, { method: "POST" }),
    onSuccess: (a) => {
      queryClient.setQueryData(["attempt", a.attempt.id], a);
      router.replace({ pathname: "/attempt/[id]", params: { id: a.attempt.id } });
    },
  });
  if (test.isPending) return <Loading />;
  if (test.isError) {
    return <Message icon="alert-circle" title="Could not open this test" text={errorText(test.error)} action={{ label: "Try again", onPress: () => void test.refetch() }} />;
  }
  const t = test.data;
  const instructions = [t.generalInstructions, t.testInstructions].filter(Boolean).join("\n\n");
  return (
    <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
      <T v="title">{t.title}</T>
      <Card style={{ gap: 12 }}>
        <Fact icon="help-circle" text={`${t.questionCount} questions`} />
        <Fact icon="time" text={`${t.durationMins} minutes`} />
        <Fact icon="trophy" text={`${t.totalMarks} marks`} />
      </Card>
      {instructions ? (
        <Card style={{ gap: 8 }}>
          <T v="heading">Before you start</T>
          <T>{instructions}</T>
        </Card>
      ) : null}
      <ErrorText>{start.isError ? errorText(start.error) : null}</ErrorText>
      <Button title="Start test" icon="play" busy={start.isPending} onPress={() => start.mutate()} />
    </ScrollView>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <Icon name={icon} size={20} color={C.brand} />
      <T v="strong">{text}</T>
    </View>
  );
}
