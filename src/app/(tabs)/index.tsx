import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClassCard } from "@/components/ClassCard";
import { BiteTile, ChallengeCard } from "@/components/fun";
import { Card, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { SITE_URL, errorText, rupees, serverNow } from "@/lib/api";
import { useClassStatuses, useCourses, useDashboard, useFunZone, useNotices, useProgress, useStreak, useUpcomingSessions } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { C, subjectStyle } from "@/lib/theme";
import type { Course } from "@/lib/types";

const sameDay = (iso: string, now: Date) => new Date(iso).toDateString() === now.toDateString();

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

  const phase = (id: string) => statuses.data?.[id]?.phase;
  const now = new Date(serverNow());
  const rank = (id: string) => ({ live: 0, lobby: 1, upcoming: 2, ended: 3 })[phase(id) ?? "upcoming"];
  const today = sessions.filter((x) => sameDay(x.startsAt, now)).sort((a, b) => rank(a.id) - rank(b.id));
  const later = sessions.find((x) => !sameDay(x.startsAt, now) && Date.parse(x.startsAt) > now.getTime());
  const owned = new Set((dashboard.data?.enrollments ?? []).map((e) => e.courseTitle));
  const moreCourses = (courses.data ?? []).filter((c) => !owned.has(c.title) && !owned.has(c.marketingTitle));
  const cardWidth = today.length > 1 ? width - 64 : width - 40;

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

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <ScrollView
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
          <Loading />
        ) : dashboard.isError ? (
          <Message icon="cloud-offline" title="Could not load your classes" text={errorText(dashboard.error)} action={{ label: "Try again", onPress: refresh }} />
        ) : today.length > 0 ? (
          <View style={{ gap: 12 }}>
            <View style={s.row}>
              <T v="heading">{phase(today[0]!.id) === "live" ? "Happening now" : "Today's classes"}</T>
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => router.navigate("/classes")}>
                <T v="strong" color={C.brandDark}>
                  Full timetable
                </T>
              </Pressable>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={cardWidth + 12}
              decelerationRate="fast"
              style={s.bleed}
              contentContainerStyle={s.bleedContent}
            >
              {today.map((x) => (
                <View key={x.id} style={{ width: cardWidth }}>
                  <ClassCard session={x} status={statuses.data?.[x.id]} />
                </View>
              ))}
            </ScrollView>
          </View>
        ) : enrolled ? (
          <Card style={s.noClass}>
            <Icon name="sunny" size={34} color={C.gold} />
            <View style={{ flex: 1, gap: 4 }}>
              <T v="heading">No class today</T>
              <T v="small" color={C.ink}>
                {later ? `Next: ${later.title} · ${later.dayLabel ?? ""} ${later.startsAtLabel}` : "Enjoy a Quick Bite or today's challenge below!"}
              </T>
            </View>
          </Card>
        ) : (
          <Card style={{ gap: 8, backgroundColor: C.brandSoft, borderColor: "#FBD5B5" }}>
            <T v="heading">Try a live class</T>
            <T v="small" color={C.ink}>
              Pick a program below and book a demo. Your classes will show up here.
            </T>
          </Card>
        )}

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
            <View style={s.row}>
              <T v="heading">Fun Zone</T>
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => router.navigate("/fun")}>
                <T v="strong" color={C.brandDark}>
                  Open
                </T>
              </Pressable>
            </View>
            <ChallengeCard challenge={fun.data.todayChallenge} />
            {fun.data.bites.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
                {fun.data.bites.slice(0, 8).map((v) => (
                  <BiteTile key={v.id} video={v} width={116} />
                ))}
              </ScrollView>
            ) : null}
          </View>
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

        {moreCourses.length ? (
          <View style={{ gap: 12 }}>
            <T v="heading">{enrolled ? "More programs" : "Programs"}</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              {moreCourses.map((c) => (
                <CourseTile key={c.id} course={c} />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <Pressable accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.9 }} onPress={invite}>
          <Card style={s.invite}>
            <View style={s.inviteIcon}>
              <Icon name="gift" size={26} color="#fff" />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T v="strong">Invite a friend</T>
              <T v="small">Learning is more fun together. Share Little Champ Junior with a friend.</T>
            </View>
            <Icon name="share-social" size={22} color={C.brandDark} />
          </Card>
        </Pressable>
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

function CourseTile({ course }: { course: Course }) {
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
          <Image source={course.thumbnailUrl.startsWith("/") ? SITE_URL + course.thumbnailUrl : course.thumbnailUrl} style={StyleSheet.absoluteFill} contentFit="cover" />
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
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 24, flexGrow: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  bell: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
  badge: { position: "absolute", top: -2, right: -2, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.red, alignItems: "center", justifyContent: "center" },
  shortcuts: { flexDirection: "row", gap: 10 },
  shortcut: { flex: 1, minHeight: 88, padding: 8, gap: 6, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 12, paddingHorizontal: 20 },
  streak: { flexDirection: "row", alignItems: "center", gap: 4, height: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: C.brandSoft },
  noClass: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#FFF8E1", borderColor: "#FDE7A9" },
  invite: { flexDirection: "row", alignItems: "center", gap: 14, backgroundColor: "#FFF4EC", borderColor: "#FBD5B5" },
  inviteIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexBasis: "46%", flexGrow: 1, gap: 2 },
  tile: { width: 220, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  tileArt: { height: 110, alignItems: "center", justifyContent: "center" },
});
