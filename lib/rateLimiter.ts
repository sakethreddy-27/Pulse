interface RateEntry {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;
const requestLog = new Map<string, RateEntry>();

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

/** Enforces a sliding-window per-IP rate limit on the tutor API endpoint. */
export function checkRateLimit(
  clientKey: string,
  now = Date.now()
): RateLimitResult {
  const entry = requestLog.get(clientKey) ?? { timestamps: [] };
  const recent = entry.timestamps.filter((ts) => now - ts < WINDOW_MS);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    requestLog.set(clientKey, { timestamps: recent });
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(now);
  requestLog.set(clientKey, { timestamps: recent });
  return { allowed: true, retryAfterSeconds: 0 };
}

/** Clears rate-limit state (intended for automated tests). */
export function resetRateLimiter(): void {
  requestLog.clear();
}
