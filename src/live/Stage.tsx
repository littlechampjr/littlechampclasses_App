import { VideoTrack, isTrackReference, useTracks, type TrackReference } from "@livekit/react-native";
import { RemoteTrackPublication, Track, VideoQuality } from "livekit-client";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Icon, T, type IconName } from "@/components/ui";
import { C } from "@/lib/theme";
import type { Classroom } from "./useClassroom";

export function isTeacher(metadata: string | undefined): boolean {
  try {
    return (JSON.parse(metadata ?? "{}") as { role?: string }).role === "teacher";
  } catch {
    return false;
  }
}

/** Teacher's shared screen (or camera) with the class controls on top. */
export function Stage({
  title,
  weakNetwork,
  fullscreen,
  onFullscreen,
  onLeave,
  onChat,
  unread,
  room,
}: {
  title: string;
  weakNetwork: boolean;
  fullscreen: boolean;
  onFullscreen: () => void;
  onLeave: () => void;
  onChat: () => void;
  unread: number;
  room: Classroom;
}) {
  const tracks = useTracks([Track.Source.ScreenShare, Track.Source.Camera]).filter(
    (t): t is TrackReference => isTrackReference(t) && isTeacher(t.participant.metadata),
  );
  const visible = tracks.filter((t) => !t.publication.isMuted);
  const screen = visible.find((t) => t.source === Track.Source.ScreenShare);
  const camera = visible.find((t) => t.source === Track.Source.Camera);
  const main = screen ?? camera;

  const [controls, setControls] = useState(true);
  useEffect(() => {
    if (!controls || !main) return;
    const t = setTimeout(() => setControls(false), 6000);
    return () => clearTimeout(t);
  }, [controls, main]);

  const [dataSaver, setDataSaver] = useState(false);
  const trackKey = tracks.map((t) => t.publication.trackSid).join();
  useEffect(() => {
    for (const t of tracks) {
      if (t.publication instanceof RemoteTrackPublication) {
        t.publication.setVideoQuality(dataSaver ? VideoQuality.LOW : VideoQuality.HIGH);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `tracks` is a new array on every render
  }, [dataSaver, trackKey]);

  const handUp = room.myHand !== "lowered";
  return (
    <View style={s.stage}>
      {main ? (
        <VideoTrack trackRef={main} style={StyleSheet.absoluteFill} objectFit="contain" />
      ) : (
        <View style={s.waiting}>
          <Icon name="easel-outline" size={44} color={C.roomMuted} />
          <T v="strong" color={C.roomText}>
            {"Your teacher's screen will appear here"}
          </T>
        </View>
      )}
      {screen && camera ? (
        <View style={s.pip}>
          <VideoTrack trackRef={camera} style={{ flex: 1 }} objectFit="cover" zOrder={1} />
        </View>
      ) : null}

      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel={controls ? "Hide controls" : "Show controls"}
        onPress={() => setControls((c) => !c)}
      />

      {controls || !main ? (
        <>
          <View style={s.topBar}>
            <Control icon="chevron-back" label="Leave class" onPress={onLeave} bare />
            <T v="strong" color="#fff" numberOfLines={1} style={{ flex: 1 }}>
              {title}
            </T>
            {weakNetwork ? <Icon name="cellular-outline" size={18} color={C.gold} accessibilityLabel="Weak internet" /> : null}
            <View style={s.live}>
              <T v="small" color="#fff" style={{ fontSize: 12 }}>
                LIVE
              </T>
            </View>
          </View>
          <View style={s.bar}>
            <Control
              icon={room.speaking ? "mic" : handUp ? "hand-left" : "hand-left-outline"}
              label={handUp ? "Lower hand" : "Raise hand"}
              active={handUp}
              onPress={() => void room.toggleHand()}
            />
            <Control icon="chatbubble-ellipses-outline" label="Chat" badge={unread} onPress={onChat} />
            <Control
              icon={dataSaver ? "leaf" : "leaf-outline"}
              label={dataSaver ? "Turn off data saver" : "Turn on data saver"}
              active={dataSaver}
              onPress={() => {
                setDataSaver((d) => !d);
                room.setNotice(dataSaver ? "Best video quality" : "Data saver on: video uses less internet");
              }}
            />
            <Control icon={fullscreen ? "contract" : "expand"} label={fullscreen ? "Exit full screen" : "Full screen"} onPress={onFullscreen} />
          </View>
        </>
      ) : null}
    </View>
  );
}

function Control({
  icon,
  label,
  onPress,
  active = false,
  bare = false,
  badge = 0,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  active?: boolean;
  bare?: boolean;
  badge?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [s.control, !bare && s.controlBg, active && { backgroundColor: C.brand }, pressed && { opacity: 0.7 }]}
    >
      <Icon name={icon} size={22} color="#fff" />
      {badge > 0 ? (
        <View style={s.badge}>
          <T v="small" color="#fff" style={{ fontSize: 10, lineHeight: 14 }}>
            {badge > 9 ? "9+" : badge}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  stage: { flex: 1, backgroundColor: "#000", overflow: "hidden" },
  waiting: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center", gap: 10, padding: 20 },
  pip: {
    position: "absolute",
    right: 10,
    bottom: 64,
    width: "24%",
    aspectRatio: 4 / 3,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.7)",
    backgroundColor: "#222",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingRight: 14,
    paddingVertical: 2,
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  live: { backgroundColor: C.red, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 1 },
  bar: { position: "absolute", bottom: 8, alignSelf: "center", flexDirection: "row", gap: 10 },
  control: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  controlBg: { backgroundColor: "rgba(20,20,35,0.72)" },
  badge: {
    position: "absolute",
    top: 2,
    right: 2,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    paddingHorizontal: 3,
    backgroundColor: C.red,
    alignItems: "center",
    justifyContent: "center",
  },
});
