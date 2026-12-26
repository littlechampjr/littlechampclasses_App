import { router } from "expo-router";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Card, Chip, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { ApiError, errorText } from "@/lib/api";
import { useReportCard } from "@/lib/queries";
import { C } from "@/lib/theme";
import type { ReportCard } from "@/lib/types";

export default function ReportCardScreen() {
  const [batchId, setBatchId] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const card = useReportCard(batchId, weekOffset);

  if (card.isPending) return <Loading />;
  if (card.isError && !card.data) {
    // 404 means no program yet: offer programs, not a retry that can only fail again.
    const noProgram = card.error instanceof ApiError && card.error.status === 404;
    return (
      <Message
        icon="document-text"
        title="No report card yet"
        text={errorText(card.error)}
        action={noProgram ? { label: "See programs", onPress: () => router.navigate("/") } : { label: "Try again", onPress: () => void card.refetch() }}
      />
    );
  }
  const r = card.data!;
  return (
    <ScrollView
      contentContainerStyle={s.page}
      refreshControl={<RefreshControl refreshing={card.isRefetching} onRefresh={() => void card.refetch()} colors={[C.brand]} tintColor={C.brand} />}
    >
      {r.batches.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
          {r.batches.map((b) => (
            <Chip key={b.batchId} label={b.label} selected={b.batchId === r.batch.batchId} onPress={() => setBatchId(b.batchId)} />
          ))}
        </ScrollView>
      ) : (
        <T v="small">{r.batch.label}</T>
      )}

      <View style={s.week}>
        <Arrow icon="chevron-back" label="Previous week" disabled={!r.canGoBack} onPress={() => setWeekOffset((w) => w - 1)} />
        <View style={{ alignItems: "center" }}>
          <T v="strong">{r.weekLabel}</T>
          <T v="small">{weekOffset === 0 ? "This week" : weekOffset === -1 ? "Last week" : `${-weekOffset} weeks ago`}</T>
        </View>
        <Arrow icon="chevron-forward" label="Next week" disabled={weekOffset >= 0} onPress={() => setWeekOffset((w) => w + 1)} />
      </View>

      <Summary r={r} />

      <Area title="Class quizzes" icon="bulb" color="#2563EB" soft="#EAF1FE">
        {r.quizzes.asked === 0 ? (
          <T v="small">No quiz questions were asked in class this week.</T>
        ) : (
          <>
            <Big value={`${r.quizzes.correct}/${r.quizzes.answered}`} label={`answered right · ${r.quizzes.asked} asked in class`} />
            <Compare label="Accuracy" mine={r.quizzes.accuracyPct} batch={r.quizzes.classAccuracyPct} color="#2563EB" />
            <Details
              rows={r.quizzes.bySubject.filter((x) => x.asked > 0).map((x) => ({ label: x.subject, value: `${x.correct}/${x.answered} right`, pct: x.accuracyPct }))}
              color="#2563EB"
            />
          </>
        )}
      </Area>

      <Area title="Learning time" icon="hourglass" color="#DB2777" soft="#FDECF4">
        <Big value={`${r.learningTime.avgMinutesPerDay} min`} label="a day on average" />
        <Bars days={r.learningTime.byDay} goal={r.learningTime.goalMinutes} />
        <T v="small">
          Reached the {r.learningTime.goalMinutes}-minute daily goal on {r.learningTime.goalDays} {r.learningTime.goalDays === 1 ? "day" : "days"} ·{" "}
          {r.learningTime.totalMinutes} min this week
        </T>
      </Area>

      <Area title="Attendance" icon="videocam" color="#7C3AED" soft="#F1EAFE">
        {r.attendance.held === 0 ? (
          <T v="small">No live classes were held this week.</T>
        ) : (
          <>
            <Big value={`${r.attendance.attended} of ${r.attendance.held}`} label="live classes attended" />
            <Compare label="Present" mine={r.attendance.presentPct} batch={r.attendance.classPresentPct} color="#7C3AED" />
            <Details
              rows={r.attendance.bySubject.map((x) => ({ label: x.subject, value: `${x.attended} of ${x.held}`, pct: x.presentPct }))}
              color="#7C3AED"
            />
          </>
        )}
      </Area>

      <Area title="Taking part in class" icon="hand-left" color="#B45309" soft="#FEF4E2">
        <View style={s.chips}>
          <Fact icon="chatbubbles" value={r.engagement.chatMessages} label="messages in class chat" />
          <Fact icon="hand-left" value={r.engagement.handsRaised} label="times raised hand" />
          <Fact icon="mic" value={r.engagement.cameOnStage} label="times spoke on stage" />
        </View>
        <T v="small">{engagementTip(r)}</T>
      </Area>
    </ScrollView>
  );
}

function engagementTip(r: ReportCard) {
  if (r.attendance.attended === 0) return "Join a live class to start taking part.";
  if (r.engagement.cameOnStage > 0) return "Wonderful! Speaking in class builds confidence.";
  if (r.engagement.handsRaised > 0) return "Great job raising your hand. Keep asking questions!";
  if (r.engagement.chatMessages > 0) return "Nice chatting in class. Try raising your hand next time!";
  return "Try answering in the chat or raising your hand in the next class.";
}

