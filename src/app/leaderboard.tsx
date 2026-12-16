import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Card, Chip, Loading, Message, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useDashboard, useLeaderboard } from "@/lib/queries";
import { C } from "@/lib/theme";
import type { Leaderboard } from "@/lib/types";

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardScreen() {
  const dashboard = useDashboard();
  const [picked, setPicked] = useState<string | null>(null);
  const [days, setDays] = useState<7 | 30>(7);
  const enrollments = dashboard.data?.enrollments ?? [];
  const batchId = picked ?? dashboard.data?.selectedBatchId ?? enrollments[0]?.batchId ?? null;
  const board = useLeaderboard(batchId, days);

  if (dashboard.isSuccess && !batchId) return <Message icon="trophy" title="No leaderboard yet" text="Join a program to see how your batch is doing." />;
  if (dashboard.isError || board.isError) {
    return (
      <Message
        icon="cloud-offline"
        title="Could not load the leaderboard"
        text={errorText(dashboard.error ?? board.error)}
        action={{ label: "Try again", onPress: () => void (dashboard.isError ? dashboard : board).refetch() }}
      />
    );
  }
  if (!board.data) return <Loading />;
  const { top, me } = board.data;

  return (
    <ScrollView
      contentContainerStyle={s.page}
      refreshControl={<RefreshControl refreshing={board.isRefetching} onRefresh={() => void board.refetch()} colors={[C.brand]} tintColor={C.brand} />}
    >
      {enrollments.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
          {enrollments.map((e) => (
            <Chip key={e.batchId} label={e.courseTitle} selected={e.batchId === batchId} onPress={() => setPicked(e.batchId)} />
          ))}
        </ScrollView>
      ) : null}
      <View style={s.row}>
        <Chip label="This week" selected={days === 7} onPress={() => setDays(7)} />
        <Chip label="30 days" selected={days === 30} onPress={() => setDays(30)} />
      </View>
      {top.length === 0 ? (
        <Message icon="trophy" title="No ranks yet" text="Answer quiz questions in live classes to get on the board." />
      ) : (
        <>
          <Card style={{ paddingVertical: 4 }}>
            {top.map((r, i) => (
              <Row key={r.userId} r={r} mine={r.userId === me?.userId} last={i === top.length - 1} />
            ))}
          </Card>
          {me && me.rank > top.length ? (
            <Card style={{ paddingVertical: 4 }}>
              <Row r={me} mine last />
            </Card>
          ) : null}
          <T v="small" style={{ textAlign: "center" }}>
            Ranks come from quiz answers in live classes. The quicker child wins a tie.
          </T>
        </>
      )}
    </ScrollView>
  );
}

function Row({ r, mine, last }: { r: Leaderboard["top"][number]; mine: boolean; last: boolean }) {
  return (
    <View style={[s.rank, !last && { borderBottomWidth: 1, borderBottomColor: C.line }]}>
      <T v="heading" style={{ width: 36, textAlign: "center" }}>
        {MEDALS[r.rank - 1] ?? r.rank}
      </T>
      <T v="strong" style={{ flex: 1 }} color={mine ? C.brandDark : C.ink} numberOfLines={1}>
        {r.name}
        {mine ? " (you)" : ""}
      </T>
      <T v="small">
        {r.correct} of {r.attempted} right
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 8, paddingHorizontal: 20 },
  row: { flexDirection: "row", gap: 8 },
  rank: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52 },
});
