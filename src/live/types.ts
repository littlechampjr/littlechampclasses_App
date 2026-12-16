import type { Phase } from "@/lib/types";

export type ChatMessage = {
  id: string;
  userId: string;
  name: string;
  role: "teacher" | "student";
  text: string;
};

export type HandStatus = "raised" | "speaking" | "lowered";
export type Hand = { userId: string; name: string; status: HandStatus };

export type Poll = {
  id: string;
  question: string;
  options: string[];
  durationSec: number;
  remainingMs: number;
};

export type PollResult = {
  pollId: string;
  question: string;
  options: string[];
  correctIndex: number;
  counts: number[];
  fastest: { rank: number; userId: string; name: string; timeMs: number }[];
  me: { optionIndex: number; correct: boolean; timeMs: number; rank: number | null } | null;
};

export type LeaderRow = { rank: number; userId: string; name: string; attempted: number; correct: number; avgTimeMs: number };
export type Leaderboard = { totalPolls: number; top: LeaderRow[]; me: LeaderRow | null };

export type ClassState = {
  phase: Phase;
  chatEnabled: boolean;
  messages: ChatMessage[];
  hands: Hand[];
  poll: (Poll & { answered: boolean }) | null;
};

export type ClassEvent =
  | { type: "chat"; message: ChatMessage }
  | { type: "chat_deleted"; messageId: string }
  | { type: "hand"; userId: string; name: string; status: HandStatus }
  | { type: "poll_started"; poll: Poll }
  | { type: "poll_closed"; pollId: string }
  | { type: "settings"; chatEnabled: boolean }
  | { type: "ended" };

export type JoinResponse = {
  phase: Phase;
  session: { id: string; title: string; subject: string; teacherName: string; startsAt: string; durationMinutes: number };
  connection: { url: string; token: string } | null;
};
