import { useParticipants } from "@livekit/react-native";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { Button, Icon, T } from "@/components/ui";
import { api, errorText } from "@/lib/api";
import { C, F } from "@/lib/theme";
import { isTeacher } from "./Stage";
import type { Leaderboard, PollResult } from "./types";
import type { ActivePoll, Classroom } from "./useClassroom";

const AVATARS = ["#F97316", "#0EA5E9", "#10B981", "#A855F7", "#EC4899", "#EAB308"];
const avatarColor = (id: string) => AVATARS[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATARS.length]!;
const seconds = (ms: number) => `${(ms / 1000).toFixed(2)}s`;

export function People({ room, myId }: { room: Classroom; myId: string }) {
  const people = useParticipants();
  const hand = (id: string) => room.hands.find((h) => h.userId === id)?.status;
  // Teacher, then me, then children with a hand up, so the useful tiles are always on screen.
  const weight = (p: (typeof people)[number]) =>
    isTeacher(p.metadata) ? 0 : p.identity === myId ? 1 : hand(p.identity) ? 2 : 3;
  const sorted = [...people].sort((a, b) => weight(a) - weight(b));
  return (
    <FlatList
      data={sorted}
      numColumns={3}
      keyExtractor={(p) => p.identity}
      contentContainerStyle={s.people}
      columnWrapperStyle={{ gap: 10 }}
      renderItem={({ item: p }) => {
        const status = hand(p.identity);
        return (
          <View style={[s.person, p.isSpeaking && { borderColor: C.brand }]}>
            <View style={[s.avatar, { backgroundColor: avatarColor(p.identity) }]}>
              <T v="heading" color="#fff">
                {(p.name || "?").charAt(0).toUpperCase()}
              </T>
            </View>
            <T v="small" color={C.roomText} numberOfLines={1}>
              {p.identity === myId ? "You" : p.name}
            </T>
            {isTeacher(p.metadata) ? (
              <T v="small" color={C.gold} style={{ fontSize: 11 }}>
                Teacher
              </T>
            ) : null}
            <View style={s.personState}>
              {status === "raised" ? (
                <Icon name="hand-left" size={16} color={C.gold} accessibilityLabel="Hand raised" />
              ) : (
                <Icon name={p.isMicrophoneEnabled ? "mic" : "mic-off"} size={14} color={p.isMicrophoneEnabled ? "#4ADE80" : C.roomMuted} />
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

export function Chat({ room, myId }: { room: Classroom; myId: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList>(null);

  const send = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    try {
      await room.send(value);
      setText("");
    } catch (e) {
      room.setNotice(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        ref={list}
        data={[...room.messages].reverse()}
        inverted={room.messages.length > 0}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 14, gap: 10, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <Icon name="chatbubbles-outline" size={32} color={C.roomMuted} />
            <T v="small" color={C.roomMuted}>
              Ask a question or say hello!
            </T>
          </View>
        }
        renderItem={({ item: m }) => {
          const mine = m.userId === myId;
          return (
            <View style={[s.bubble, mine && s.mine, m.role === "teacher" && s.teacherBubble]}>
              {mine ? null : (
                <T v="small" color={m.role === "teacher" ? C.gold : "#8FD3FF"} style={{ fontSize: 12 }}>
                  {m.name}
                  {m.role === "teacher" ? " · Teacher" : ""}
                </T>
              )}
              <T color="#fff" style={{ fontSize: 14, lineHeight: 20 }}>
                {m.text}
              </T>
            </View>
          );
        }}
      />
      {room.chatEnabled ? (
        <View style={s.composer}>
          <TextInput
            style={s.input}
            value={text}
            onChangeText={setText}
            maxLength={300}
            placeholder="Type your question"
            placeholderTextColor={C.roomMuted}
            returnKeyType="send"
            submitBehavior="submit"
            onSubmitEditing={() => void send()}
            accessibilityLabel="Chat message"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            disabled={!text.trim() || busy}
            onPress={() => void send()}
            style={[s.send, (!text.trim() || busy) && { opacity: 0.4 }]}
          >
            <Icon name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      ) : (
        <View style={[s.composer, { justifyContent: "center" }]}>
          <T v="small" color={C.roomMuted}>
            Chat is paused by your teacher
          </T>
        </View>
      )}
    </View>
  );
}

/** Give it `key={poll.id}`: the picked answer belongs to one poll. */
export function PollPanel({ poll, onAnswer }: { poll: ActivePoll; onAnswer: (index: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((poll.deadline - now) / 1000));
  const closed = poll.locked || left === 0;
  const chosen = poll.chosen ?? picked;

  return (
    <ScrollView contentContainerStyle={s.panel}>
      <View style={s.rowBetween}>
        <T v="heading" color={C.roomText}>
          Quick question
        </T>
        <View style={[s.timer, left <= 5 && { backgroundColor: C.red }]}>
          <Icon name="timer-outline" size={16} color="#fff" />
          <T v="strong" color="#fff">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </T>
        </View>
      </View>
      <T color={C.roomText}>{poll.question || "Look at the board and choose your answer"}</T>
      {poll.options.map((option, i) => {
        const on = chosen === i;
        return (
          <Pressable
            key={i}
            accessibilityRole="radio"
            accessibilityState={{ checked: on, disabled: closed }}
            disabled={closed}
            onPress={() => setPicked(i)}
            style={[s.option, on && { borderColor: C.brand, backgroundColor: "#3A2415" }]}
          >
            <View style={[s.radio, on && { borderColor: C.brand }]}>{on ? <View style={s.radioDot} /> : null}</View>
            <T v="strong" color="#fff" style={{ flex: 1 }}>
              {option}
            </T>
          </Pressable>
        );
      })}
      {poll.locked ? (
        <T v="strong" color={C.roomMuted} style={{ textAlign: "center" }}>
          Answer sent! Results come when time is up.
        </T>
      ) : left === 0 ? (
        <T v="strong" color={C.roomMuted} style={{ textAlign: "center" }}>
          Time is up!
        </T>
      ) : (
        <Button title="Submit answer" disabled={picked === null} onPress={() => picked !== null && onAnswer(picked)} />
      )}
    </ScrollView>
  );
}

export function ResultPanel({ result, sessionId, myId, onClose }: { result: PollResult; sessionId: string; myId: string; onClose: () => void }) {
  const [board, setBoard] = useState(false);
  if (board) return <LeaderboardPanel sessionId={sessionId} myId={myId} onClose={onClose} />;
  const me = result.me;
  return (
    <ScrollView contentContainerStyle={s.panel}>
      <PanelTitle onClose={onClose}>{me?.correct ? "Great job! That's right" : "Here is the answer"}</PanelTitle>
      <View style={[s.answer, { borderColor: "#22C55E" }]}>
        <Icon name="checkmark-circle" size={20} color="#22C55E" />
        <T v="strong" color="#fff" style={{ flex: 1 }}>
          {result.options[result.correctIndex]}
        </T>
      </View>
      {me && !me.correct ? (
        <T v="small" color={C.roomMuted}>
          You chose: {result.options[me.optionIndex]}
        </T>
      ) : null}
      {me ? null : (
        <T v="small" color={C.roomMuted}>
          You did not answer this one. Try the next!
        </T>
      )}
      {result.fastest.length > 0 ? (
        <>
          <T v="strong" color={C.roomText} style={{ textAlign: "center", marginTop: 4 }}>
            Fastest five
          </T>
          {result.fastest.map((f) => (
            <RankRow key={f.userId} rank={f.rank} name={f.name} right={seconds(f.timeMs)} me={f.userId === myId} />
          ))}
          {me?.rank && me.rank > 5 ? <RankRow rank={me.rank} name="You" right={seconds(me.timeMs)} me /> : null}
        </>
      ) : (
        <T v="small" color={C.roomMuted}>
          Nobody got this one. Your teacher will explain it.
        </T>
      )}
      <Button title="See leaderboard" icon="trophy" onPress={() => setBoard(true)} />
    </ScrollView>
  );
}

export function LeaderboardPanel({ sessionId, myId, onClose }: { sessionId: string; myId: string; onClose?: () => void }) {
  const q = useQuery({
    queryKey: ["leaderboard", sessionId],
    queryFn: () => api<Leaderboard>(`/api/live/sessions/${sessionId}/leaderboard`),
    staleTime: 0,
  });
  return (
    <ScrollView contentContainerStyle={s.panel}>
      <PanelTitle onClose={onClose}>Class leaderboard</PanelTitle>
      {q.isPending ? (
        <T v="small" color={C.roomMuted}>
          Loading…
        </T>
      ) : q.isError ? (
        <T v="small" color={C.roomMuted}>
          {errorText(q.error)}
        </T>
      ) : q.data.top.length === 0 ? (
        <T v="small" color={C.roomMuted}>
          Answer quick questions in class to get on the board.
        </T>
      ) : (
        <>
          {q.data.me ? (
            <View style={s.mineStats}>
              <Figure label="Rank" value={String(q.data.me.rank)} />
              <Figure label="Attempted" value={`${q.data.me.attempted}/${q.data.totalPolls}`} />
              <Figure label="Correct" value={String(q.data.me.correct)} />
              <Figure label="Avg. time" value={seconds(q.data.me.avgTimeMs)} />
            </View>
          ) : null}
          {q.data.top.map((r) => (
            <RankRow
              key={r.userId}
              rank={r.rank}
              name={r.name}
              sub={`Correct ${r.correct} · Attempted ${r.attempted}`}
              right={seconds(r.avgTimeMs)}
              me={r.userId === myId}
            />
          ))}
        </>
      )}
    </ScrollView>
  );
}

function PanelTitle({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return (
    <View style={s.rowBetween}>
      <T v="heading" color={C.roomText} style={{ flex: 1 }}>
        {children}
      </T>
      {onClose ? (
        <Pressable hitSlop={12} accessibilityRole="button" accessibilityLabel="Close" onPress={onClose}>
          <Icon name="close" size={24} color={C.roomMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <T v="small" color={C.roomMuted} style={{ fontSize: 11 }}>
        {label}
      </T>
      <T v="strong" color="#fff">
        {value}
      </T>
    </View>
  );
}

const MEDAL = ["#F5B301", "#B8BFCC", "#CD7F42"];

function RankRow({ rank, name, sub, right, me }: { rank: number; name: string; sub?: string; right: string; me: boolean }) {
  return (
    <View style={[s.rank, me && { borderColor: C.brand, backgroundColor: "#3A2415" }]}>
      <View style={[s.rankNo, { backgroundColor: MEDAL[rank - 1] ?? C.roomLine }]}>
        <T v="strong" color={rank <= 3 ? C.ink : "#fff"} style={{ fontSize: 13 }}>
          {rank}
        </T>
      </View>
      <View style={{ flex: 1 }}>
        <T v="strong" color="#fff" numberOfLines={1}>
          {me ? "You" : name}
        </T>
        {sub ? (
          <T v="small" color={C.roomMuted} style={{ fontSize: 12 }}>
            {sub}
          </T>
        ) : null}
      </View>
      <T v="strong" color={C.roomText}>
        {right}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  people: { padding: 14, gap: 10 },
  person: {
    flex: 1 / 3,
    alignItems: "center",
    gap: 3,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: C.roomCard,
  },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  personState: { position: "absolute", top: 8, right: 8 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 20 },
  bubble: { alignSelf: "flex-start", maxWidth: "85%", backgroundColor: C.roomCard, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8 },
  mine: { alignSelf: "flex-end", backgroundColor: C.brandDark },
  teacherBubble: { borderLeftWidth: 3, borderLeftColor: C.gold },
  composer: { flexDirection: "row", gap: 10, padding: 12, alignItems: "center", borderTopWidth: 1, borderTopColor: C.roomLine },
  input: { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 18, backgroundColor: C.roomCard, color: "#fff", fontFamily: F.semi, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" },
  panel: { padding: 16, gap: 12 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  timer: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: C.roomLine, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 4 },
  option: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1.5, borderColor: C.roomLine },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.roomMuted, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: C.brand },
  answer: { flexDirection: "row", gap: 10, alignItems: "center", borderWidth: 1.5, borderRadius: 14, padding: 12 },
  mineStats: { flexDirection: "row", backgroundColor: C.roomCard, borderRadius: 14, paddingVertical: 12 },
  rank: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: C.roomCard, borderRadius: 12, borderWidth: 1.5, borderColor: "transparent", padding: 10 },
  rankNo: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
