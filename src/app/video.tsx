import { useQueryClient } from "@tanstack/react-query";
import { useEvent } from "expo";
import { Stack } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { Message, T } from "@/components/ui";
import { api } from "@/lib/api";

import { selectedVideo } from "@/lib/video";

/** Watched time goes to the report card and the streak; sent in small pieces so nothing is lost if the app closes. */
const REPORT_EVERY_SEC = 30;

export default function VideoScreen() {
  const [video] = useState(selectedVideo);
  const player = useVideoPlayer(video?.url ?? null, (p) => p.play());
  const { status } = useEvent(player, "statusChange", { status: player.status });
  useWatchTime(player, video?.funVideoId);

  if (!video || status === "error") {
    return (
      <Message
        icon="videocam-off"
        title="This video is not playing"
        text="Check your internet and try again. If it still does not play, please tell us."
        action={video ? { label: "Try again", onPress: () => void player.replaceAsync(video.url).then(() => player.play()) } : undefined}
      />
    );
  }
  if (video.vertical) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <Stack.Screen options={{ title: video.title, headerStyle: { backgroundColor: "#000" }, headerTintColor: "#fff", headerTitleStyle: { color: "#fff" } }} />
        <VideoView player={player} style={{ flex: 1 }} contentFit="contain" fullscreenOptions={{ enable: true }} />
        {video.subtitle ? (
          <T v="small" color="#ddd" style={{ padding: 16, textAlign: "center" }}>
            {video.subtitle}
          </T>
        ) : null}
      </View>
    );
  }
  return (
    <View style={{ flex: 1, padding: 16, gap: 16 }}>
      <VideoView player={player} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", borderRadius: 16 }} fullscreenOptions={{ enable: true }} />
      <T v="heading">{video.title}</T>
      {video.subtitle ? <T v="small">{video.subtitle}</T> : null}
    </View>
  );
}

function useWatchTime(player: ReturnType<typeof useVideoPlayer>, funVideoId: string | undefined) {
  const queryClient = useQueryClient();
  const pending = useRef(0);
  const started = useRef(false);
  useEffect(() => {
    const send = () => {
      const seconds = Math.min(120, pending.current);
      if (seconds < 1) return;
      pending.current -= seconds;
      const first = !started.current;
      started.current = true;
      api("/api/learn/activity", { body: { seconds, ...(funVideoId ? { funVideoId, started: first } : {}) } })
        .then(() => queryClient.invalidateQueries({ queryKey: ["streak"] }))
        .catch(() => {
          // Offline: keep the time for the next report.
          pending.current += seconds;
          started.current = !first;
        });
    };
    const tick = setInterval(() => {
      if (!player.playing) return;
      pending.current += 1;
      if (pending.current >= REPORT_EVERY_SEC) send();
    }, 1000);
    return () => {
      clearInterval(tick);
      send();
    };
  }, [player, funVideoId, queryClient]);
}

