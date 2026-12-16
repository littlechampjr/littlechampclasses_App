export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");
export const SITE_URL = "https://www.littlechampjunior.com";
export const SUPPORT_PHONE = "9453503369";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let token: string | null = null;
let onUnauthorized: () => void = () => {};
export function configureApi(next: { token: string | null; onUnauthorized: () => void }) {
  token = next.token;
  onUnauthorized = next.onUnauthorized;
}

/** Phones are often a few minutes off; timers and join buttons use the server's clock instead. */
let clockOffsetMs = 0;
export const serverNow = () => Date.now() + clockOffsetMs;

const TIMEOUT_MS = 15_000;

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: {
        ...(init.body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, "No internet connection. Please check and try again.");
  } finally {
    clearTimeout(timer);
  }
  const date = Date.parse(res.headers.get("date") ?? "");
  if (!Number.isNaN(date) && Math.abs(date - Date.now()) > 5000) clockOffsetMs = date - Date.now();
  else if (!Number.isNaN(date)) clockOffsetMs = 0;

  const data = (await res.json().catch(() => ({}))) as { error?: unknown };
  if (!res.ok) {
    if (res.status === 401 && token) onUnauthorized();
    const message =
      typeof data.error === "string"
        ? data.error
        : res.status === 401
          ? "Please sign in again."
          : "Something went wrong. Please try again.";
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export const errorText = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
