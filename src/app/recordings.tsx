import { LinearGradient } from "expo-linear-gradient";
import { openBrowserAsync } from "expo-web-browser";
import { memo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Card, Chip, Icon, Loading, Message, Skeleton, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useRecordings } from "@/lib/queries";
import { C, N, subjectStyle } from "@/lib/theme";
import type { Recording } from "@/lib/types";
import { openVideo } from "@/lib/video";

export default function RecordingsScreen() {
  const [subject, setSubject] = useState<string | null>(null);
  const list = useRecordings(subject);

  if (list.isPending) {
    return (
      <View style={[s.list, { flexGrow: 0 }]}>
        <Skeleton height={130} radius={22} />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} height={92} radius={20} />
        ))}
      </View>
    );
  }
  if (list.isError) {
    return <Message icon="cloud-offline" title="Could not load class videos" text={errorText(list.error)} action={{ label: "Try again", onPress: () => void list.refetch() }} />;
  }
  const subjects = list.data.pages[0]?.subjects ?? [];
  const classes = list.data.pages.flatMap((p) => p.classes);

  return (
    <FlatList
      data={classes}
      keyExtractor={(c) => c.id}
      contentContainerStyle={s.list}
      onRefresh={() => void list.refetch()}
      refreshing={list.isRefetching && !list.isFetchingNextPage}
      onEndReached={() => void (list.hasNextPage && !list.isFetchingNextPage && list.fetchNextPage())}
      onEndReachedThreshold={0.5}
      ListHeaderComponent={
        <View style={{ gap: 14 }}>
          <LinearGradient colors={N.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
            <LinearGradient
              colors={["rgba(249,115,22,0)", "rgba(249,115,22,0.22)"]}
              start={{ x: 0.35, y: 0.65 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
            <View style={s.heroIcon}>
              <Icon name="play" size={22} color="#fff" style={{ marginLeft: 2 }} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="heading" color="#fff">
                Watch any class again
              </T>
              <T v="small" color={N.muted}>
                {classes.length
                  ? `${classes.length}${list.hasNextPage ? "+" : ""} ${classes.length === 1 && !list.hasNextPage ? "class" : "classes"} with recordings and notes`
                  : "Recordings and notes from your live classes"}
              </T>
            </View>
          </LinearGradient>
          {subjects.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              <Chip label="All" selected={subject === null} onPress={() => setSubject(null)} />
              {subjects.map((x) => (
                <Chip key={x} label={x} selected={subject === x} onPress={() => setSubject(x)} />
              ))}
            </ScrollView>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        <Message icon="play-circle" title="No class videos yet" text="After each live class, its recording and notes show up here." />
      }
      ListFooterComponent={list.isFetchingNextPage ? <Loading /> : undefined}
      renderItem={renderItem}
      initialNumToRender={6}
      windowSize={7}
      removeClippedSubviews
    />
  );
}

const renderItem = ({ item }: { item: Recording }) => <RecordingCard item={item} />;

const RecordingCard = memo(function RecordingCard({ item }: { item: Recording }) {
  const { colors, icon } = subjectStyle(item.subject);
  const play = () => openVideo({ title: item.title, url: item.recordingUrl, subtitle: `${item.subject} · ${item.dayLabel}` });
  return (
    <Card style={{ padding: 0, overflow: "hidden" }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.recordingUrl ? `Watch ${item.title}` : item.title}
        disabled={!item.recordingUrl}
        onPress={play}
        style={({ pressed }) => [s.top, pressed && { opacity: 0.9 }]}
      >
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.thumb}>
          <Icon name={icon} size={56} color="rgba(255,255,255,0.2)" style={{ position: "absolute", right: -6, bottom: -6 }} />
          {item.recordingUrl ? (
            <View style={s.play}>
              <Icon name="play" size={18} color={C.brandDark} style={{ marginLeft: 2 }} />
            </View>
          ) : (
            <Icon name="document-text" size={26} color="#fff" />
          )}
        </LinearGradient>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="small" color={colors[1]} style={{ fontSize: 12 }}>
            {item.subject.toUpperCase()}
          </T>
          <T v="strong" numberOfLines={2}>
            {item.title}
          </T>
          <T v="small" numberOfLines={1}>
            {item.dayLabel}
            {item.teacherName ? ` · ${item.teacherName}` : ""}
          </T>
        </View>
      </Pressable>
      {item.attachments.map((a) => (
        <Pressable key={a.url} accessibilityRole="link" style={s.attachment} onPress={() => void openBrowserAsync(a.url)}>
          <Icon name="document-attach" size={18} color={C.sky} />
          <T v="strong" numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>
            {a.title || "Class notes"}
          </T>
          <Icon name="chevron-forward" size={16} color={C.muted} />
        </Pressable>
      ))}
    </Card>
  );
});

const s = StyleSheet.create({
  list: { padding: 20, gap: 14, flexGrow: 1 },
  hero: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 22, padding: 18, overflow: "hidden" },
  heroIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  bleed: { marginHorizontal: -20, marginBottom: 2, flexGrow: 0 },
  bleedContent: { gap: 8, paddingHorizontal: 20 },
  top: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12 },
  thumb: { width: 104, height: 68, borderRadius: 12, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  play: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" },
  attachment: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.line },
});
