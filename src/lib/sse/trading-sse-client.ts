import type { SSEEventType } from "@/src/types/sse";
import { acquireSharedSSEClient } from "./client-registry";
import { createExponentialBackoffPolicy } from "./reconnect-policy";
import { SSEClient } from "./sse-client";

const BASE_URL =
  process.env.NEXT_PUBLIC_SSE_BASE_URL ?? "http://localhost:3001/api/stream";

const DEFAULT_EVENT_TYPES: SSEEventType[] = [
  "heartbeat",
  "ticker",
  "kline",
  "orderUpdate",
  "positionUpdate",
  "notification",
];

interface TradingSSEClientConfig {
  channels: string[];
  symbol: string;
}

export function createTradingSSEClientKey(config: TradingSSEClientConfig) {
  return `trade:${config.symbol}:${config.channels.slice().sort().join(",")}`;
}

export function getSharedTradingSSEClient(config: TradingSSEClientConfig) {
  const key = createTradingSSEClientKey(config);

  return acquireSharedSSEClient(key, () => {
    const search = new URLSearchParams({
      symbol: config.symbol,
      channels: config.channels.join(","),
    });

    return new SSEClient({
      url: `${BASE_URL}?${search.toString()}`,
      eventTypes: DEFAULT_EVENT_TYPES,
      heartbeatTimeoutMs: 18_000,
      reconnectPolicy: createExponentialBackoffPolicy({
        baseDelayMs: 1_000,
        maxDelayMs: 10_000,
      }),
    });
  });
}
