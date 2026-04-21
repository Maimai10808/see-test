import { createBatchedStore } from "@/src/lib/sse/create-batched-store";
import type { OrderUpdatePayload, SSESubscriptionMessage } from "@/src/types/sse";

interface OrderStoreState {
  recentOrders: OrderUpdatePayload[];
  openOrders: OrderUpdatePayload[];
  lastSequence: number;
}

const initialState: OrderStoreState = {
  recentOrders: [],
  openOrders: [],
  lastSequence: 0,
};

export const orderStore = createBatchedStore<
  OrderStoreState,
  SSESubscriptionMessage<"orderUpdate">
>({
  initialState,
  reduce(state, batch) {
    let nextRecent = state.recentOrders;
    let nextOpenOrders = state.openOrders;
    let lastSequence = state.lastSequence;

    batch.forEach((message) => {
      const order = message.payload;
      lastSequence = message.envelope.sequence;

      nextRecent = [order, ...nextRecent.filter((item) => item.orderId !== order.orderId)].slice(
        0,
        12,
      );

      const isOpen = order.status === "new" || order.status === "partially_filled";
      const filtered = nextOpenOrders.filter((item) => item.orderId !== order.orderId);

      nextOpenOrders = isOpen ? [order, ...filtered].slice(0, 8) : filtered;
    });

    return {
      recentOrders: nextRecent,
      openOrders: nextOpenOrders,
      lastSequence,
    };
  },
});
