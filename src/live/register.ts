import { registerGlobals } from "@livekit/react-native";
import { LogBox } from "react-native";

// LiveKit logs this each time a class ends; in development its banner covers the tab bar.
LogBox.ignoreLogs([/data channel .* closed unexpectedly/]);

registerGlobals();
