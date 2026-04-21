import { createBatchedStore } from "@/src/lib/sse/create-batched-store";
import type { KlinePayload, SSESubscriptionMessage, TickerPayload } from "@/src/types/sse";

type MarketMessage =
  | SSESubscriptionMessage<"ticker">
  | SSESubscriptionMessage<"kline">;

export interface MarketStoreState {
  ticker: TickerPayload | null;
  candles: KlinePayload[];
  lastSequence: number;
}

const MAX_CANDLES = 30;

const initialState: MarketStoreState = {
  ticker: null,
  candles: [],
  lastSequence: 0,
};

export const marketStore = createBatchedStore<MarketStoreState, MarketMessage>({
  initialState,
  reduce(state, batch) {
    let nextState = state;

    batch.forEach((message) => {
      if (message.eventType === "ticker") {
        nextState = {
          ...nextState,
          ticker: message.payload,
          lastSequence: message.envelope.sequence,
        };
        return;
      }

      const nextCandles = mergeKline(nextState.candles, message.payload);
      nextState = {
        ...nextState,
        candles: nextCandles,
        lastSequence: message.envelope.sequence,
      };
    });

    return nextState;
  },
});

function mergeKline(candles: KlinePayload[], incoming: KlinePayload) {
  const nextCandles = [...candles];
  const index = nextCandles.findIndex((item) => item.openTime === incoming.openTime);

  if (index >= 0) {
    nextCandles[index] = incoming;
  } else {
    nextCandles.push(incoming);
  }

  return nextCandles
    .sort((left, right) => right.openTime - left.openTime)
    .slice(0, MAX_CANDLES);
}
