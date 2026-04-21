import { createBatchedStore } from "@/src/lib/sse/create-batched-store";
import type {
  NotificationPayload,
  SSESubscriptionMessage,
} from "@/src/types/sse";

interface NotificationStoreState {
  items: NotificationPayload[];
  unreadCount: number;
  lastSequence: number;
}

const initialState: NotificationStoreState = {
  items: [],
  unreadCount: 0,
  lastSequence: 0,
};

export const notificationStore = createBatchedStore<
  NotificationStoreState,
  SSESubscriptionMessage<"notification">
>({
  initialState,
  reduce(state, batch) {
    let nextItems = state.items;
    let unreadCount = state.unreadCount;
    let lastSequence = state.lastSequence;

    batch.forEach((message) => {
      nextItems = [message.payload, ...nextItems].slice(0, 10);
      unreadCount += 1;
      lastSequence = message.envelope.sequence;
    });

    return {
      items: nextItems,
      unreadCount,
      lastSequence,
    };
  },
});
