import { Tabs } from "expo-router";
import { Icon, type IconName } from "@/components/ui";
import { C, F } from "@/lib/theme";

const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: "index", title: "Home", icon: "home-outline", active: "home" },
  { name: "classes", title: "Classes", icon: "videocam-outline", active: "videocam" },
  { name: "study", title: "Study", icon: "book-outline", active: "book" },
  { name: "tests", title: "Tests", icon: "trophy-outline", active: "trophy" },
  { name: "profile", title: "Profile", icon: "person-outline", active: "person" },
];

export default function TabLayout() {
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
