import { Tabs } from "expo-router";
import { useEffect } from "react";
import { useStreak, useUpcomingSessions } from "@/lib/queries";
import { syncClassReminders, syncStreakReminder } from "@/lib/reminders";
import { Icon, type IconName } from "@/components/ui";
import { C, F } from "@/lib/theme";

const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: "index", title: "Home", icon: "home-outline", active: "home" },
  { name: "classes", title: "Classes", icon: "videocam-outline", active: "videocam" },
  { name: "study", title: "Study", icon: "book-outline", active: "book" },
  { name: "fun", title: "Fun Zone", icon: "sparkles-outline", active: "sparkles" },
  { name: "profile", title: "Profile", icon: "person-outline", active: "person" },
];

/** Keeps the phone's scheduled reminders in step with the timetable and today's learning. */
function useReminderSync() {
  const sessions = useUpcomingSessions();
  const streak = useStreak();
  const key = sessions.map((x) => `${x.id}@${x.startsAt}`).join(",");
  useEffect(() => {
    syncClassReminders(sessions).catch((e: unknown) => console.warn("[reminders]", e));
    // `key` covers every change to the list that matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (streak.data) syncStreakReminder(streak.data).catch((e: unknown) => console.warn("[reminders]", e));
  }, [streak.data]);
}

export default function TabLayout() {
  useReminderSync();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.brandDark,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontFamily: F.bold, fontSize: 12 },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ focused }) => <Icon name={focused ? t.active : t.icon} size={24} color={focused ? C.brandDark : C.muted} />,
          }}
        />
      ))}
    </Tabs>
  );
}
