import { keepPreviousData, useInfiniteQuery, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { useCallback } from "react";
import { api } from "./api";
import { useSession } from "./session";
import type {
  Chapter,
  ClassStatus,
  Course,
  Dashboard,
  Doubt,
  FunVideo,
  FunZone,
  Leaderboard,
  Meeting,
  Notice,
  Program,
  Progress,
  Recordings,
  ReportCard,
  Streak,
  TestSummary,
  WeekSchedule,
} from "./types";

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => api<Dashboard>("/api/me/dashboard") });

/** The dashboard covers one batch at a time, so a child in two programs needs both to see the next class. */
export function useUpcomingSessions() {
  const main = useDashboard();
  const others = (main.data?.enrollments ?? []).filter((e) => e.batchId !== main.data?.selectedBatchId);
  const rest = useQueries({
    queries: others.map((e) => ({
      queryKey: ["dashboard", e.batchId],
      queryFn: () => api<Dashboard>(`/api/me/dashboard?batchId=${e.batchId}`),
    })),
  });
  return [main.data, ...rest.map((q) => q.data)]
    .flatMap((d) => (d ? [...d.todaySessions, ...(d.upcomingSessions ?? [])] : []))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export const useProgram = (enrollmentId: string | null) =>
  useQuery({
    queryKey: ["program", enrollmentId],
    queryFn: () => api<Program>(`/api/me/enrollments/${enrollmentId}/program`),
    enabled: Boolean(enrollmentId),
  });

export const useChapter = (enrollmentId: string, chapterId: string) =>
  useQuery({
    queryKey: ["chapter", enrollmentId, chapterId],
    queryFn: () => api<Chapter>(`/api/me/enrollments/${enrollmentId}/chapters/${encodeURIComponent(chapterId)}`),
  });

export const useWeek = (batchId: string | null, weekOffset: number) =>
  useQuery({
    queryKey: ["week", batchId, weekOffset],
    queryFn: () => api<WeekSchedule>(`/api/me/batches/${batchId}/schedule?weekOffset=${weekOffset}`),
    enabled: Boolean(batchId),
    placeholderData: keepPreviousData,
  });

/** Polled, so a card turns to "Join now" without the child refreshing. */
export function useClassStatuses(ids: string[]) {
  const key = [...ids].sort().join(",");
  return useQuery({
    queryKey: ["statuses", key],
    queryFn: async () => (await api<{ statuses: Record<string, ClassStatus> }>(`/api/live/status?ids=${key}`)).statuses,
    enabled: ids.length > 0,
    refetchInterval: 15_000,
  });
}

export const useProgress = () =>
  useQuery({ queryKey: ["progress"], queryFn: () => api<Progress>("/api/live/progress") });

/** Full-year programs first, then the demos. */
export const useCourses = () =>
  useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const lists = await Promise.all(
        ["purchaseFlow", "featured"].map((q) => api<{ courses: Course[] }>(`/api/courses?${q}=1`)),
      );
      return lists.flatMap((l) => l.courses);
    },
    staleTime: 5 * 60_000,
  });

export const useTests = () =>
  useQuery({ queryKey: ["tests"], queryFn: async () => (await api<{ tests: TestSummary[] }>("/api/tests")).tests });

export const useDoubts = () =>
  useQuery({ queryKey: ["doubts"], queryFn: async () => (await api<{ doubts: Doubt[] }>("/api/support/doubts")).doubts });

export const useMeetings = () =>
  useQuery({ queryKey: ["meetings"], queryFn: async () => (await api<{ meetings: Meeting[] }>("/api/support/meetings")).meetings });

export const useLeaderboard = (batchId: string | null, days: 7 | 30) =>
  useQuery({
    queryKey: ["leaderboard", batchId, days],
    queryFn: () => api<Leaderboard>(`/api/live/batches/${batchId}/leaderboard?days=${days}`),
    enabled: Boolean(batchId),
    placeholderData: keepPreviousData,
  });

const useNoticesKey = () => `lcj_notices_seen_${useSession().user?.id}`;

/** Notices, plus when this child last opened them on this phone. */
export function useNotices() {
  const key = useNoticesKey();
  return useQuery({
    queryKey: ["notices"],
    queryFn: async () => {
      const [{ notices }, seenAt] = await Promise.all([
        api<{ notices: Notice[] }>("/api/support/notices"),
        SecureStore.getItemAsync(key),
      ]);
      return { notices, unread: notices.filter((n) => n.at > (seenAt ?? "")).length };
    },
    refetchInterval: 5 * 60_000,
  });
}

export function useMarkNoticesSeen() {
  const key = useNoticesKey();
  const queryClient = useQueryClient();
  return useCallback(
    async (latest: string) => {
      await SecureStore.setItemAsync(key, latest);
// A fetch already running read the old time, so it must not win.
      await queryClient.invalidateQueries({ queryKey: ["notices"] });
    },
    [key, queryClient],
  );
}

export const useStreak = () =>
  useQuery({ queryKey: ["streak"], queryFn: () => api<Streak>("/api/learn/streak"), staleTime: 60_000 });

export const useFunZone = () => useQuery({ queryKey: ["fun-zone"], queryFn: () => api<FunZone>("/api/learn/fun-zone") });

export const useFunVideos = (kind: FunVideo["kind"]) =>
  useQuery({
    queryKey: ["fun-videos", kind],
    queryFn: async () => (await api<{ videos: FunVideo[] }>(`/api/learn/videos?kind=${kind}`)).videos,
  });

export const useReportCard = (batchId: string | null, weekOffset: number) =>
  useQuery({
    queryKey: ["report-card", batchId, weekOffset],
    queryFn: () => api<ReportCard>(`/api/learn/report-card?weekOffset=${weekOffset}${batchId ? `&batchId=${batchId}` : ""}`),
    placeholderData: keepPreviousData,
  });

export const useRecordings = (subject: string | null) =>
  useInfiniteQuery({
    queryKey: ["recordings", subject],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api<Recordings>(`/api/learn/recordings?page=${pageParam}${subject ? `&subject=${encodeURIComponent(subject)}` : ""}`),
    getNextPageParam: (last, all) => (last.hasMore ? all.length + 1 : undefined),
  });
