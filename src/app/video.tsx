import { useEvent } from "expo";
import { VideoView, useVideoPlayer } from "expo-video";
import { useState } from "react";
import { View } from "react-native";
import { Message, T } from "@/components/ui";
import { selectedVideo } from "@/lib/video";

export default function VideoScreen() {
  const [video] = useState(selectedVideo);
  const player = useVideoPlayer(video?.url ?? null, (p) => p.play());
  const { status } = useEvent(player, "statusChange", { status: player.status });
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
  return (
    <View style={{ flex: 1, padding: 16, gap: 16 }}>
      <VideoView player={player} style={{ width: "100%", aspectRatio: 16 / 9, backgroundColor: "#000", borderRadius: 16 }} fullscreenOptions={{ enable: true }} />
      <T v="heading">{video.title}</T>
    </View>
  );
}
