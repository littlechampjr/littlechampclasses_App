import Ionicons from "@expo/vector-icons/Ionicons";
import { router, type Href } from "expo-router";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { ActivityIndicator, Animated, Pressable, StyleSheet, Text, View, type DimensionValue, type StyleProp, type TextProps, type ViewStyle } from "react-native";
import { C, F, N } from "@/lib/theme";

const variants = StyleSheet.create({
  title: { fontFamily: F.extra, fontSize: 24, lineHeight: 31, color: C.ink },
  heading: { fontFamily: F.extra, fontSize: 18, lineHeight: 24, color: C.ink },
  body: { fontFamily: F.semi, fontSize: 15, lineHeight: 22, color: C.ink },
  strong: { fontFamily: F.bold, fontSize: 15, lineHeight: 21, color: C.ink },
  small: { fontFamily: F.semi, fontSize: 13, lineHeight: 18, color: C.muted },
});

export function T({ v = "body", color, style, ...rest }: TextProps & { v?: keyof typeof variants; color?: string }) {
  return <Text maxFontSizeMultiplier={1.25} {...rest} style={[variants[v], color ? { color } : null, style]} />;
}

export type IconName = ComponentProps<typeof Ionicons>["name"];
export { Ionicons as Icon };

export function Button({
  title,
  onPress,
  kind = "primary",
  icon,
  busy = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  /** `ghost` is the outline button for dark sections. */
  kind?: "primary" | "outline" | "danger" | "ghost";
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const off = disabled || busy;
  const fg = kind === "outline" ? C.brandDark : "#fff";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        kind === "primary" && { backgroundColor: C.brand },
        kind === "danger" && { backgroundColor: C.red },
        kind === "outline" && { borderWidth: 1.5, borderColor: C.brand, backgroundColor: C.card },
        kind === "ghost" && { borderWidth: 1.5, borderColor: N.line, backgroundColor: N.glass },
        off && { opacity: 0.5 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <T v="strong" color={fg}>
        {title}
      </T>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[s.chip, selected && { backgroundColor: C.brand, borderColor: C.brand }]}
    >
      <T v="strong" color={selected ? "#fff" : C.ink} style={{ fontSize: 14 }}>
        {label}
      </T>
    </Pressable>
  );
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={C.brand} />
    </View>
  );
}

/** A soft pulsing block shown in place of content while it loads, so the screen keeps its shape. */
export function Skeleton({
  height,
  width = "100%",
  radius = 16,
  dark = false,
  style,
}: {
  height: number;
  width?: DimensionValue;
  radius?: number;
  dark?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [pulse] = useState(() => new Animated.Value(0.55));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ height, width, borderRadius: radius, backgroundColor: dark ? N.glassStrong : "#EFE8E0", opacity: pulse }, style]}
    />
  );
}

/** A section title with an optional link on the right. */
export function SectionHeader({ title, action, to, color = C.ink }: { title: string; action?: string; to?: Href; color?: string }) {
  return (
    <View style={s.sectionHeader}>
      <T v="heading" color={color} style={{ flex: 1 }}>
        {title}
      </T>
      {action && to ? (
        <Pressable hitSlop={8} accessibilityRole="button" onPress={() => router.navigate(to)}>
          <T v="strong" color={C.brandDark}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Message({
  icon,
  title,
  text,
  action,
}: {
  icon: IconName;
  title: string;
  text?: string;
  action?: { label: string; onPress: () => void };
}) {
  return (
    <View style={s.center}>
      <View style={s.messageIcon}>
        <Ionicons name={icon} size={30} color={C.brand} />
      </View>
      <T v="heading" style={{ textAlign: "center" }}>
        {title}
      </T>
      {text ? (
        <T v="small" style={{ textAlign: "center", fontSize: 14, lineHeight: 20, maxWidth: 300 }}>
          {text}
        </T>
      ) : null}
      {action ? <Button title={action.label} onPress={action.onPress} style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <View accessibilityRole="alert" style={s.error}>
      <Ionicons name="alert-circle" size={18} color={C.red} />
      <T v="small" color={C.red} style={{ flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 },
  chip: {
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  center: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 10 },
  messageIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: C.brandSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  error: { flexDirection: "row", gap: 8, backgroundColor: C.redSoft, borderRadius: 12, padding: 12, alignItems: "center" },
});
