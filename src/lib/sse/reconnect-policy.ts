export interface ReconnectContext {
  attempt: number;
  reason: "error" | "heartbeat_timeout";
}

export interface ReconnectPolicy {
  shouldReconnect(context: ReconnectContext): boolean;
  getDelayMs(context: ReconnectContext): number;
}

interface ExponentialBackoffOptions {
  baseDelayMs?: number;
  maxDelayMs?: number;
  maxAttempts?: number;
  jitterRatio?: number;
}

export function createExponentialBackoffPolicy(
  options: ExponentialBackoffOptions = {},
): ReconnectPolicy {
  const {
    baseDelayMs = 1_000,
    maxDelayMs = 12_000,
    maxAttempts = Number.POSITIVE_INFINITY,
    jitterRatio = 0.25,
  } = options;

  return {
    shouldReconnect(context) {
      return context.attempt < maxAttempts;
    },
    getDelayMs(context) {
      const rawDelay = Math.min(
        baseDelayMs * 2 ** Math.max(context.attempt - 1, 0),
        maxDelayMs,
      );
      const jitterWindow = rawDelay * jitterRatio;
      const jitterOffset = (Math.random() * 2 - 1) * jitterWindow;

      return Math.max(baseDelayMs, Math.round(rawDelay + jitterOffset));
    },
  };
}
