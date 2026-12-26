import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Card, Chip, Icon, Loading, Message, Skeleton, T, type IconName } from "@/components/ui";
import { errorText, serverNow } from "@/lib/api";
import { useDashboard, useProgram } from "@/lib/queries";
import { C, subjectStyle } from "@/lib/theme";
import type { Program } from "@/lib/types";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function Study() {
  const dashboard = useDashboard();
  const [picked, setPicked] = useState<string | null>(null);
  const enrollments = dashboard.data?.enrollments ?? [];
  const enrollmentId = picked ?? enrollments.find((e) => e.batchId === dashboard.data?.selectedBatchId)?.enrollmentId ?? null;
  const program = useProgram(enrollmentId);

  if (dashboard.isPending) {
    return (
      <View style={{ flex: 1, padding: 20, paddingTop: 72, gap: 14 }}>
        <Skeleton height={30} width="40%" radius={8} />
        <Skeleton height={44} radius={14} />
        <Skeleton height={140} radius={20} />
        <Skeleton height={140} radius={20} />
      </View>
    );
  }
  if (dashboard.isError) {
    return (
      <Message icon="cloud-offline" title="Could not load your programs" text={errorText(dashboard.error)} action={{ label: "Try again", onPress: () => void dashboard.refetch() }} />
    );
  }
  if (!enrollmentId) {
    return (
      <Message
        icon="book"
        title="Your study room is empty"
        text="Join a program to get its videos, notes and homework here."
        action={{ label: "See programs", onPress: () => router.navigate("/") }}
      />
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.page}
        refreshControl={<RefreshControl refreshing={program.isRefetching} onRefresh={() => void program.refetch()} colors={[C.brand]} tintColor={C.brand} />}
      >
        <T v="title">Study room</T>
        {enrollments.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
            {enrollments.map((e) => (
              <Chip key={e.enrollmentId} label={e.courseTitle} selected={e.enrollmentId === enrollmentId} onPress={() => setPicked(e.enrollmentId)} />
            ))}
          </ScrollView>
        ) : (
          <T v="small">{enrollments[0]?.courseTitle}</T>
        )}
        <View style={s.quick}>
          <Quick icon="play-circle" color={C.green} label="Class videos" to="/recordings" />
          <Quick icon="document-text" color={C.brand} label="Tests" to="/tests" />
          <Quick icon="ribbon" color="#7C3AED" label="Report card" to="/report-card" />
          <Quick icon="trophy" color={C.gold} label="Leaderboard" to="/leaderboard" />
        </View>
        {program.isPending ? (
          <Loading />
        ) : program.isError ? (
          <Message icon="cloud-offline" title="Could not open this program" text={errorText(program.error)} action={{ label: "Try again", onPress: () => void program.refetch() }} />
        ) : (
          <ProgramContent key={enrollmentId} enrollmentId={enrollmentId} program={program.data} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ProgramContent({ enrollmentId, program }: { enrollmentId: string; program: Program }) {
  const { subjects } = program.studyRoom;
  const [subjectKey, setSubjectKey] = useState(subjects[0]?.key);
  const subject = subjects.find((x) => x.key === subjectKey) ?? subjects[0];

  return (
    <>
      <View style={s.section}>
        <T v="heading">Chapters</T>
        {subject ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              {subjects.map((x) => (
                <Chip key={x.key} label={x.label} selected={x.key === subject.key} onPress={() => setSubjectKey(x.key)} />
              ))}
            </ScrollView>
            {subject.chapters.map((ch) => {
              const { colors, icon } = subjectStyle(subject.label);
              return (
                <Pressable
                  key={ch.id}
                  accessibilityRole="button"
                  style={({ pressed }) => pressed && { opacity: 0.85 }}
                  onPress={() => router.push({ pathname: "/chapter/[id]", params: { id: ch.id, enrollmentId } })}
                >
                  <Card style={s.row}>
                    <View style={[s.badge, { backgroundColor: colors[0] }]}>
                      <Icon name={icon} size={24} color="#fff" />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <T v="strong">{ch.title}</T>
                      <T v="small">
                        {plural(ch.videoCount, "video")} · {plural(ch.noteCount, "note")}
                      </T>
                    </View>
                    <Icon name="chevron-forward" size={20} color={C.muted} />
                  </Card>
                </Pressable>
              );
            })}
            {subject.chapters.length === 0 ? <Empty text="Chapters for this subject will show up here." /> : null}
          </>
        ) : (
          <Empty text="Videos and notes will show up here once your teacher adds them." />
        )}
      </View>

      <View style={s.section}>
        <T v="heading">Homework</T>
        {program.homework.map((h) => {
          const due = new Date(h.dueAt);
          const late = due.getTime() < serverNow();
          return (
            <Card key={h.id} style={{ gap: 6 }}>
              <T v="strong">{h.title}</T>
              {h.description ? <T v="small">{h.description}</T> : null}
              <T v="small" color={late ? C.red : C.brandDark}>
                {late ? "Was due" : "Due"} {due.toLocaleDateString("en-IN", { day: "numeric", month: "short", weekday: "short" })}
              </T>
              {h.attachmentUrl ? (
                <Pressable accessibilityRole="link" hitSlop={8} style={s.link} onPress={() => void openBrowserAsync(h.attachmentUrl)}>
                  <Icon name="document-attach" size={18} color={C.sky} />
                  <T v="strong">Open worksheet</T>
                </Pressable>
              ) : null}
            </Card>
          );
        })}
        {program.homework.length === 0 ? <Empty text="No homework right now." /> : null}
      </View>

      {program.teachers.length > 0 ? (
        <View style={s.section}>
          <T v="heading">Your teachers</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
            {program.teachers.map((t) => (
              <Card key={`${t.id}-${t.subjectLabel}`} style={s.teacher}>
                <View style={s.face}>
                  <T v="title" color="#fff">
                    {t.name.charAt(0)}
                  </T>
                  {/^https?:/.test(t.imageUrl) ? <Image source={t.imageUrl} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={150} /> : null}
                </View>
                <T v="strong" numberOfLines={1}>
                  {t.name}
                </T>
                <T v="small">{t.subjectLabel}</T>
              </Card>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {program.faqs.length > 0 ? (
        <View style={s.section}>
          <T v="heading">Questions parents ask</T>
          {program.faqs.map((f) => (
            <Faq key={f.id} question={f.question} answer={f.answer} />
          ))}
        </View>
      ) : null}
    </>
  );
}

function Quick({ icon, color, label, to }: { icon: IconName; color: string; label: string; to: Href }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [s.quickItem, pressed && { opacity: 0.8 }]} onPress={() => router.push(to)}>
      <Icon name={icon} size={24} color={color} />
      <T v="small" color={C.ink} style={{ textAlign: "center", fontSize: 12 }} numberOfLines={1}>
        {label}
      </T>
    </Pressable>
  );
}

function Faq({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
      <Card style={{ gap: 8 }}>
        <View style={s.row}>
          <T v="strong" style={{ flex: 1 }}>
            {question}
          </T>
          <Icon name={open ? "chevron-up" : "chevron-down"} size={20} color={C.muted} />
        </View>
        {open ? <T v="small">{answer}</T> : null}
      </Card>
    </Pressable>
  );
}

const Empty = ({ text }: { text: string }) => <T v="small">{text}</T>;

const s = StyleSheet.create({
  page: { padding: 20, gap: 16, flexGrow: 1 },
  section: { gap: 12, marginTop: 8 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 8, paddingHorizontal: 20 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  quick: { flexDirection: "row", gap: 8 },
  quickItem: { flex: 1, minHeight: 76, padding: 6, gap: 4, borderRadius: 16, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  link: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
  teacher: { width: 150, alignItems: "center", gap: 4 },
  face: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", overflow: "hidden", marginBottom: 4 },
});
