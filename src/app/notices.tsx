import { useEffect } from "react";
import { FlatList, StyleSheet } from "react-native";
import { Card, Loading, Message, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useMarkNoticesSeen, useNotices } from "@/lib/queries";
import { C } from "@/lib/theme";

export default function Notices() {
  const notices = useNotices();
  const markSeen = useMarkNoticesSeen();
  const latest = notices.data?.notices[0]?.at;
  useEffect(() => {
    if (latest) void markSeen(latest);
  }, [latest, markSeen]);

  if (notices.isPending) return <Loading />;
  if (notices.isError) {
    return (
      <Message icon="cloud-offline" title="Could not load notices" text={errorText(notices.error)} action={{ label: "Try again", onPress: () => void notices.refetch() }} />
    );
  }
  return (
    <FlatList
      contentContainerStyle={s.page}
      data={notices.data.notices}
      keyExtractor={(n) => n.id}
      refreshing={notices.isRefetching}
      onRefresh={() => void notices.refetch()}
      ListEmptyComponent={<Message icon="notifications" title="No notices" text="News about your classes will show here." />}
      renderItem={({ item }) => (
        <Card style={{ gap: 4 }}>
          <T v="strong">{item.title}</T>
          <T>{item.body}</T>
          <T v="small" color={C.muted}>
            {new Date(item.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
          </T>
        </Card>
      )}
    />
  );
}

const s = StyleSheet.create({ page: { padding: 20, gap: 12, flexGrow: 1 } });
