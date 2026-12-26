import { Stack, router } from "expo-router";
import { View } from "react-native";
import { Message } from "@/components/ui";
import { C } from "@/lib/theme";

/** An old reminder or a mistyped link: say so kindly and take the child home. */
export default function NotFound() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: "Not found" }} />
      <Message
        icon="compass-outline"
        title="This page is not here"
        text="It may have moved or ended. Let's go back to your classes."
        action={{ label: "Go home", onPress: () => router.replace("/") }}
      />
    </View>
  );
}
