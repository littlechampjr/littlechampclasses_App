import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { memo, useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { SITE_URL, rupees, serverNow } from "@/lib/api";
import { C, N, subjectStyle } from "@/lib/theme";
import type { ClassSession, ClassStatus, Course } from "@/lib/types";
import { phaseFromClock } from "./ClassCard";
import { Button, Icon, T, type IconName } from "./ui";

export const courseImage = (url: string) => (url.startsWith("/") ? SITE_URL + url : url);

/** Re-renders every `ms`, for countdowns. */
function useClock(ms: number) {
  const [now, setNow] = useState(serverNow());
  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function startsIn(startsAt: string, now: number) {
  const mins = Math.max(0, Math.round((Date.parse(startsAt) - now) / 60_000));
  if (mins < 1) return "Starting now";
  if (mins < 60) return `Starts in ${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `Starts in ${h}h ${mins % 60}m`;
  return null;
}

function Dark({ children, style }: { children: React.ReactNode; style?: object }) {
  return (
    <LinearGradient colors={N.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.dark, style]}>
      <LinearGradient
        colors={["rgba(249,115,22,0)", "rgba(249,115,22,0.20)"]}
        start={{ x: 0.35, y: 0.65 }}
        end={{ x: 1, y: 0 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {children}
    </LinearGradient>
  );
}

/** The class that matters most right now, in the dark "classroom" style, with one clear way in. */
export function NextClassHero({ session, status, isToday }: { session: ClassSession; status?: ClassStatus; isToday: boolean }) {
  const now = useClock(30_000);
  const phase = status?.phase ?? phaseFromClock(session);
  const { colors, icon } = subjectStyle(session.subject);
  const enter = () => router.push({ pathname: "/class/[id]", params: { id: session.id } });
  const countdown = phase === "upcoming" ? startsIn(session.startsAt, now) : null;

  return (
    <Dark>
      <View style={s.heroTop}>
        {phase === "live" ? (
          <View style={s.livePill}>
            <View style={s.liveDot} />
            <T v="small" color="#fff" style={s.pillText}>
              LIVE NOW
            </T>
          </View>
        ) : (
          <View style={s.pill}>
            <Icon name="videocam" size={13} color={N.accent} />
            <T v="small" color={N.accent} style={s.pillText}>
              {phase === "lobby" ? "WAITING ROOM OPEN" : isToday ? "NEXT LIVE CLASS" : "COMING UP"}
            </T>
          </View>
        )}
        <LinearGradient colors={colors} style={s.subjectIcon}>
          <Icon name={icon} size={20} color="#fff" />
        </LinearGradient>
      </View>

      <T v="small" color={N.muted} style={{ fontSize: 13 }}>
        {session.subject}
        {session.teacherName ? ` · with ${session.teacherName}` : ""}
      </T>
      <T v="title" color="#fff" numberOfLines={2} style={{ fontSize: 22, lineHeight: 28 }}>
        {session.title}
      </T>

      <View style={s.metaRow}>
        <Meta icon="time-outline" text={`${isToday ? "Today" : session.isTomorrow ? "Tomorrow" : (session.dayLabel ?? "")} ${session.startsAtLabel}`.trim()} />
        <Meta icon="hourglass-outline" text={session.durationLabel} />
      </View>

      {phase === "live" ? <Button title="Join the class" icon="videocam" onPress={enter} /> : null}
      {phase === "lobby" ? (
        session.meetUrl ? (
          <Button title="Join on Google Meet" icon="videocam" onPress={() => void Linking.openURL(session.meetUrl!)} />
        ) : (
          <Button title="Enter waiting room" icon="enter-outline" onPress={enter} />
        )
      ) : null}
      {phase === "upcoming" ? (
        <View style={s.countdown}>
          <Icon name="alarm-outline" size={18} color={N.accent} />
          <T v="strong" color="#fff" style={{ flex: 1, fontSize: 14 }}>
            {countdown ?? "We'll remind you before it starts"}
          </T>
          <T v="small" color={N.muted} style={{ fontSize: 12 }}>
            Opens 10 min before
          </T>
        </View>
      ) : null}
    </Dark>
  );
}

/** For a child with no class yet: what a live class here feels like, and the way to try one. */
export function ClassroomPromo({ demoPrice, onBook }: { demoPrice: number | null; onBook: () => void }) {
  return (
    <Dark>
      <View style={s.pill}>
        <Icon name="sparkles" size={13} color={N.accent} />
        <T v="small" color={N.accent} style={s.pillText}>
          INSIDE A LIVE CLASS
        </T>
      </View>
      <T v="title" color="#fff" style={{ fontSize: 24, lineHeight: 30 }}>
        Not a video call.{"\n"}
        <T v="title" color={N.accent} style={{ fontSize: 24, lineHeight: 30 }}>
          A classroom.
        </T>
      </T>
      <View style={s.features}>
        <Feature icon="hand-left" text="Raise hand & speak" />
        <Feature icon="flash" text="Live quizzes" />
        <Feature icon="chatbubbles" text="Chat with teacher" />
        <Feature icon="play-circle" text="Recordings" />
      </View>
      <Button title={demoPrice !== null ? `Book a ${rupees(demoPrice)} demo class` : "See programs"} icon="arrow-forward" onPress={onBook} />
    </Dark>
  );
}

/** Enrolled, but nothing today. */
export function NoClassHero({ next }: { next?: ClassSession }) {
  return (
    <Dark style={{ gap: 10 }}>
      <View style={s.pill}>
        <Icon name="sunny" size={13} color={N.accent} />
        <T v="small" color={N.accent} style={s.pillText}>
          NO CLASS TODAY
        </T>
      </View>
      <T v="heading" color="#fff">
        {next ? next.title : "Time for a Quick Bite!"}
      </T>
      <T v="small" color={N.muted} style={{ fontSize: 14 }}>
        {next ? `Next class: ${next.subject} · ${next.dayLabel ?? ""} ${next.startsAtLabel}` : "Try today's challenge or a Quick Bite video below."}
      </T>
      <Button title="See full timetable" kind="ghost" icon="calendar" onPress={() => router.navigate("/classes")} />
    </Dark>
  );
}

function Meta({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={s.meta}>
      <Icon name={icon} size={15} color={N.muted} />
      <T v="small" color="#E6E9F5" style={{ fontSize: 13 }}>
        {text}
      </T>
    </View>
  );
}

function Feature({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={s.feature}>
      <Icon name={icon} size={16} color={N.accent} />
      <T v="small" color="#fff" style={{ fontSize: 13 }}>
        {text}
      </T>
    </View>
  );
}

/** A demo program, in the horizontal "Book a demo" row. */
export const DemoCard = memo(function DemoCard({ course }: { course: Course }) {
  const { colors, icon } = subjectStyle(course.track);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${course.marketingTitle}, demo class ${rupees(course.priceRupees)}`}
      style={({ pressed }) => [s.demo, pressed && { transform: [{ scale: 0.98 }] }]}
      onPress={() => router.push({ pathname: "/course/[slug]", params: { slug: course.slug } })}
    >
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.demoArt}>
        <Icon name={icon} size={44} color="rgba(255,255,255,0.9)" />
        {course.thumbnailUrl ? (
          <Image source={courseImage(course.thumbnailUrl)} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={150} />
        ) : null}
        <View style={s.priceTag}>
          <T v="strong" color={C.brandDark} style={{ fontSize: 13 }}>
            Demo {rupees(course.priceRupees)}
          </T>
        </View>
      </LinearGradient>
      <View style={{ padding: 12, gap: 4, flex: 1 }}>
        <T v="small" color={colors[1]} style={{ fontSize: 11, letterSpacing: 0.6 }}>
          {course.track.toUpperCase()} · LIVE DEMO
        </T>
        <T v="strong" numberOfLines={2}>
          {course.marketingTitle}
        </T>
        <View style={{ flex: 1 }} />
        <View style={s.demoCta}>
          <T v="strong" color={C.brandDark} style={{ fontSize: 14 }}>
            Book demo
          </T>
          <Icon name="arrow-forward" size={16} color={C.brandDark} />
        </View>
      </View>
    </Pressable>
  );
});

