import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { router, type Href } from "expo-router";
import * as SecureStore from "./storage";
import { useEffect, useState } from "react";
import { Platform } from "react-native";
import type { ClassSession, Streak } from "./types";

/** Local reminders only: the app schedules them itself from the timetable, no push server needed. */

const CHANNEL = "classes";
const PREF_KEY = "lcj_reminders_off";
const CLASS_PREFIX = "class-";
const STREAK_ID = "streak-today";
const LEAD_MIN = 15;
/** Local notifications exist only on phones; the browser preview skips them. */
const supported = Platform.OS !== "web";
/** Evening nudge for a child who has not learned yet today. */
const STREAK_HOUR = 18;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelReady: Promise<unknown> | null = null;
const ensureChannel = () =>
  (channelReady ??=
    Platform.OS === "android"
      ? Notifications.setNotificationChannelAsync(CHANNEL, {
          name: "Class reminders",
          description: "Before a live class starts, and a daily learning reminder",
          importance: AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 150, 250],
          lightColor: "#F97316",
        })
      : Promise.resolve());

export async function remindersEnabled() {
  return (await SecureStore.getItemAsync(PREF_KEY)) !== "1";
}

/** Asks once; a parent who says no is not asked again until they turn reminders on in Profile. */
async function allowed(ask: boolean) {
  await ensureChannel();
  const now = await Notifications.getPermissionsAsync();
  if (now.granted || !ask || !now.canAskAgain) return now.granted;
  return (await Notifications.requestPermissionsAsync()).granted;
}

async function cancelWhere(match: (id: string) => boolean) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => match(n.identifier)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

const at = (date: Date) => ({ type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL }) as const;

/** Replaces the class reminders with ones for these classes (the next week of the timetable). */
export async function syncClassReminders(sessions: ClassSession[]) {
  if (!supported || !(await remindersEnabled()) || !(await allowed(sessions.length > 0))) return;
  const now = Date.now();
  const wanted = new Map<string, { date: Date; title: string; body: string; url: Href }>();
  for (const s of sessions) {
    const start = Date.parse(s.startsAt);
    if (s.meetUrl) continue;
    const url = `/class/${s.id}` as Href;
    const before = new Date(start - LEAD_MIN * 60_000);
    if (before.getTime() > now) {
      wanted.set(`${CLASS_PREFIX}${s.id}-soon`, {
        date: before,
        title: `${s.subject} class in ${LEAD_MIN} minutes`,
        body: `${s.title}${s.teacherName ? ` with ${s.teacherName}` : ""}. Get your notebook ready!`,
        url,
      });
    }
    if (start > now) {
      wanted.set(`${CLASS_PREFIX}${s.id}-start`, {
        date: new Date(start),
        title: `${s.subject} class is starting`,
        body: `Tap to join "${s.title}" now.`,
        url,
      });
    }
  }
  const scheduled = new Set((await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier));
  await cancelWhere((id) => id.startsWith(CLASS_PREFIX) && !wanted.has(id));
  for (const [identifier, r] of wanted) {
    // Rescheduling the same id replaces it, which keeps a moved class's reminder on time.
    if (scheduled.has(identifier)) await Notifications.cancelScheduledNotificationAsync(identifier);
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: { title: r.title, body: r.body, data: { url: r.url } },
      trigger: at(r.date),
    });
  }
}

/** One evening reminder today, only while today's learning is not done. */
export async function syncStreakReminder(streak: Streak) {
  if (!supported) return;
  await cancelWhere((id) => id === STREAK_ID);
  if (streak.activeToday || !(await remindersEnabled()) || !(await allowed(false))) return;
  const when = new Date();
  when.setHours(STREAK_HOUR, 0, 0, 0);
  if (when.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    identifier: STREAK_ID,
    content: {
      title: streak.current > 0 ? `Keep your ${streak.current}-day streak going!` : "Time for a quick lesson",
      body: "Watch a Quick Bite or try today's Daily Challenge. It takes 5 minutes.",
      data: { url: "/fun" },
    },
    trigger: at(when),
  });
}

export async function setRemindersEnabled(on: boolean) {
  if (!supported) return false;
  if (on) {
    await SecureStore.deleteItemAsync(PREF_KEY);
    return allowed(true);
  }
  await SecureStore.setItemAsync(PREF_KEY, "1");
  await cancelWhere((id) => id.startsWith(CLASS_PREFIX) || id === STREAK_ID);
  return false;
}

export function useRemindersEnabled() {
  const [on, setOn] = useState<boolean | null>(supported ? null : false);
  useEffect(() => {
    if (!supported) return;
    void Promise.all([remindersEnabled(), Notifications.getPermissionsAsync()]).then(([pref, perm]) => setOn(pref && perm.granted));
  }, []);
  return [on, setOn] as const;
}

/** Opens the screen a tapped reminder points to, also when the tap launched the app. */
export function useReminderTaps(ready: boolean) {
  useEffect(() => {
    if (!ready || !supported) return;
    const open = (response: Notifications.NotificationResponse | null) => {
      const url = response?.notification.request.content.data?.url;
      if (typeof url === "string" && url.startsWith("/")) router.push(url as Href);
    };
    void Notifications.getLastNotificationResponseAsync().then((r) => {
      open(r);
      if (r) void Notifications.clearLastNotificationResponseAsync();
    });
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [ready]);
}
