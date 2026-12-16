import { useQueryClient } from "@tanstack/react-query";
import * as SecureStore from "expo-secure-store";
import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { ApiError, api, configureApi } from "./api";
import type { User } from "./types";

const KEY = "lcj_token";

type Session = {
  status: "loading" | "offline" | "ready";
  user: User | null;
  retry: () => void;
  signIn: (phone: string, code: string) => Promise<void>;
  saveProfile: (p: { childName: string; childGrade: number; learningGoal: string }) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);

export function useSession(): Session {
  const value = use(Ctx);
  if (!value) throw new Error("useSession must be inside SessionProvider");
  return value;
}

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Session["status"]>("loading");
  const [user, setUser] = useState<User | null>(null);

  const signOut = useCallback(async () => {
    configureApi({ token: null, onUnauthorized: () => {} });
    await SecureStore.deleteItemAsync(KEY);
    setUser(null);
    // The next child on this phone must not see the previous one's data.
    queryClient.clear();
  }, [queryClient]);

  const applyToken = useCallback(
    (token: string) => configureApi({ token, onUnauthorized: () => void signOut() }),
    [signOut],
  );

  const restore = useCallback(async () => {
    try {
      const token = await SecureStore.getItemAsync(KEY);
      if (token) {
        applyToken(token);
        setUser((await api<{ user: User }>("/api/users/me")).user);
      }
      setStatus("ready");
    } catch (e) {
      // A 401 already signed out. Anything else keeps the login and offers a retry.
      if (e instanceof ApiError && (e.status === 401 || e.status === 404)) {
        await signOut();
        setStatus("ready");
      } else setStatus("offline");
    }
  }, [signOut, applyToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after an await
    void restore();
  }, [restore]);

  const value = useMemo<Session>(
    () => ({
      status,
      user,
      retry: () => {
        setStatus("loading");
        void restore();
      },
      signOut,
      deleteAccount: async () => {
        await api("/api/users/me", { method: "DELETE" });
        await signOut();
      },
      signIn: async (phone, code) => {
        const r = await api<{ token: string; user: User }>("/api/auth/verify-otp", { body: { phone, code } });
        await SecureStore.setItemAsync(KEY, r.token);
        applyToken(r.token);
        setUser(r.user);
      },
      saveProfile: async (profile) => {
        setUser((await api<{ user: User }>("/api/users/me", { method: "PATCH", body: profile })).user);
      },
    }),
    [status, user, restore, signOut, applyToken],
  );
  return <Ctx value={value}>{children}</Ctx>;
}
