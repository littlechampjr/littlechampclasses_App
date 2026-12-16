import { useQueryClient } from "@tanstack/react-query";
import { Image } from "expo-image";
import { router, type Href } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClassCard } from "@/components/ClassCard";
import { Button, Card, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { SITE_URL, errorText, rupees } from "@/lib/api";
import { useClassStatuses, useCourses, useDashboard, useNotices, useProgress, useUpcomingSessions } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { C, subjectStyle } from "@/lib/theme";
import type { Course } from "@/lib/types";

export default function Home() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const dashboard = useDashboard();
  const progress = useProgress();
  const courses = useCourses();
  const notices = useNotices();
  const sessions = useUpcomingSessions();
  const statuses = useClassStatuses(sessions.map((s) => s.id));

  const phase = (id: string) => statuses.data?.[id]?.phase;
  const next =
    sessions.find((s) => phase(s.id) === "live") ??
    sessions.find((s) => phase(s.id) === "lobby") ??
    sessions.find((s) => phase(s.id) !== "ended");

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    void progress.refetch();
    void notices.refetch();
    void statuses.refetch();
    void courses.refetch();
  };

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
        ) : next ? (
          <View style={{ gap: 12 }}>
            <View style={s.row}>
              <T v="heading">{phase(next.id) === "live" ? "Happening now" : "Next class"}</T>
              <T v="small">{next.dayLabel}</T>
            </View>
            <ClassCard session={next} status={statuses.data?.[next.id]} />
          </View>
        ) : dashboard.data.hasPurchases ? (
          <Card style={{ gap: 12 }}>
            <T v="heading">No classes this week</T>
            <T v="small">New classes will show here as soon as your teacher schedules them.</T>
            <Button title="See past classes" kind="outline" onPress={() => router.push("/classes")} />
          </Card>
        ) : (
          <Card style={{ gap: 8, backgroundColor: C.brandSoft, borderColor: "#FBD5B5" }}>
            <T v="heading">Try a live class</T>
            <T v="small" color={C.ink}>
              Pick a program below and book a demo. Your classes will show up here.
            </T>
          </Card>
        )}

        {dashboard.data?.hasPurchases ? (
          <View style={s.shortcuts}>
            <Shortcut icon="help-buoy" color={C.sky} label="Ask a doubt" to="/doubts" />
            <Shortcut icon="trophy" color={C.gold} label="Leaderboard" to="/leaderboard" />
            <Shortcut icon="people" color={C.green} label="Parent meeting" to="/meetings" />
          </View>
        ) : null}

        {progress.data && dashboard.data?.hasPurchases ? (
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

        {courses.data?.length ? (
          <View style={{ gap: 12 }}>
            <T v="heading">Programs</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}>
              {courses.data.map((c) => (
                <CourseTile key={c.id} course={c} />
              ))}
            </ScrollView>
          </View>
        ) : null}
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
  shortcuts: { flexDirection: "row", gap: 12 },
  shortcut: { flex: 1, minHeight: 88, padding: 10, gap: 6, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexBasis: "46%", flexGrow: 1, gap: 2 },
  tile: { width: 220, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  tileArt: { height: 110, alignItems: "center", justifyContent: "center" },
});