/** One upcoming class as a compact row, coloured by subject. */
export const UpcomingRow = memo(function UpcomingRow({ session }: { session: ClassSession }) {
  const { colors, icon } = subjectStyle(session.subject);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.navigate("/classes")}
      style={({ pressed }) => [s.upcoming, pressed && { opacity: 0.85 }]}
    >
      <LinearGradient colors={colors} style={s.upIcon}>
        <Icon name={icon} size={20} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1, gap: 1 }}>
        <T v="strong" numberOfLines={1} style={{ fontSize: 15 }}>
          {session.title}
        </T>
        <T v="small" numberOfLines={1}>
          {session.subject}
          {session.teacherName ? ` · ${session.teacherName}` : ""}
        </T>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <T v="strong" color={C.brandDark} style={{ fontSize: 14 }}>
          {session.startsAtLabel}
        </T>
        <T v="small" style={{ fontSize: 12 }}>
          {session.dayLabel ?? ""}
        </T>
      </View>
    </Pressable>
  );
});

/** A full program, in the "Full programs" row. */
export const ProgramTile = memo(function ProgramTile({ course }: { course: Course }) {
  const { colors, icon } = subjectStyle(course.track);
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [s.tile, pressed && { opacity: 0.85 }]}
      onPress={() => router.push({ pathname: "/course/[slug]", params: { slug: course.slug } })}
    >
      <View style={[s.tileArt, { backgroundColor: colors[0] }]}>
        <Icon name={icon} size={40} color="#fff" />
        {course.thumbnailUrl ? (
          <Image source={courseImage(course.thumbnailUrl)} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={150} />
        ) : null}
      </View>
      <View style={{ padding: 12, gap: 2 }}>
        <T v="strong" numberOfLines={1}>
          {course.marketingTitle}
        </T>
        <T v="small" numberOfLines={2}>
          {course.description}
        </T>
        <T v="strong" color={C.brandDark}>
          {course.purchaseFlow ? rupees(course.priceRupees) : course.bookDemoEnabled ? `Demo ${rupees(course.priceRupees)}` : "Coming soon"}
        </T>
      </View>
    </Pressable>
  );
});

