import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { C, subjectStyle } from "@/lib/theme";
import type { Challenge, FunVideo, Streak } from "@/lib/types";
import { openVideo } from "@/lib/video";
import { Button, Card, Icon, T } from "./ui";

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;

export function playFunVideo(v: FunVideo) {
  openVideo({ title: v.title, url: v.videoUrl, funVideoId: v.id, vertical: v.kind === "bite", subtitle: v.subject });
}

/** Days in a row, with this week's days ticked. */
export function StreakCard({ streak, compact = false }: { streak: Streak; compact?: boolean }) {
  const left = Math.max(1, streak.minutesNeeded - streak.minutesToday);
  return (
    <LinearGradient colors={["#FFB347", "#F97316"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.streak}>
      <View style={s.streakTop}>
        <View style={s.flame}>
          <Icon name="flame" size={30} color={C.brand} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="title" color="#fff">
            {streak.current === 0 ? "Start a streak!" : `${streak.current}-day streak`}
          </T>
          <T v="small" color="rgba(255,255,255,0.95)">
            {streak.activeToday
              ? "Today is done. See you tomorrow!"
              : `Learn ${left} more ${left === 1 ? "minute" : "minutes"} today${streak.current > 0 ? " to keep it going" : ""}`}
          </T>
        </View>
        {streak.best > 0 ? (
          <View style={s.best}>
            <T v="small" color="#fff" style={{ fontSize: 11 }}>
              BEST
            </T>
            <T v="strong" color="#fff">
              {streak.best}
            </T>
          </View>
        ) : null}
      </View>
      {compact ? null : (
        <View style={s.week}>
          {streak.week.map((d) => (
            <View key={d.ymd} style={{ alignItems: "center", gap: 4 }} accessibilityLabel={`${d.weekdayShort}${d.active ? ", learned" : ""}`}>
              <View style={[s.dayDot, d.active && s.dayDone, d.isToday && !d.active && s.dayToday]}>
                {d.active ? <Icon name="checkmark" size={16} color={C.brand} /> : null}
              </View>
              <T v="small" color="#fff" style={{ fontSize: 11 }}>
                {d.weekdayShort.charAt(0)}
              </T>
            </View>
          ))}
        </View>
      )}
    </LinearGradient>
  );
}

export function ChallengeCard({ challenge }: { challenge: Challenge | null }) {
  if (!challenge) {
    return (
      <Card style={[s.challenge, { backgroundColor: "#F4F2EF" }]}>
        <Icon name="extension-puzzle" size={30} color={C.muted} />
        <View style={{ flex: 1 }}>
          <T v="strong">Daily Challenge</T>
          <T v="small">A new challenge comes every day. Check back tomorrow!</T>
        </View>
      </Card>
    );
  }
  const { colors } = subjectStyle(challenge.subject);
  return (
    <LinearGradient colors={["#312E81", "#4338CA"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.challengeHero}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={[s.pill, { backgroundColor: colors[0] }]}>
          <T v="small" color="#fff" style={{ fontSize: 12 }}>
            {challenge.subject || "Mixed"}
          </T>
        </View>
        <T v="small" color="#C7D2FE">
          {challenge.questionCount} questions · {challenge.durationMins} min
        </T>
      </View>
      <T v="title" color="#fff">
        {challenge.title}
      </T>
      {challenge.done ? (
        <View style={{ gap: 10 }}>
          <View style={s.doneRow}>
            <Icon name="checkmark-circle" size={22} color="#86EFAC" />
            <T v="strong" color="#fff">
              Done! You scored {challenge.bestAccuracyPct ?? 0}%
            </T>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {challenge.bestAttemptId ? (
              <Button
                title="See answers"
                kind="outline"
                style={{ flex: 1 }}
                onPress={() => router.push({ pathname: "/result/[id]", params: { id: challenge.bestAttemptId! } })}
              />
            ) : null}
            <Button title="Try again" style={{ flex: 1 }} onPress={() => router.push({ pathname: "/test/[id]", params: { id: challenge.id } })} />
          </View>
        </View>
      ) : (
        <Button title="Start challenge" icon="flash" onPress={() => router.push({ pathname: "/test/[id]", params: { id: challenge.id } })} />
      )}
    </LinearGradient>
  );
}

function Poster({ video, style, iconSize, playSize = 44 }: { video: FunVideo; style: object; iconSize: number; playSize?: number }) {
  const { colors, icon } = subjectStyle(video.subject);
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[style, { overflow: "hidden" }]}>
      <Icon name={icon} size={iconSize} color="rgba(255,255,255,0.2)" style={{ position: "absolute", right: -10, bottom: -10 }} />
      {video.thumbnailUrl ? <Image source={video.thumbnailUrl} style={StyleSheet.absoluteFill} contentFit="cover" cachePolicy="memory-disk" transition={150} recyclingKey={video.id} /> : null}
      <View style={[s.play, { width: playSize, height: playSize, borderRadius: playSize / 2 }]}>
        <Icon name="play" size={playSize * 0.45} color={C.brandDark} style={{ marginLeft: 3 }} />
      </View>
    </LinearGradient>
  );
}

