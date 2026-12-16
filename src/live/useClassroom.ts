import { useLocalParticipant, useRoomContext } from "@livekit/react-native";
import { RoomEvent, type RemoteParticipant } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PermissionsAndroid, Platform, Vibration } from "react-native";
import { ApiError, api, errorText } from "@/lib/api";
import type { ChatMessage, ClassEvent, ClassState, Hand, Poll, PollResult } from "./types";

/** The server accepts answers slightly after the timer; results are ready once that window closes. */
const RESULT_DELAY_MS = 2000;

export type ActivePoll = Poll & { deadline: number; chosen: number | null; locked: boolean };

/**
 * Class state for one learner: a snapshot from the API, kept current by events the server sends
 * through the LiveKit room. The snapshot is read again after every reconnect, so nothing is lost.
 */
export function useClassroom(sessionId: string, myId: string) {
  const room = useRoomContext();
  const { localParticipant } = useLocalParticipant();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hands, setHands] = useState<Hand[]>([]);
  const [chatEnabled, setChatEnabled] = useState(true);
  const [poll, setPoll] = useState<ActivePoll | null>(null);
  const [result, setResult] = useState<PollResult | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [handBusy, setHandBusy] = useState(false);
  const base = `/api/live/sessions/${sessionId}`;

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const applyHand = useCallback((h: Hand) => {
    setHands((all) => {
      const rest = all.filter((x) => x.userId !== h.userId);
      return h.status === "lowered" ? rest : [...rest, h];
    });
  }, []);

  const openPoll = useCallback((p: Poll, answered: boolean) => {
    setResult(null);
    setPoll({ ...p, deadline: Date.now() + p.remainingMs, chosen: null, locked: answered });
  }, []);

  const loadState = useCallback(async () => {
    try {
      const state = await api<ClassState>(`${base}/state`);
      // Messages that arrived by event while this was loading must survive.
      setMessages((now) => [...state.messages, ...now.filter((m) => !state.messages.some((x) => x.id === m.id))]);
      setHands(state.hands);
      setChatEnabled(state.chatEnabled);
      if (state.poll) {
        const { answered, ...p } = state.poll;
        setPoll((now) => (now?.id === p.id ? now : { ...p, deadline: Date.now() + p.remainingMs, chosen: null, locked: answered }));
      }
    } catch {
      setNotice("Some class updates could not load");
    }
  }, [base]);

  useEffect(() => {
    const onData = (payload: Uint8Array, from?: RemoteParticipant, _kind?: unknown, topic?: string) => {
      // Only our server may send class events; it has no participant identity.
      if (from || topic !== "class") return;
      let e: ClassEvent;
      try {
        e = JSON.parse(new TextDecoder().decode(payload)) as ClassEvent;
      } catch {
        return;
      }
      if (e.type === "chat") setMessages((all) => (all.some((m) => m.id === e.message.id) ? all : [...all.slice(-199), e.message]));
      else if (e.type === "chat_deleted") setMessages((all) => all.filter((m) => m.id !== e.messageId));
      else if (e.type === "hand") applyHand(e);
      else if (e.type === "settings") setChatEnabled(e.chatEnabled);
      else if (e.type === "poll_started") {
        Vibration.vibrate(60);
        openPoll(e.poll, false);
      } else if (e.type === "poll_closed") {
        setPoll((p) => (p?.id === e.pollId ? { ...p, deadline: Math.min(p.deadline, Date.now()), locked: true } : p));
      }
    };
    const reload = () => void loadState();
    room.on(RoomEvent.DataReceived, onData);
    room.on(RoomEvent.Reconnected, reload);
    reload();
    return () => {
      room.off(RoomEvent.DataReceived, onData);
      room.off(RoomEvent.Reconnected, reload);
    };
  }, [room, loadState, applyHand, openPoll]);

  // When the timer runs out, swap the question for its result.
  const pollId = poll?.id;
  const deadline = poll?.deadline;
  useEffect(() => {
    if (!pollId || deadline === undefined) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const show = async (triesLeft: number) => {
      try {
        const r = await api<PollResult>(`${base}/polls/${pollId}/result`);
        if (cancelled) return;
        setResult(r);
        setPoll((p) => (p?.id === pollId ? null : p));
      } catch {
        if (cancelled) return;
        if (triesLeft > 0) timer = setTimeout(() => void show(triesLeft - 1), 1500);
        else setPoll((p) => (p?.id === pollId ? null : p));
      }
    };
    timer = setTimeout(() => void show(3), Math.max(0, deadline - Date.now()) + RESULT_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [pollId, deadline, base]);

  const answer = useCallback(
    async (optionIndex: number) => {
      if (!pollId) return;
      setPoll((p) => (p ? { ...p, chosen: optionIndex, locked: true } : p));
      try {
        await api(`${base}/polls/${pollId}/answer`, { body: { optionIndex } });
      } catch (e) {
        setNotice(errorText(e));
        // Let the child try again only if the answer never reached the server.
        if (e instanceof ApiError && e.status === 0) setPoll((p) => (p?.id === pollId ? { ...p, locked: false } : p));
      }
    },
    [base, pollId],
  );

  const send = useCallback(
    async (text: string) => {
      const { message } = await api<{ message: ChatMessage }>(`${base}/messages`, { body: { text } });
      setMessages((all) => (all.some((m) => m.id === message.id) ? all : [...all, message]));
    },
    [base],
  );

  const myHand = hands.find((h) => h.userId === myId)?.status ?? "lowered";

  const toggleHand = useCallback(async () => {
    if (handBusy) return;
    const raise = myHand === "lowered";
    if (raise && Platform.OS === "android") {
      // Ask now, while it is clear why, rather than when the teacher says "go ahead".
      const answer = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      if (answer !== PermissionsAndroid.RESULTS.GRANTED) {
        setNotice("Allow the microphone to speak in class. You can still use chat.");
        return;
      }
    }
    setHandBusy(true);
    try {
      const { status } = await api<{ status: Hand["status"] }>(`${base}/hand`, { body: { raised: raise } });
      applyHand({ userId: myId, name: localParticipant.name ?? "", status });
      if (raise) setNotice("Hand raised! Your teacher will call on you.");
    } catch (e) {
      setNotice(errorText(e));
    } finally {
      setHandBusy(false);
    }
  }, [applyHand, base, handBusy, localParticipant, myHand, myId]);

  // The teacher calling on this child turns the mic on; losing the turn always turns it off.
  const canPublish = localParticipant.permissions?.canPublish ?? false;
  const speaking = myHand === "speaking" && canPublish;
  const wasSpeaking = useRef(false);
  useEffect(() => {
    if (speaking === wasSpeaking.current) return;
    wasSpeaking.current = speaking;
    localParticipant
      .setMicrophoneEnabled(speaking)
      .then(() => setNotice(speaking ? "You can speak now. Your mic is on!" : "Your mic is off"))
      .catch(() => setNotice("Could not turn on the microphone"));
  }, [speaking, localParticipant]);

  return { messages, hands, chatEnabled, poll, result, closeResult: () => setResult(null), notice, setNotice, answer, send, myHand, handBusy, toggleHand, speaking };
}

export type Classroom = ReturnType<typeof useClassroom>;
