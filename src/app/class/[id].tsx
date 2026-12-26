import { LinearGradient } from "expo-linear-gradient";
import { AudioSession, LiveKitRoom, useConnectionState } from "@livekit/react-native";
import { useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import * as ScreenOrientation from "expo-screen-orientation";
import { StatusBar } from "expo-status-bar";
import { ConnectionState } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RatingStars } from "@/components/ClassCard";
import { Button, Icon, Loading, Message, T, type IconName } from "@/components/ui";
import { ApiError, api, errorText, serverNow } from "@/lib/api";
import { useClassStatuses } from "@/lib/queries";
import { useSession } from "@/lib/session";
import { C, N, subjectStyle } from "@/lib/theme";
import { Stage } from "@/live/Stage";
import { Chat, LeaderboardPanel, People, PollPanel, ResultPanel } from "@/live/panels";
import type { JoinResponse } from "@/live/types";
import { useClassroom } from "@/live/useClassroom";

const LOBBY_POLL_MS = 5000;
const HEARTBEAT_MS = 60_000;

type ViewState =
  | { kind: "loading" }
  | { kind: "error"; text: string; canRetry: boolean }
  | { kind: "joined"; join: JoinResponse }
  | { kind: "dropped"; join: JoinResponse };

const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

export default function ClassScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [view, setView] = useState<ViewState>({ kind: "loading" });
  const mounted = useRef(true);
  const attended = useRef(false);

  const join = useCallback(async () => {
    try {
      const r = await api<JoinResponse>(`/api/live/sessions/${id}/join`, { method: "POST" });
      if (!mounted.current) return;
      if (r.connection) attended.current = true;
      setView({ kind: "joined", join: r });
    } catch (e) {
      if (!mounted.current) return;
      const offline = e instanceof ApiError && (e.status === 0 || e.status >= 500);
      // A child already waiting should keep waiting through a network blip.
      setView((v) => (offline && v.kind === "joined" && !v.join.connection ? v : { kind: "error", text: errorText(e), canRetry: offline }));
    }
  }, [id]);

  useEffect(() => {
    mounted.current = true;
    void join();
    return () => {
      mounted.current = false;
      void queryClient.invalidateQueries({ queryKey: ["statuses"] });
      void queryClient.invalidateQueries({ queryKey: ["progress"] });
    };
  }, [join, queryClient]);

  const waiting = view.kind === "joined" && !view.join.connection && view.join.phase !== "ended";
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => void join(), LOBBY_POLL_MS);
    return () => clearInterval(t);
  }, [waiting, join]);

  /**
   * The server decides what a disconnect meant (class over, removed, or just the network). It never
   * rejoins by itself: the same child on two phones would otherwise keep kicking each other out.
   */
  const onDisconnected = useCallback(async () => {
    if (!mounted.current) return;
    try {
      const r = await api<JoinResponse>(`/api/live/sessions/${id}/join`, { method: "POST" });
      if (mounted.current) setView(r.phase === "ended" ? { kind: "joined", join: r } : { kind: "dropped", join: r });
    } catch (e) {
      if (mounted.current) setView({ kind: "error", text: errorText(e), canRetry: !(e instanceof ApiError && e.status === 403) });
    }
  }, [id]);

  if (view.kind === "loading") return <Loading />;
  if (view.kind === "error") {
    return (
      <Light>
        <Message
          icon="alert-circle"
          title="Could not open the class"
          text={view.text}
          action={view.canRetry ? { label: "Try again", onPress: () => void join() } : { label: "Go back", onPress: leave }}
        />
      </Light>
    );
  }
  if (view.kind === "dropped") {
    return (
      <Light>
        <Message
          icon="cloud-offline"
          title="You left the class"
          text="Your internet dropped, or the class was opened on another phone."
          action={{ label: "Join again", onPress: () => void join() }}
        />
      </Light>
    );
  }
  if (view.join.phase === "ended") return <Ended id={id} title={view.join.session.title} canRate={attended.current} />;
  if (!view.join.connection) return <Lobby join={view.join} />;
  return (
    <LiveKitRoom
      key={view.join.connection.token}
      serverUrl={view.join.connection.url}
      token={view.join.connection.token}
      connect
      audio={false}
      video={false}
      options={{ adaptiveStream: { pixelDensity: "screen" } }}
      onDisconnected={() => void onDisconnected()}
      onError={() => void onDisconnected()}
    >
      <Room id={id} title={view.join.session.title} />
    </LiveKitRoom>
  );
}

function Light({ children }: { children: React.ReactNode }) {
  return <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>{children}</SafeAreaView>;
}

function DarkScreen({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient colors={N.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1 }}>
      <StatusBar style="light" />
      <SafeAreaView style={s.lobby}>{children}</SafeAreaView>
    </LinearGradient>
  );
}

