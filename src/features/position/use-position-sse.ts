"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { useSharedSSEClient } from "@/src/hooks/sse/use-shared-sse-client";
import type { PositionUpdatePayload, SSEEnvelope } from "@/src/types/sse";
import { positionStore } from "./position-sse.store";

const POSITION_CHANNELS = ["position"];

export function usePositionSSE(symbol = "BTCUSDT") {
  const { client, status } = useSharedSSEClient({
    channels: POSITION_CHANNELS,
    symbol,
  });

  const onPositionUpdate = useEffectEvent(
    (
      payload: PositionUpdatePayload,
      envelope: SSEEnvelope<"positionUpdate">,
    ) => {
      positionStore.enqueue({
        eventType: "positionUpdate",
        payload,
        envelope,
      });
    },
  );

  useEffect(() => {
    const unsubscribe = client.subscribe("positionUpdate", onPositionUpdate);

    return () => {
      unsubscribe();
    };
  }, [client]);

  const state = useSyncExternalStore(
    positionStore.subscribe,
    positionStore.getState,
    positionStore.getState,
  );

  return {
    positions: Object.values(state.positions),
    lastSequence: state.lastSequence,
    status,
  };
}
