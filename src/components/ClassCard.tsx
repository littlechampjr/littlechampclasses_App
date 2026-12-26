import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { Alert, Linking, Pressable, StyleSheet, View } from "react-native";
import { api, errorText, serverNow } from "@/lib/api";
import { C, subjectStyle } from "@/lib/theme";
import { openVideo } from "@/lib/video";
import type { ClassSession, ClassStatus, Phase } from "@/lib/types";
import { Button, Icon, T } from "./ui";

/** Used only while the live status has not loaded. */
export function phaseFromClock(s: ClassSession): Phase {
  const start = Date.parse(s.startsAt);
  const now = serverNow();
  if (now > start + (s.durationMinutes + 60) * 60_000) return "ended";
  return now >= start - 10 * 60_000 ? "lobby" : "upcoming";
}

export function ClassCard({ session, status }: { session: ClassSession; status?: ClassStatus }) {
  const phase = status?.phase ?? phaseFromClock(session);
  const { colors, icon } = subjectStyle(session.subject);
  const enter = () => router.push({ pathname: "/class/[id]", params: { id: session.id } });

  return (
    <View style={s.card}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.banner}>
        <Icon name={icon} size={92} color="rgba(255,255,255,0.16)" style={s.bannerIcon} />
        <View style={s.bannerTop}>
          <T v="small" color="#fff" style={s.subject}>
            {session.subject}
          </T>
          {phase === "live" ? (
            <View style={s.live}>
              <View style={s.liveDot} />
              <T v="small" color="#fff" style={{ fontSize: 12 }}>
                LIVE
              </T>
            </View>
          ) : null}
        </View>
        <T v="heading" color="#fff" numberOfLines={2} style={{ paddingRight: 70 }}>
          {session.title}
        </T>
        {session.teacherName ? (
          <T v="small" color="rgba(255,255,255,0.9)">
            with {session.teacherName}
          </T>
        ) : null}
      </LinearGradient>

      <View style={s.body}>
        <View style={s.meta}>
          <Icon name="time-outline" size={16} color={C.muted} />
          <T v="small">
            {session.startsAtLabel} · {session.durationLabel}
          </T>
        </View>

        {phase === "live" ? <Button title="Join now" icon="videocam" onPress={enter} /> : null}
        {phase === "lobby" ? (
          session.meetUrl ? (
            <Button title="Join on Google Meet" icon="videocam" onPress={() => void Linking.openURL(session.meetUrl!)} />
          ) : (
            <Button title="Enter waiting room" icon="enter-outline" onPress={enter} />
          )
        ) : null}
        {phase === "upcoming" ? (
          <View style={s.note}>
            <T v="small" color={C.brandDark}>
              You can enter 10 minutes before the class
            </T>
          </View>
        ) : null}
        {phase === "ended" ? (
          status?.recordingUrl ? (
            <Button title="Watch recording" kind="outline" icon="play-circle" onPress={() => openVideo({ title: session.title, url: status.recordingUrl })} />
          ) : (
            <View style={[s.note, { backgroundColor: "#F4F2EF" }]}>
              <T v="small">This class has ended</T>
            </View>
          )
        ) : null}

        {status?.attachments.map((a) => (
          <Pressable key={a.url} accessibilityRole="link" style={s.attachment} onPress={() => void openBrowserAsync(a.url)}>
            <Icon name="document-attach" size={18} color={C.sky} />
            <T v="strong" color={C.ink} numberOfLines={1} style={{ flex: 1, fontSize: 14 }}>
              {a.title}
            </T>
            <Icon name="chevron-forward" size={16} color={C.muted} />
          </Pressable>
        ))}

        {phase === "ended" && status?.attended ? <RatingStars sessionId={session.id} value={status.rating} /> : null}
      </View>
    </View>
  );
}

export function RatingStars({ sessionId, value, size = 28, color }: { sessionId: string; value: number | null; size?: number; color?: string }) {
  const queryClient = useQueryClient();
  const rate = useMutation({
    mutationFn: (stars: number) => api(`/api/live/sessions/${sessionId}/rating`, { body: { stars } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["statuses"] }),
    onError: (e) => Alert.alert("Could not save your rating", errorText(e)),
  });
  const shown = rate.isPending || rate.isSuccess ? rate.variables : (value ?? 0);
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Rate ${n} of 5 stars`} onPress={() => rate.mutate(n)}>
          <Icon name={n <= shown ? "star" : "star-outline"} size={size} color={C.gold} />
        </Pressable>
      ))}
      <T v="small" color={color} style={{ marginLeft: 6 }}>
        {shown ? "Thank you!" : "Rate this class"}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: "hidden" },
  banner: { padding: 16, gap: 4, minHeight: 120, justifyContent: "flex-end" },
  bannerIcon: { position: "absolute", right: -8, bottom: -10 },
  bannerTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  subject: { backgroundColor: "rgba(0,0,0,0.22)", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, overflow: "hidden" },
  live: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.red, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  body: { padding: 16, gap: 12 },
  meta: { flexDirection: "row", gap: 6, alignItems: "center" },
  note: { backgroundColor: C.brandSoft, borderRadius: 12, padding: 12, alignItems: "center" },
  attachment: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: C.skySoft, borderRadius: 12, padding: 12 },
});
