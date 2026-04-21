"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { useSharedSSEClient } from "@/src/hooks/sse/use-shared-sse-client";
import type { KlinePayload, SSEEnvelope, TickerPayload } from "@/src/types/sse";
import { marketStore } from "./market-sse.store";

const MARKET_CHANNELS = ["market"];

export function useMarketSSE(symbol = "BTCUSDT") {
  const { client, status } = useSharedSSEClient({
    channels: MARKET_CHANNELS,
    symbol,
  });

  const onTicker = useEffectEvent(
    (payload: TickerPayload, envelope: SSEEnvelope<"ticker">) => {
      marketStore.enqueue({
        eventType: "ticker",
        payload,
        envelope,
      });
    },
  );

  const onKline = useEffectEvent(
    (payload: KlinePayload, envelope: SSEEnvelope<"kline">) => {
      marketStore.enqueue({
        eventType: "kline",
        payload,
        envelope,
      });
    },
  );

  useEffect(() => {
    const unsubscribeTicker = client.subscribe("ticker", onTicker);
    const unsubscribeKline = client.subscribe("kline", onKline);

    return () => {
      unsubscribeTicker();
      unsubscribeKline();
    };
  }, [client]);

  const state = useSyncExternalStore(
    marketStore.subscribe,
    marketStore.getState,
    marketStore.getState,
  );

  return {
    ...state,
    status,
  };
}
