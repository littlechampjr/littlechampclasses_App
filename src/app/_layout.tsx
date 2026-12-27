import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts } from "@expo-google-fonts/nunito";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as ScreenOrientation from "expo-screen-orientation";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useState } from "react";
import { AppState, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { BrandIntro } from "@/components/BrandIntro";
import { Message } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useReminderTaps } from "@/lib/reminders";
import { SessionProvider, useSession } from "@/lib/session";
import { C, F } from "@/lib/theme";

void SplashScreen.preventAutoHideAsync();
// No fade: the branded intro draws the same badge in the same place, so the hand-over is invisible.
SplashScreen.setOptions({ fade: false });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      // Retrying a refusal (403, 404…) only delays the message.
      retry: (count, e) => count < 2 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500),
    },
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold });
  useEffect(() => {
    // Only the live class may turn sideways.
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    const sub = AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
    return () => sub.remove();
  }, []);
  if (!fontsLoaded && !fontError) return null;
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <SessionProvider>
          <Screens />
        </SessionProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

function Screens() {
  const { status, user, retry } = useSession();
  const [intro, setIntro] = useState(true);
  const endIntro = useCallback(() => setIntro(false), []);
  // The system splash hands over to the branded intro straight away; the intro waits for the session.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  let body: React.ReactNode = null;
  if (status === "offline") {
    body = (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Message
          icon="cloud-offline"
          title="Can't reach Little Champ"
          text="Check your internet connection and try again."
          action={{ label: "Try again", onPress: retry }}
        />
      </View>
    );
  } else if (status !== "loading") {
    body = <Navigator ready={Boolean(user?.profileComplete)} signedIn={Boolean(user)} />;
  }
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {body}
      {intro ? <BrandIntro ready={status !== "loading"} onDone={endIntro} /> : null}
    </View>
  );
}

function Navigator({ ready, signedIn }: { ready: boolean; signedIn: boolean }) {
  useReminderTaps(ready);
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: C.bg },
          headerTitleStyle: { fontFamily: F.extra, color: C.ink },
          headerStyle: { backgroundColor: C.bg },
          headerShadowVisible: false,
          headerTintColor: C.brandDark,
          headerBackButtonDisplayMode: "minimal",
        }}
      >
        <Stack.Protected guard={ready}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="class/[id]" options={{ headerShown: false, gestureEnabled: false, contentStyle: { backgroundColor: C.room } }} />
          <Stack.Screen name="video" options={{ title: "Video" }} />
          <Stack.Screen name="chapter/[id]" options={{ title: "Chapter" }} />
          <Stack.Screen name="feedback" options={{ title: "Share feedback" }} />
          <Stack.Screen name="doubts" options={{ title: "Ask a doubt" }} />
          <Stack.Screen name="notices" options={{ title: "Notices" }} />
          <Stack.Screen name="meetings" options={{ title: "Parent-teacher meeting" }} />
          <Stack.Screen name="leaderboard" options={{ title: "Leaderboard" }} />
          <Stack.Screen name="tests" options={{ title: "Practice tests" }} />
          <Stack.Screen name="report-card" options={{ title: "Report card" }} />
          <Stack.Screen name="recordings" options={{ title: "Class videos" }} />
          <Stack.Screen name="fun-videos" options={{ title: "Quick Bites" }} />
          <Stack.Screen name="test/[id]" options={{ title: "Test" }} />
          <Stack.Screen name="attempt/[id]" options={{ headerShown: false, gestureEnabled: false }} />
          <Stack.Screen name="result/[id]" options={{ title: "Your result" }} />
          <Stack.Screen name="course/[slug]" options={{ title: "Program" }} />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !ready}>
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}
