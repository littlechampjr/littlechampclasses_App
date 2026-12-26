import { router } from "expo-router";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BiteTile, ChallengeCard, StreakCard, WonderHero, WonderRow } from "@/components/fun";
import { Card, Icon, Message, Skeleton, T } from "@/components/ui";
import { errorText } from "@/lib/api";
import { useFunZone } from "@/lib/queries";
import { C } from "@/lib/theme";

const dayLabel = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

export default function FunZone() {
  const zone = useFunZone();

  if (zone.isPending) {
    return (
      <SafeAreaView edges={["top"]} style={[s.page, { flex: 1 }]}>
        <Skeleton height={32} width="45%" radius={8} />
        <Skeleton height={110} radius={20} />
        <Skeleton height={170} radius={20} />
        <View style={{ flexDirection: "row", gap: 12 }}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} height={170} width={116} radius={16} />
          ))}
        </View>
      </SafeAreaView>
    );
  }
  if (zone.isError) {
    return <Message icon="cloud-offline" title="Could not open the Fun Zone" text={errorText(zone.error)} action={{ label: "Try again", onPress: () => void zone.refetch() }} />;
  }
  const z = zone.data;
  const past = z.challenges.filter((c) => !c.isToday);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.page}
        refreshControl={<RefreshControl refreshing={zone.isRefetching} onRefresh={() => void zone.refetch()} colors={[C.brand]} tintColor={C.brand} />}
      >
        <View>
          <T v="title">Fun Zone</T>
          <T v="small" style={{ fontSize: 14 }}>
            Learn something new every day
          </T>
        </View>

        <StreakCard streak={z.streak} />

        <Section title="Daily Challenge" icon="flash" color="#4338CA">
          <ChallengeCard challenge={z.todayChallenge} />
        </Section>

        {z.bites.length > 0 ? (
          <Section title="Quick Bites" icon="play-circle" color={C.brand} more={{ label: "See all", onPress: () => router.push("/fun-videos") }}>
            <T v="small" style={{ marginTop: -6 }}>
              One idea in under 3 minutes
            </T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={s.bleedContent}>
              {z.bites.map((v) => (
                <BiteTile key={v.id} video={v} />
              ))}
            </ScrollView>
          </Section>
        ) : null}

        {z.wonderOfTheDay ? (
          <Section title="Wonder of the Day" icon="planet" color={C.sky}>
            <WonderHero video={z.wonderOfTheDay} />
            {z.moreWonders.map((v) => (
              <WonderRow key={v.id} video={v} />
            ))}
          </Section>
        ) : null}

        {past.length > 0 ? (
          <Section title="Earlier challenges" icon="calendar" color={C.green}>
            {past.map((c) => (
              <Pressable
                key={c.id}
                accessibilityRole="button"
                style={({ pressed }) => pressed && { opacity: 0.85 }}
                onPress={() =>
                  c.done && c.bestAttemptId
                    ? router.push({ pathname: "/result/[id]", params: { id: c.bestAttemptId } })
                    : router.push({ pathname: "/test/[id]", params: { id: c.id } })
                }
              >
                <Card style={s.row}>
                  <View style={[s.badge, { backgroundColor: c.done ? C.greenSoft : C.brandSoft }]}>
                    <Icon name={c.done ? "checkmark-circle" : "extension-puzzle"} size={22} color={c.done ? C.green : C.brand} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T v="strong">{c.title}</T>
                    <T v="small">
                      {dayLabel(c.day)} · {c.subject || "Mixed"}
                    </T>
                  </View>
                  <T v="strong" color={c.done ? C.green : C.brandDark}>
                    {c.done ? `${c.bestAccuracyPct ?? 0}%` : "Play"}
                  </T>
                </Card>
              </Pressable>
            ))}
          </Section>
        ) : null}

        <Pressable accessibilityRole="button" style={({ pressed }) => pressed && { opacity: 0.85 }} onPress={() => router.push("/tests")}>
          <Card style={s.row}>
            <View style={s.badge}>
              <Icon name="document-text" size={22} color={C.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <T v="strong">Practice tests</T>
              <T v="small">Longer tests with marks and answers</T>
            </View>
            <Icon name="chevron-forward" size={20} color={C.muted} />
          </Card>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({
  title,
  icon,
  color,
  more,
  children,
}: {
  title: string;
  icon: React.ComponentProps<typeof Icon>["name"];
  color: string;
  more?: { label: string; onPress: () => void };
  children: React.ReactNode;
}) {
  return (
    <View style={{ gap: 12 }}>
      <View style={s.sectionHead}>
        <Icon name={icon} size={20} color={color} />
        <T v="heading" style={{ flex: 1 }}>
          {title}
        </T>
        {more ? (
          <Pressable hitSlop={8} accessibilityRole="button" onPress={more.onPress}>
            <T v="strong" color={C.brandDark}>
              {more.label}
            </T>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 20, gap: 24, flexGrow: 1 },
  bleed: { marginHorizontal: -20, flexGrow: 0 },
  bleedContent: { gap: 12, paddingHorizontal: 20 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  badge: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.brandSoft, alignItems: "center", justifyContent: "center" },
});
