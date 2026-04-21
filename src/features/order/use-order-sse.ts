"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { useSharedSSEClient } from "@/src/hooks/sse/use-shared-sse-client";
import type { OrderUpdatePayload, SSEEnvelope } from "@/src/types/sse";
import { orderStore } from "./order-sse.store";

const ORDER_CHANNELS = ["order"];

export function useOrderSSE(symbol = "BTCUSDT") {
  const { client, status } = useSharedSSEClient({
    channels: ORDER_CHANNELS,
    symbol,
  });

  const onOrderUpdate = useEffectEvent(
    (payload: OrderUpdatePayload, envelope: SSEEnvelope<"orderUpdate">) => {
      orderStore.enqueue({
        eventType: "orderUpdate",
        payload,
        envelope,
      });
    },
  );

  useEffect(() => {
    const unsubscribe = client.subscribe("orderUpdate", onOrderUpdate);

    return () => {
      unsubscribe();
    };
  }, [client]);

  const state = useSyncExternalStore(
    orderStore.subscribe,
    orderStore.getState,
    orderStore.getState,
  );

  return {
    ...state,
    status,
  };
}
