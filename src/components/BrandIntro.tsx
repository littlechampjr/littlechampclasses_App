import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View } from "react-native";
import { C, F } from "@/lib/theme";

/** Shown right after the system splash: the same mascot badge, then the full logo and tagline fade in. */
const MIN_MS = 1400;

export function BrandIntro({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const [lift] = useState(() => new Animated.Value(0));
  const [reveal] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));
  const [minPassed, setMinPassed] = useState(false);
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    const t = setTimeout(() => setMinPassed(true), MIN_MS);
    Animated.parallel([
      Animated.timing(lift, { toValue: 1, duration: 520, delay: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(reveal, { toValue: 1, duration: 480, delay: 520, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start();
    return () => clearTimeout(t);
  }, [lift, reveal]);

  useEffect(() => {
    if (!ready || !minPassed) return;
    Animated.timing(fade, { toValue: 0, duration: reduce ? 0 : 280, useNativeDriver: true }).start(() => onDone());
  }, [ready, minPassed, reduce, fade, onDone]);

  const badgeY = lift.interpolate({ inputRange: [0, 1], outputRange: [0, -70] });
  const textY = reveal.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.root, { opacity: fade }]} accessibilityLabel="Little Champ Junior">
      <View style={s.center}>
        <Animated.View style={{ transform: [{ translateY: reduce ? 0 : badgeY }] }}>
          <Image source={require("@assets/splash-mascot.png")} style={s.badge} contentFit="contain" />
        </Animated.View>
        <Animated.View style={[s.brand, { opacity: reveal, transform: [{ translateY: reduce ? 0 : textY }] }]}>
          <Image source={require("@assets/logo.png")} style={s.logo} contentFit="contain" />
          <Text style={s.tag}>Live classes for Class 1 to 8</Text>
        </Animated.View>
      </View>
      <Animated.Text style={[s.foot, { opacity: reveal }]}>Learn · Ask · Play</Animated.Text>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  root: { backgroundColor: C.bg, zIndex: 10 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  // Same size and place as the Android system splash icon, so the hand-over is seamless.
  badge: { width: 240, height: 240 },
  brand: { position: "absolute", top: "50%", marginTop: 70, alignItems: "center", width: "100%" },
  logo: { width: 250, height: 60 },
  tag: { marginTop: 10, fontFamily: F.bold, fontSize: 15, color: C.muted },
  foot: { position: "absolute", bottom: 48, alignSelf: "center", fontFamily: F.bold, fontSize: 13, letterSpacing: 1, color: C.brand },
});
