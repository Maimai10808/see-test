import { createBatchedStore } from "@/src/lib/sse/create-batched-store";
import type {
  PositionUpdatePayload,
  SSESubscriptionMessage,
} from "@/src/types/sse";

interface PositionStoreState {
  positions: Record<string, PositionUpdatePayload>;
  lastSequence: number;
}

const initialState: PositionStoreState = {
  positions: {},
  lastSequence: 0,
};

export const positionStore = createBatchedStore<
  PositionStoreState,
  SSESubscriptionMessage<"positionUpdate">
>({
  initialState,
  reduce(state, batch) {
    const nextPositions = { ...state.positions };
    let lastSequence = state.lastSequence;

    batch.forEach((message) => {
      const position = message.payload;
      nextPositions[position.symbol] = position;
      lastSequence = message.envelope.sequence;
    });

    return {
      positions: nextPositions,
      lastSequence,
    };
  },
});