/** Invite card, dark so it reads as a promotion. */
export function InviteBanner({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.92 }} onPress={onPress}>
      <Dark style={s.invite}>
        <View style={s.inviteIcon}>
          <Icon name="gift" size={24} color="#fff" />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="strong" color="#fff">
            Invite a friend
          </T>
          <T v="small" color={N.muted}>
            Learning is more fun together. Share Little Champ Junior.
          </T>
        </View>
        <Icon name="share-social" size={22} color={N.accent} />
      </Dark>
    </Pressable>
  );
}

const s = StyleSheet.create({
  dark: { borderRadius: 24, padding: 18, gap: 12, overflow: "hidden" },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: "rgba(251,146,60,0.14)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 11, lineHeight: 14, letterSpacing: 1 },
  livePill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", backgroundColor: C.red, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  subjectIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  metaRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  meta: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: N.glass, borderWidth: 1, borderColor: N.line, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  countdown: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: N.glass, borderWidth: 1, borderColor: N.line, borderRadius: 14, padding: 12 },
  features: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  feature: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: N.glass, borderWidth: 1, borderColor: N.line, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  demo: { width: 200, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  demoArt: { height: 104, alignItems: "center", justifyContent: "center" },
  priceTag: { position: "absolute", left: 10, top: 10, backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  demoCta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  upcoming: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12 },
  upIcon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  tile: { width: 220, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  tileArt: { height: 110, alignItems: "center", justifyContent: "center" },
  invite: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16 },
  inviteIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
});