/** Upright card for a Quick Bite. */
export function BiteTile({ video, width = 132 }: { video: FunVideo; width?: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Play ${video.title}`}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.85 }]}
      onPress={() => playFunVideo(video)}
    >
      <Poster video={video} style={[s.bite, { width, height: width * 1.55 }]} iconSize={80} />
      <View style={s.duration}>
        <T v="small" color="#fff" style={{ fontSize: 11 }}>
          {clock(video.durationSec)}
        </T>
      </View>
      <T v="strong" numberOfLines={2} style={{ marginTop: 8, fontSize: 14 }}>
        {video.title}
      </T>
    </Pressable>
  );
}

export function WonderHero({ video }: { video: FunVideo }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Play ${video.title}`} style={({ pressed }) => pressed && { opacity: 0.9 }} onPress={() => playFunVideo(video)}>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        <Poster video={video} style={s.wonder} iconSize={140} />
        <View style={{ padding: 14, gap: 2 }}>
          <T v="heading">{video.title}</T>
          <T v="small">
            {video.subject ? `${video.subject} · ` : ""}
            {clock(video.durationSec)}
          </T>
        </View>
      </Card>
    </Pressable>
  );
}

export function WonderRow({ video }: { video: FunVideo }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Play ${video.title}`} style={({ pressed }) => pressed && { opacity: 0.85 }} onPress={() => playFunVideo(video)}>
      <Card style={s.row}>
        <Poster video={video} style={s.rowThumb} iconSize={50} playSize={30} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="strong" numberOfLines={2}>
            {video.title}
          </T>
          <T v="small">{clock(video.durationSec)}</T>
        </View>
      </Card>
    </Pressable>
  );
}

const s = StyleSheet.create({
  streak: { borderRadius: 22, padding: 16, gap: 14 },
  streakTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  flame: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  best: { alignItems: "center", backgroundColor: "rgba(0,0,0,0.15)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4 },
  week: { flexDirection: "row", justifyContent: "space-between" },
  dayDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center" },
  dayDone: { backgroundColor: "#fff", borderColor: "#fff" },
  dayToday: { borderColor: "#fff", borderStyle: "dashed" },
  challenge: { flexDirection: "row", alignItems: "center", gap: 14 },
  challengeHero: { borderRadius: 22, padding: 18, gap: 12 },
  pill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bite: { borderRadius: 18, alignItems: "center", justifyContent: "center" },
  duration: { position: "absolute", top: 8, right: 8, backgroundColor: "rgba(0,0,0,0.55)", borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1 },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.92)", alignItems: "center", justifyContent: "center" },
  wonder: { height: 180, alignItems: "center", justifyContent: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10 },
  rowThumb: { width: 96, height: 60, borderRadius: 12, alignItems: "center", justifyContent: "center" },
});
