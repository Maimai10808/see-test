"use client";

import { useEffect, useState } from "react";
import type { SSEConnectionStatus } from "@/src/types/sse";
import { releaseSharedSSEClient } from "@/src/lib/sse/client-registry";
import {
  createTradingSSEClientKey,
  getSharedTradingSSEClient,
} from "@/src/lib/sse/trading-sse-client";

interface UseSharedSSEClientOptions {
  channels: string[];
  symbol: string;
}

export function useSharedSSEClient({
  channels,
  symbol,
}: UseSharedSSEClientOptions) {
  const key = createTradingSSEClientKey({ channels, symbol });
  const [client] = useState(() =>
    getSharedTradingSSEClient({
      channels,
      symbol,
    }),
  );
  const [status, setStatus] = useState<SSEConnectionStatus>(client.getStatus());

  useEffect(() => {
    const unsubscribeStatus = client.subscribeStatus(setStatus);
    client.connect();

    return () => {
      unsubscribeStatus();
      releaseSharedSSEClient(key);
    };
  }, [client, key]);

  return {
    client,
    status,
  };
}