function Lobby({ join }: { join: JoinResponse }) {
  useKeepAwake();
  const [now, setNow] = useState(serverNow());
  useEffect(() => {
    const t = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.round((Date.parse(join.session.startsAt) - now) / 1000));
  const { colors, icon } = subjectStyle(join.session.subject);
  return (
    <DarkScreen>
      <View style={s.pill}>
        <View style={s.pulseDot} />
        <T v="small" color={N.accent} style={{ fontSize: 11, letterSpacing: 1 }}>
          WAITING ROOM
        </T>
      </View>
      <LinearGradient colors={colors} style={s.lobbyIcon}>
        <Icon name={icon} size={40} color="#fff" />
      </LinearGradient>
      <T v="small" color={N.muted}>
        {join.session.subject}
        {join.session.teacherName ? ` · with ${join.session.teacherName}` : ""}
      </T>
      <T v="title" color="#fff" style={{ textAlign: "center" }}>
        {join.session.title}
      </T>
      <View style={s.countdown}>
        <T v="small" color={N.muted} style={{ textAlign: "center", letterSpacing: 1, fontSize: 12 }}>
          {left > 0 ? "CLASS STARTS IN" : "ALMOST THERE"}
        </T>
        <T v="title" color="#fff" style={{ textAlign: "center", fontSize: 34, lineHeight: 42 }}>
          {left > 0
            ? `${left >= 3600 ? `${Math.floor(left / 3600)}h ` : ""}${Math.floor((left % 3600) / 60)}:${String(left % 60).padStart(2, "0")}`
            : "Waiting for your teacher"}
        </T>
        <T v="small" color={N.muted} style={{ textAlign: "center" }}>
          Stay here. The class opens by itself when your teacher starts.
        </T>
      </View>
      <View style={s.tips}>
        <Tip icon="hand-left" text="Raise your hand to speak in class" />
        <Tip icon="flash" text="Answer quizzes to climb the leaderboard" />
        <Tip icon="headset" text="Keep earphones ready for clear sound" />
      </View>
      <Button title="Go back" kind="ghost" onPress={leave} style={{ alignSelf: "stretch" }} />
    </DarkScreen>
  );
}

function Tip({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={s.tip}>
      <Icon name={icon} size={18} color={N.accent} />
      <T v="small" color="#E6E9F5" style={{ flex: 1, fontSize: 14 }}>
        {text}
      </T>
    </View>
  );
}

function Ended({ id, title, canRate: joinedNow }: { id: string; title: string; canRate: boolean }) {
  // The server remembers attendance and the rating, so they still show when the class is reopened later.
  const status = useClassStatuses([id]).data?.[id];
  const canRate = joinedNow || Boolean(status?.attended);
  return (
    <DarkScreen>
      <View style={[s.lobbyIcon, { backgroundColor: C.green }]}>
        <Icon name="checkmark" size={44} color="#fff" />
      </View>
      <T v="title" color="#fff" style={{ textAlign: "center" }}>
        Class finished
      </T>
      <T v="small" color={N.muted} style={{ textAlign: "center" }}>
        {title}
      </T>
      {canRate ? (
        <View style={s.countdown}>
          <T v="strong" color="#fff" style={{ textAlign: "center" }}>
            How was your class?
          </T>
          <RatingStars key={status?.rating ?? "none"} sessionId={id} value={status?.rating ?? null} size={34} color={N.muted} />
        </View>
      ) : null}
      <T v="small" color={N.muted} style={{ textAlign: "center" }}>
        The recording and notes will be in Class videos.
      </T>
      <Button title="Done" onPress={leave} style={{ alignSelf: "stretch" }} />
    </DarkScreen>
  );
}

type Tab = "people" | "chat" | "board";
const TABS: { id: Tab; label: string }[] = [
  { id: "people", label: "Class" },
  { id: "chat", label: "Chat" },
  { id: "board", label: "Leaderboard" },
];

function Room({ id, title }: { id: string; title: string }) {
  useKeepAwake();
  const { user } = useSession();
  const myId = user?.id ?? "";
  const room = useClassroom(id, myId);
  const connection = useConnectionState();
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const [tab, setTab] = useState<Tab>("people");
  const [side, setSide] = useState(false);

  useEffect(() => {
    void AudioSession.startAudioSession();
    return () => void AudioSession.stopAudioSession();
  }, []);

  useEffect(() => {
    const beat = () => void api(`/api/live/sessions/${id}/heartbeat`, { method: "POST" }).catch(() => {});
    const t = setInterval(beat, HEARTBEAT_MS);
    return () => {
      clearInterval(t);
      beat(); // counts the last part-minute
    };
  }, [id]);

  const fullscreen = useCallback((on: boolean) => {
    void ScreenOrientation.lockAsync(on ? ScreenOrientation.OrientationLock.LANDSCAPE : ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);
  useEffect(() => () => fullscreen(false), [fullscreen]);

  const askLeave = useCallback(() => {
    Alert.alert("Leave the class?", "You can join again while it is live.", [
      { text: "Stay", style: "cancel" },
      { text: "Leave", style: "destructive", onPress: leave },
    ]);
  }, []);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (landscape) fullscreen(false);
      else askLeave();
      return true;
    });
    return () => sub.remove();
  }, [landscape, askLeave, fullscreen]);

  const chatOpen = tab === "chat" && (!landscape || side);
  const [seen, setSeen] = useState(0);
  const count = room.messages.length;
  if (chatOpen && seen !== count) setSeen(count);

  const quiz = room.poll ? (
    <PollPanel key={room.poll.id} poll={room.poll} onAnswer={(i) => void room.answer(i)} />
  ) : room.result ? (
    <ResultPanel key={room.result.pollId} result={room.result} sessionId={id} myId={myId} onClose={room.closeResult} />
  ) : null;

  const tabs = (
    <View style={{ flex: 1 }}>
      <View style={s.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable
            key={t.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === t.id }}
            onPress={() => setTab(t.id)}
            style={[s.tab, tab === t.id && { borderBottomColor: C.brand }]}
          >
            <T v="strong" color={tab === t.id ? "#fff" : C.roomMuted} style={{ fontSize: 14 }}>
              {t.label}
            </T>
          </Pressable>
        ))}
      </View>
      {tab === "people" ? <People room={room} myId={myId} /> : tab === "chat" ? <Chat room={room} myId={myId} /> : <LeaderboardPanel sessionId={id} myId={myId} />}
      {/* The controls on the video hide themselves, so the main one also stays here where a child can find it. */}
      {!landscape && !room.speaking && tab !== "chat" ? (
        <View style={s.handBar}>
          <Button
            title={room.myHand === "lowered" ? "Raise hand" : "Lower hand"}
            icon={room.myHand === "lowered" ? "hand-left-outline" : "hand-left"}
            kind={room.myHand === "lowered" ? "primary" : "outline"}
            onPress={() => void room.toggleHand()}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.room }}>
      <StatusBar style="light" hidden={landscape} />
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, flexDirection: landscape ? "row" : "column" }}>
        <View style={landscape ? { flex: 1 } : { width: "100%", aspectRatio: 16 / 10 }}>
          <Stage
            title={title}
            weakNetwork={connection === ConnectionState.Reconnecting || connection === ConnectionState.SignalReconnecting}
            fullscreen={landscape}
            onFullscreen={() => fullscreen(!landscape)}
            onLeave={askLeave}
            onChat={() => {
              setSide(landscape ? !(side && tab === "chat") : false);
              setTab("chat");
            }}
            unread={Math.max(0, count - seen)}
            room={room}
          />
        </View>
        {room.speaking ? (
          <View style={s.speaking}>
            <Icon name="mic" size={18} color="#fff" />
            <T v="strong" color="#fff" style={{ flex: 1 }}>
              Everyone can hear you
            </T>
            <Pressable hitSlop={10} accessibilityRole="button" onPress={() => void room.toggleHand()}>
              <T v="strong" color="#fff" style={{ textDecorationLine: "underline" }}>
                {"I'm done"}
              </T>
            </Pressable>
          </View>
        ) : null}
        {landscape ? (quiz || side ? <View style={s.side}>{quiz ?? tabs}</View> : null) : <View style={{ flex: 1 }}>{quiz ?? tabs}</View>}
      </KeyboardAvoidingView>
      {room.notice || connection === ConnectionState.Reconnecting ? (
        <View style={s.notice} pointerEvents="none" accessibilityLiveRegion="polite">
          <T v="strong" color="#fff" style={{ textAlign: "center", fontSize: 14 }}>
            {connection === ConnectionState.Reconnecting ? "Reconnecting…" : room.notice}
          </T>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  lobby: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 12 },
  lobbyIcon: { width: 84, height: 84, borderRadius: 26, backgroundColor: C.brand, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  countdown: { backgroundColor: N.glass, borderWidth: 1, borderColor: N.line, borderRadius: 20, padding: 18, gap: 6, alignSelf: "stretch", alignItems: "center", marginVertical: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(251,146,60,0.14)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, marginBottom: 4 },
  pulseDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: N.accent },
  tips: { alignSelf: "stretch", gap: 8, marginBottom: 8 },
  tip: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: N.glass, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11 },
  tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.roomLine },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: "transparent" },
  handBar: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.roomLine },
  side: { width: 320, borderLeftWidth: 1, borderLeftColor: C.roomLine },
  speaking: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.green, paddingHorizontal: 16, paddingVertical: 10 },
  notice: {
    position: "absolute",
    bottom: 84,
    alignSelf: "center",
    maxWidth: "88%",
    backgroundColor: "rgba(10,10,20,0.94)",
    borderColor: C.roomLine,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
});
