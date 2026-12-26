import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { useMemo, useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClassCard } from "@/components/ClassCard";
import { BiteTile, ChallengeCard } from "@/components/fun";
import { ClassroomPromo, DemoCard, InviteBanner, NextClassHero, NoClassHero, ProgramTile, UpcomingRow } from "@/components/home";
import { Card, Chip, Icon, Message, SectionHeader, Skeleton, T, type IconName } from "@/components/ui";
import { SITE_URL, errorText, rupees, serverNow } from "@/lib/api";
import { useClassStatuses, useCourses, useDashboard, useFunZone, useNotices, useProgress, useStreak, useUpcomingSessions } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { C } from "@/lib/theme";

const sameDay = (iso: string, now: Date) => new Date(iso).toDateString() === now.toDateString();
const RANK = { live: 0, lobby: 1, upcoming: 2, ended: 3 } as const;

export default function Home() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const { width } = useWindowDimensions();
  const dashboard = useDashboard();
  const progress = useProgress();
  const courses = useCourses();
  const notices = useNotices();
  const streak = useStreak();
  const sessions = useUpcomingSessions();
  const statuses = useClassStatuses(sessions.map((s) => s.id));
  const enrolled = Boolean(dashboard.data?.hasPurchases);
  const fun = useFunZone();
  const scroll = useRef<ScrollViewInstance>(null);
  const [demoY, setDemoY] = useState(0);
  const [subject, setSubject] = useState<string | null>(null);

  const phase = (id: string) => statuses.data?.[id]?.phase;
  const now = new Date(serverNow());
  const today = sessions.filter((x) => sameDay(x.startsAt, now)).sort((a, b) => RANK[phase(a.id) ?? "upcoming"] - RANK[phase(b.id) ?? "upcoming"]);
  const laterAll = sessions.filter((x) => !sameDay(x.startsAt, now) && Date.parse(x.startsAt) > now.getTime());
  /** The hero shows the class to join next; the row below shows the rest of today (with recordings of ended ones). */
  const heroToday = today.find((x) => phase(x.id) !== "ended");
  const hero = heroToday ?? laterAll[0];
  const restToday = today.filter((x) => x.id !== hero?.id);
  const upcomingSubjects = [...new Set(laterAll.map((x) => x.subject))];
  const upcoming = laterAll.filter((x) => x.id !== hero?.id && (!subject || x.subject === subject)).slice(0, 5);

  const { demos, programs } = useMemo(() => {
    const enrollments = dashboard.data?.enrollments ?? [];
    const ownedIds = new Set(enrollments.map((e) => e.courseId));
    const owned = new Set(enrollments.map((e) => e.courseTitle));
    const rest = (courses.data ?? []).filter((c) => !ownedIds.has(c.id) && !owned.has(c.title) && !owned.has(c.marketingTitle));
    return { demos: rest.filter((c) => !c.purchaseFlow && c.bookDemoEnabled), programs: rest.filter((c) => c.purchaseFlow) };
  }, [courses.data, dashboard.data?.enrollments]);
  const demoPrice = demos.length ? Math.min(...demos.map((d) => d.priceRupees)) : null;
  const cardWidth = restToday.length > 1 ? width - 64 : width - 40;

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void progress.refetch();
    void notices.refetch();
    void statuses.refetch();
    void courses.refetch();
    void streak.refetch();
    void fun.refetch();
  };

  const invite = () =>
    void Share.share({
      message: `${user?.childName.split(" ")[0] ?? "We"} learn${user?.childName ? "s" : ""} with live classes on Little Champ Junior. Join us and try a live demo class: ${SITE_URL}`,
    });

  const bookDemo = () => {
    if (demos[0] && demos.length === 1) router.push({ pathname: "/course/[slug]", params: { slug: demos[0].slug } });
    else scroll.current?.scrollTo({ y: Math.max(0, demoY - 12), animated: true });
  };

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={s.page}
        refreshControl={<RefreshControl refreshing={dashboard.isRefetching} onRefresh={refresh} colors={[C.brand]} tintColor={C.brand} />}
      >
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <T v="title" numberOfLines={1}>
              Hi, {user?.childName.split(" ")[0]}!
            </T>
            <T v="small" style={{ fontSize: 14 }}>
              Class {user?.childGrade} · Ready to learn?
            </T>
          </View>
          {streak.data ? (
            <Pressable
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={`${streak.data.current} day learning streak`}
              style={[s.streak, streak.data.activeToday && { backgroundColor: "#FFE4CC" }]}
              onPress={() => router.navigate("/fun")}
            >
              <Icon name={streak.data.activeToday ? "flame" : "flame-outline"} size={20} color={C.brand} />
              <T v="strong" color={C.brandDark}>
                {streak.data.current}
              </T>
            </Pressable>
          ) : null}
          <Pressable
            hitSlop={8}
            style={s.bell}
            accessibilityRole="button"
            accessibilityLabel={notices.data?.unread ? `Notices, ${notices.data.unread} new` : "Notices"}
            onPress={() => router.push("/notices")}
          >
            <Icon name="notifications" size={22} color={C.brandDark} />
            {notices.data?.unread ? (
              <View style={s.badge}>
                <T v="small" color="#fff" style={{ fontSize: 11, lineHeight: 14 }}>
                  {notices.data.unread}
                </T>
              </View>
            ) : null}
          </Pressable>
          <Image source={require("@assets/icon.png")} style={s.avatar} />
        </View>

        {dashboard.isPending ? (
          <View style={{ gap: 12 }}>
            <Skeleton height={210} radius={24} />
            <Skeleton height={22} width="45%" radius={8} />
            <View style={{ flexDirection: "row", gap: 12 }}>
              <Skeleton height={190} width={200} radius={20} />
              <Skeleton height={190} width={200} radius={20} />
            </View>
          </View>
        ) : dashboard.isError ? (
          <Message icon="cloud-offline" title="Could not load your classes" text={errorText(dashboard.error)} action={{ label: "Try again", onPress: refresh }} />
        ) : hero ? (
          <NextClassHero session={hero} status={statuses.data?.[hero.id]} isToday={Boolean(heroToday)} />
        ) : enrolled ? (
          <NoClassHero />
        ) : (
          <ClassroomPromo demoPrice={demoPrice} onBook={bookDemo} />
        )}

        {restToday.length > 0 ? (
          <View style={{ gap: 12 }}>
            <SectionHeader title={hero && heroToday ? "Also today" : "Today's classes"} action="Full timetable" to="/classes" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + 12}
              decelerationRate="fast"
              style={s.bleed}
              contentContainerStyle={s.bleedContent}
            >
              {restToday.map((x) => (
                <View key={x.id} style={{ width: cardWidth }}>
                  <ClassCard session={x} status={statuses.data?.[x.id]} />
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {demos.length ? (
          <View style={{ gap: 12 }} onLayout={(e) => setDemoY(e.nativeEvent.layout.y)}>
            <View style={{ gap: 2 }}>
              <SectionHeader title={demoPrice !== null ? `Book a ${rupees(demoPrice)} demo class` : "Book a demo class"} />
              <T v="small">A real live class with a teacher. Pick a subject your child loves.</T>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              {demos.map((c) => (
                <DemoCard key={c.id} course={c} />
              ))}
            </ScrollView>
          </View>
        ) : courses.isPending ? (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Skeleton height={190} width={200} radius={20} />
            <Skeleton height={190} width={200} radius={20} />
          </View>
        ) : null}

        {enrolled && laterAll.length > 1 ? (
          <View style={{ gap: 12 }}>
            <SectionHeader title="Coming up" action="Timetable" to="/classes" />
            {upcomingSubjects.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.bleedContent, { gap: 8 }]}>
                <Chip label="All" selected={subject === null} onPress={() => setSubject(null)} />
                {upcomingSubjects.map((x) => (
                  <Chip key={x} label={x} selected={subject === x} onPress={() => setSubject(subject === x ? null : x)} />
                ))}
              </ScrollView>
            ) : null}
            <View style={{ gap: 10 }}>
              {upcoming.length ? (
                upcoming.map((x) => <UpcomingRow key={x.id} session={x} />)
              ) : (
                <T v="small">No {subject} class in the next few days.</T>
              )}
            </View>
          </View>
        ) : null}

        {enrolled ? (
          <View style={{ gap: 12 }}>
            <T v="heading">Study</T>
            <View style={s.shortcuts}>
              <Shortcut icon="play-circle" color={C.green} label="Class videos" to="/recordings" />
              <Shortcut icon="book" color={C.sky} label="Notes" to="/study" />
              <Shortcut icon="ribbon" color="#7C3AED" label="Report card" to="/report-card" />
              <Shortcut icon="document-text" color={C.brand} label="Tests" to="/tests" />
            </View>
            <View style={s.shortcuts}>
              <Shortcut icon="help-buoy" color={C.sky} label="Ask a doubt" to="/doubts" />
              <Shortcut icon="trophy" color={C.gold} label="Leaderboard" to="/leaderboard" />
              <Shortcut icon="people" color={C.green} label="Parent meeting" to="/meetings" />
            </View>
          </View>
        ) : null}

        {fun.data ? (
          <View style={{ gap: 12 }}>
            <SectionHeader title="Fun Zone" action="Open" to="/fun" />
            <ChallengeCard challenge={fun.data.todayChallenge} />
            {fun.data.bites.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
                {fun.data.bites.slice(0, 8).map((v) => (
                  <BiteTile key={v.id} video={v} width={116} />
                ))}
              </ScrollView>
            ) : null}
          </View>
        ) : fun.isPending ? (
          <Skeleton height={150} radius={20} />
        ) : null}

        {progress.data && enrolled ? (
          <View style={{ gap: 12 }}>
            <T v="heading">This is how you are doing</T>
            <View style={s.stats}>
              <Stat icon="calendar" color={C.brand} value={`${progress.data.classesAttended}/${progress.data.classesHeld}`} label="Classes attended" />
              <Stat icon="time" color={C.sky} value={String(progress.data.minutesLearned)} label="Minutes in class" />
              <Stat icon="checkmark-circle" color={C.green} value={`${progress.data.pollsCorrect}/${progress.data.pollsAnswered}`} label="Quiz answers right" />
              <Stat
                icon="trophy"
                color={C.gold}
                value={progress.data.averageTestAccuracyPct === null ? "–" : `${progress.data.averageTestAccuracyPct}%`}
                label="Test accuracy"
              />
            </View>
          </View>
        ) : null}

        {programs.length ? (
          <View style={{ gap: 12 }}>
            <SectionHeader title="Full programs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              {programs.map((c) => (
                <ProgramTile key={c.id} course={c} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <InviteBanner onPress={invite} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Shortcut({ icon, color, label, to }: { icon: IconName; color: string; label: string; to: Href }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [s.shortcut, pressed && { opacity: 0.8 }]} onPress={() => router.push(to)}>
      <Icon name={icon} size={26} color={color} />
      <T v="small" color={C.ink} style={{ textAlign: "center" }}>
        {label}
      </T>
    </Pressable>
  );
}

function Stat({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  return (
    <Card style={s.stat}>
      <Icon name={icon} size={22} color={color} />
      <T v="heading">{value}</T>
      <T v="small">{label}</T>
    </Card>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 24, flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.red, alignItems: "center", justifyContent: "center" },
  shortcuts: { flexDirection: "row", gap: 10 },
  shortcut: { flex: 1, minHeight: 88, padding: 8, gap: 6, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 12, paddingHorizontal: 20 },
  streak: { flexDirection: "row", alignItems: "center", gap: 4, height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.brandSoft },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexBasis: "46%", flexGrow: 1, gap: 2 },
});
