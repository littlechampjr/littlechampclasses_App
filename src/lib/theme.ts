export const C = {
  brand: "#F97316",
  brandDark: "#C2410C",
  brandSoft: "#FFF1E6",
  sky: "#0EA5E9",
  skySoft: "#E5F5FD",
  ink: "#1B1F3B",
  muted: "#6B7086",
  line: "#ECE7E1",
  bg: "#FFFBF7",
  card: "#FFFFFF",
  green: "#15803D",
  greenSoft: "#E3F6E9",
  red: "#DC2626",
  redSoft: "#FDE8E8",
  gold: "#F5B301",
  // Live classroom
  room: "#0F1020",
  roomCard: "#1C1E36",
  roomLine: "#33365A",
  roomText: "#F4F4FA",
  roomMuted: "#A3A6C2",
} as const;

/** The dark "classroom" accent used for live-class moments; the rest of the app stays light. */
export const N = {
  bg: "#0B1020",
  bg2: "#141B36",
  glass: "rgba(255,255,255,0.07)",
  glassStrong: "rgba(255,255,255,0.12)",
  line: "rgba(255,255,255,0.12)",
  text: "#FFFFFF",
  muted: "#A8B0C8",
  accent: "#FB923C",
  gradient: ["#0B1020", "#18153A", "#2A1A2E"] as [string, string, string],
} as const;

export const F = {
  semi: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  extra: "Nunito_800ExtraBold",
} as const;

/** One colour per subject, so children recognise a class before reading its name. */
export function subjectStyle(subject: string): { colors: [string, string]; icon: "calculator" | "book" | "flask" | "earth" | "sparkles" } {
  const s = subject.toLowerCase();
  if (s.includes("math")) return { colors: ["#3B82F6", "#1E40AF"], icon: "calculator" };
  if (s.includes("eng")) return { colors: ["#F97316", "#C2410C"], icon: "book" };
  if (s.includes("social") || s.includes("sst")) return { colors: ["#A855F7", "#6B21A8"], icon: "earth" };
  if (s.includes("sci") || s.includes("evs")) return { colors: ["#10B981", "#047857"], icon: "flask" };
  return { colors: ["#EC4899", "#9D174D"], icon: "sparkles" };
}
