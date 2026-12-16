import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Alert, Linking, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Button, Card, ErrorText, Loading, Message, T } from "@/components/ui";
import { api, errorText, serverNow } from "@/lib/api";
import { useMeetings } from "@/lib/queries";
import { C } from "@/lib/theme";
import type { Meeting } from "@/lib/types";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export default function Meetings() {
  const meetings = useMeetings();
  const queryClient = useQueryClient();
  const change = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "book" | "cancel" }) => api(`/api/support/meetings/${id}/${action}`, { method: "POST" }),
    // Also after a failure: the slot was probably taken by someone else.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["meetings"] }),
  });

  if (meetings.isPending) return <Loading />;
  if (meetings.isError) {
    return (
      <Message icon="cloud-offline" title="Could not load meeting times" text={errorText(meetings.error)} action={{ label: "Try again", onPress: () => void meetings.refetch() }} />
    );
  }
  const now = serverNow();
  const mine = meetings.data.filter((m) => m.mine && Date.parse(m.startsAt) + m.durationMinutes * 60_000 > now);
  // One booking per program at a time, so its other slots are of no use until this one is cancelled.
  const booked = new Set(mine.filter((m) => Date.parse(m.startsAt) > now).map((m) => m.batchId));
  const free = meetings.data.filter((m) => !m.mine && !booked.has(m.batchId));
  const days = [...new Set(free.map((m) => day(m.startsAt)))];

  const confirm = (m: Meeting, action: "book" | "cancel") =>
    Alert.alert(action === "book" ? "Book this time?" : "Cancel this meeting?", `${day(m.startsAt)}, ${time(m.startsAt)} with ${m.teacherName}`, [
      { text: "Go back", style: "cancel" },
      { text: action === "book" ? "Book" : "Cancel meeting", onPress: () => change.mutate({ id: m.id, action }) },
    ]);

  return (
    <ScrollView
      contentContainerStyle={s.page}
      refreshControl={<RefreshControl refreshing={meetings.isRefetching} onRefresh={() => void meetings.refetch()} colors={[C.brand]} tintColor={C.brand} />}
    >
      <ErrorText>{change.isError ? errorText(change.error) : null}</ErrorText>
      {mine.map((m) => (
        <Card key={m.id} style={s.mine}>
          <T v="small" color={C.green}>
            Your meeting
          </T>
          <T v="heading">
            {day(m.startsAt)}, {time(m.startsAt)}
          </T>
          <T v="small">
            {m.teacherName} · {m.durationMinutes} minutes
          </T>
          <View style={s.row}>
            <Button title="Join" icon="videocam" style={{ flex: 1 }} onPress={() => void Linking.openURL(m.meetUrl)} />
            {booked.has(m.batchId) ? <Button title="Cancel" kind="outline" style={{ flex: 1 }} onPress={() => confirm(m, "cancel")} /> : null}
          </View>
        </Card>
      ))}
      {booked.size > 0 ? <T v="small">To change the time, cancel your meeting first.</T> : null}
      {free.length > 0 ? (
        <>
          <T v="heading">Choose a time to meet the teacher</T>
          {days.map((d) => (
            <View key={d} style={{ gap: 10 }}>
              <T v="strong">{d}</T>
              {free
                .filter((m) => day(m.startsAt) === d)
                .map((m) => (
                  <Card key={m.id} style={s.slot}>
                    <View style={{ flex: 1 }}>
                      <T v="strong">{time(m.startsAt)}</T>
                      <T v="small">
                        {m.teacherName} · {m.durationMinutes} minutes
                      </T>
                    </View>
                    <Button title="Book" kind="outline" disabled={change.isPending} onPress={() => confirm(m, "book")} />
                  </Card>
                ))}
            </View>
          ))}
        </>
      ) : mine.length === 0 ? (
        <Message icon="people" title="No meeting times yet" text="Times to meet the teacher will show here when they open." />
      ) : null}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  mine: { gap: 6, backgroundColor: C.greenSoft, borderColor: "#BFE5CB" },
  row: { flexDirection: "row", gap: 12, marginTop: 8 },
  slot: { flexDirection: "row", alignItems: "center", gap: 12 },
});
