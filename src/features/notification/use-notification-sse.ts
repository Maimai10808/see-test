"use client";

import { useEffect, useEffectEvent, useSyncExternalStore } from "react";
import { useSharedSSEClient } from "@/src/hooks/sse/use-shared-sse-client";
import type { NotificationPayload, SSEEnvelope } from "@/src/types/sse";
import { notificationStore } from "./notification-sse.store";

const NOTIFICATION_CHANNELS = ["notification"];

export function useNotificationSSE(symbol = "BTCUSDT") {
  const { client, status } = useSharedSSEClient({
    channels: NOTIFICATION_CHANNELS,
    symbol,
  });

  const onNotification = useEffectEvent(
    (payload: NotificationPayload, envelope: SSEEnvelope<"notification">) => {
      notificationStore.enqueue({
        eventType: "notification",
        payload,
        envelope,
      });
    },
  );

  useEffect(() => {
    const unsubscribe = client.subscribe("notification", onNotification);

    return () => {
      unsubscribe();
    };
  }, [client]);

  const state = useSyncExternalStore(
    notificationStore.subscribe,
    notificationStore.getState,
    notificationStore.getState,
  );

  return {
    ...state,
    status,
  };
}
