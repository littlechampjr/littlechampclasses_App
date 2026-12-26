/**
 * Web stand-in for `@livekit/react-native` (see metro.config.js). Live video needs the phone app, so the room
 * says so instead of crashing the browser preview. Never used on Android or iOS.
 */
import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import { Message } from "@/components/ui";
import { C } from "@/lib/theme";

export const registerGlobals = () => {};
export const AudioSession = { startAudioSession: async () => {}, stopAudioSession: async () => {} };
export const isTrackReference = () => false;
export const useTracks = () => [];
export const useParticipants = () => [];
export const useConnectionState = () => "disconnected";
export const useLocalParticipant = () => ({ localParticipant: null });
export const useRoomContext = () => null;
export const VideoTrack = () => null;
export type TrackReference = never;

export function LiveKitRoom(_props: { children?: ReactNode; [key: string]: unknown }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Message
        icon="phone-portrait-outline"
        title="Your class is live"
        text="Live classes open in the Little Champ Junior app on your phone or tablet."
        action={{ label: "Go back", onPress: () => (router.canGoBack() ? router.back() : router.replace("/")) }}
      />
    </View>
  );
}