/** One line a parent can read at a glance. */
function Summary({ r }: { r: ReportCard }) {
  const points = [
    r.attendance.held > 0 ? `${r.attendance.presentPct}% classes attended` : null,
    r.quizzes.answered > 0 ? `${r.quizzes.accuracyPct}% quiz answers right` : null,
    `${r.learningTime.totalMinutes} min of learning`,
    r.testsTaken > 0 ? `${r.testsTaken} ${r.testsTaken === 1 ? "test" : "tests"} taken` : null,
  ].filter(Boolean);
  return (
    <Card style={{ backgroundColor: C.brandSoft, borderColor: "#FBD5B5", gap: 6 }}>
      <T v="strong">This week at a glance</T>
      <T v="small" color={C.ink}>
        {points.join(" · ")}
      </T>
    </Card>
  );
}

function Arrow({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.arrow, disabled && { opacity: 0.35 }]}
    >
      <Icon name={icon} size={20} color={C.brandDark} />
    </Pressable>
  );
}

function Area({ title, icon, color, soft, children }: { title: string; icon: IconName; color: string; soft: string; children: React.ReactNode }) {
  return (
    <Card style={{ padding: 0, overflow: "hidden", borderColor: soft }}>
      <View style={[s.areaHead, { backgroundColor: soft }]}>
        <Icon name={icon} size={20} color={color} />
        <T v="heading" color={color}>
          {title}
        </T>
      </View>
      <View style={{ padding: 16, gap: 14 }}>{children}</View>
    </Card>
  );
}

function Big({ value, label }: { value: string; label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
      <T v="title">{value}</T>
      <T v="small">{label}</T>
    </View>
  );
}

function Meter({ pct, color }: { pct: number; color: string }) {
  return (
    <View style={s.track}>
      <View style={[s.fill, { width: `${Math.min(100, Math.max(pct, 2))}%`, backgroundColor: color }]} />
    </View>
  );
}

function Compare({ label, mine, batch, color }: { label: string; mine: number; batch: number; color: string }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={s.compareRow}>
        <T v="strong" style={{ width: 92 }}>
          {label}
        </T>
        <View style={{ flex: 1 }}>
          <Meter pct={mine} color={color} />
        </View>
        <T v="strong" style={s.pct}>
          {mine}%
        </T>
      </View>
      <View style={s.compareRow}>
        <T v="small" style={{ width: 92 }}>
          Class average
        </T>
        <View style={{ flex: 1 }}>
          <Meter pct={batch} color="#C9C6D6" />
        </View>
        <T v="small" style={s.pct}>
          {batch}%
        </T>
      </View>
    </View>
  );
}

function Details({ rows, color }: { rows: { label: string; value: string; pct: number }[]; color: string }) {
  const [open, setOpen] = useState(false);
  if (rows.length === 0) return null;
  return (
    <View style={{ gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.detailsToggle}>
        <T v="strong" color={C.brandDark}>
          Subject-wise
        </T>
        <Icon name={open ? "chevron-up" : "chevron-down"} size={18} color={C.brandDark} />
      </Pressable>
      {open
        ? rows.map((row) => (
            <View key={row.label} style={{ gap: 4 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <T v="strong" style={{ fontSize: 14 }}>
                  {row.label}
                </T>
                <T v="small">{row.value}</T>
              </View>
              <Meter pct={row.pct} color={color} />
            </View>
          ))
        : null}
    </View>
  );
}

function Bars({ days, goal }: { days: ReportCard["learningTime"]["byDay"]; goal: number }) {
  const top = Math.max(goal * 1.5, ...days.map((d) => d.minutes), 1);
  return (
    <View style={s.bars} accessibilityLabel={days.map((d) => `${d.weekdayShort} ${d.minutes} minutes`).join(", ")}>
      <View style={[s.goalLine, { bottom: 20 + (goal / top) * 100 }]}>
        <T v="small" color="#DB2777" style={s.goalLabel}>
          Goal {goal} min
        </T>
      </View>
      {days.map((d) => (
        <View key={d.ymd} style={s.barCol}>
          <T v="small" style={{ fontSize: 10 }}>
            {d.minutes || ""}
          </T>
          <View style={[s.bar, { height: Math.max(4, (d.minutes / top) * 100), backgroundColor: d.minutes >= goal ? "#DB2777" : "#F5B4D2" }]} />
          <T v="small" style={{ fontSize: 11 }}>
            {d.weekdayShort.charAt(0)}
          </T>
        </View>
      ))}
    </View>
  );
}

function Fact({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  return (
    <View style={s.fact}>
      <Icon name={icon} size={20} color="#B45309" />
      <T v="heading">{value}</T>
      <T v="small" style={{ textAlign: "center", fontSize: 12 }}>
        {label}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 8, paddingHorizontal: 20 },
  week: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  areaHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  track: { height: 10, borderRadius: 5, backgroundColor: "#F1EFF5", overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
  compareRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  pct: { width: 44, textAlign: "right" },
  detailsToggle: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", minHeight: 32 },
  bars: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", height: 140, paddingTop: 10 },
  barCol: { alignItems: "center", gap: 4, flex: 1 },
  bar: { width: 18, borderRadius: 6 },
  goalLine: { position: "absolute", left: 0, right: 0, borderTopWidth: 1, borderStyle: "dashed", borderColor: "#DB2777" },
  goalLabel: { position: "absolute", right: 0, top: -17, fontSize: 10 },
  chips: { flexDirection: "row", gap: 10 },
  fact: { flex: 1, alignItems: "center", gap: 2, backgroundColor: "#FEF4E2", borderRadius: 14, padding: 10 },
});
