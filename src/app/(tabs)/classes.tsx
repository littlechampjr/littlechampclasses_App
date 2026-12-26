import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClassCard } from "@/components/ClassCard";
import { Chip, Icon, Message, Skeleton, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useClassStatuses, useDashboard, useWeek } from "@/lib/queries";
import { C } from "@/lib/theme";

export default function Classes() {
  const dashboard = useDashboard();
  const [pickedBatch, setPickedBatch] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | null>(null);

  const batchId = pickedBatch ?? dashboard.data?.selectedBatchId ?? null;
  const week = useWeek(batchId, weekOffset);
  const allDays = week.data?.days ?? [];
  const subjects = [...new Set(allDays.flatMap((d) => d.sessions.map((x) => x.subject)))];
  const pick = subject && subjects.includes(subject) ? subject : null;
  const days = pick ? allDays.map((d) => ({ ...d, sessions: d.sessions.filter((x) => x.subject === pick) })) : allDays;
  const statuses = useClassStatuses(allDays.flatMap((d) => d.sessions.map((s) => s.id)));
  const day =
    days.find((d) => d.ymd === pickedDay) ??
    days.find((d) => d.relativeLabel === "Today") ??
    days.find((d) => d.sessions.length > 0) ??
    days[0];

  const weekEmpty = days.every((d) => d.sessions.length === 0);

  const changeWeek = (by: number) => {
    setWeekOffset((w) => w + by);
    setPickedDay(null);
  };

  if (dashboard.isPending) {
    return (
      <SafeAreaView edges={["top"]} style={{ flex: 1, padding: 20, gap: 14 }}>
        <Skeleton height={30} width="50%" radius={8} />
        <Skeleton height={64} radius={14} />
        <Skeleton height={230} radius={20} />
        <Skeleton height={230} radius={20} />
      </SafeAreaView>
    );
  }
  if (dashboard.isError) {
    return (
      <Message icon="cloud-offline" title="Could not load your classes" text={errorText(dashboard.error)} action={{ label: "Try again", onPress: () => void dashboard.refetch() }} />
    );
  }
  if (!dashboard.data.hasPurchases) {
    return (
      <Message
        icon="videocam"
        title="No classes yet"
        text="Book a demo to join your first live class."
        action={{ label: "See programs", onPress: () => router.navigate("/") }}
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <View style={s.top}>
        <T v="title">My classes</T>
        {dashboard.data.enrollments.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {dashboard.data.enrollments.map((e) => (
              <Chip
                key={e.batchId}
                label={`${e.courseTitle} · ${e.batchCode}`}
                selected={e.batchId === batchId}
                onPress={() => {
                  setPickedBatch(e.batchId);
                  setPickedDay(null);
                }}
              />
            ))}
          </ScrollView>
        ) : (
          <T v="small">
            {dashboard.data.enrollments[0]?.courseTitle} · Batch {dashboard.data.enrollments[0]?.batchCode}
          </T>
        )}
        <View style={s.week}>
          <Pressable hitSlop={8} style={s.arrow} accessibilityRole="button" accessibilityLabel="Previous week" onPress={() => changeWeek(-1)}>
            <Icon name="chevron-back" size={20} color={C.brandDark} />
          </Pressable>
          <T v="strong">{week.data?.weekRangeLabel ?? " "}</T>
          <Pressable hitSlop={8} style={s.arrow} accessibilityRole="button" accessibilityLabel="Next week" onPress={() => changeWeek(1)}>
            <Icon name="chevron-forward" size={20} color={C.brandDark} />
          </Pressable>
        </View>
        {subjects.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
            <Chip label="All subjects" selected={pick === null} onPress={() => setSubject(null)} />
            {subjects.map((x) => (
              <Chip key={x} label={x} selected={pick === x} onPress={() => setSubject(pick === x ? null : x)} />
            ))}
          </ScrollView>
        ) : null}
        <View style={s.days}>
          {days.map((d) => {
            const selected = d.ymd === day?.ymd;
            return (
              <Pressable
                key={d.ymd}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${d.weekdayShort} ${d.dateLabel}, ${d.sessions.length} classes`}
                onPress={() => setPickedDay(d.ymd)}
                style={[s.day, selected && { backgroundColor: C.brand }]}
              >
                <T v="small" color={selected ? "#fff" : C.muted} style={{ fontSize: 12 }}>
                  {d.weekdayShort}
                </T>
                <T v="strong" color={selected ? "#fff" : C.ink}>
                  {Number(d.ymd.slice(-2))}
                </T>
                <View style={[s.dot, { backgroundColor: d.sessions.length === 0 ? "transparent" : selected ? "#fff" : C.brand }]} />
              </Pressable>
            );
          })}
        </View>
      </View>
      <ScrollView
        contentContainerStyle={s.list}
        refreshControl={
          <RefreshControl
            refreshing={week.isRefetching}
            onRefresh={() => {
              void week.refetch();
              void statuses.refetch();
            }}
            colors={[C.brand]}
            tintColor={C.brand}
          />
        }
      >
        {week.isPending ? (
          <View style={{ gap: 16 }}>
            <Skeleton height={230} radius={20} />
            <Skeleton height={230} radius={20} />
          </View>
        ) : week.isError ? (
          <Message icon="cloud-offline" title="Could not load this week" text={errorText(week.error)} action={{ label: "Try again", onPress: () => void week.refetch() }} />
        ) : day && day.sessions.length > 0 ? (
          day.sessions.map((x) => <ClassCard key={x.id} session={x} status={statuses.data?.[x.id]} />)
        ) : (
          <Message
            icon="sunny"
            title={pick ? `No ${pick} class on this day` : "No class on this day"}
            text={weekEmpty ? "No classes this week. Your next classes may be in the coming week." : "Days with a dot have a class."}
            action={weekEmpty && weekOffset >= 0 ? { label: "See next week", onPress: () => changeWeek(1) } : undefined}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  top: { padding: 20, paddingBottom: 12, gap: 12 },
  week: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  days: { flexDirection: "row", gap: 4 },
  day: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 14, gap: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 8, paddingHorizontal: 20 },
  list: { padding: 20, paddingTop: 4, gap: 16, flexGrow: 1 },
});
