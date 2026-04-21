import { Router, type Request, type Response } from "express";
import { bindSSEClose, initSSE, sendSSE, sendSSEComment } from "../lib/sse";
import type {
  KlinePayload,
  NotificationPayload,
  OrderUpdatePayload,
  PositionUpdatePayload,
  SSEChannel,
  SSEEnvelope,
  SSEEventType,
  TickerPayload,
} from "../../../src/types/sse";

const router = Router();
const SYMBOL = "BTCUSDT";

type SupportedChannel = Exclude<SSEChannel, "system">;

const DEFAULT_CHANNELS: SupportedChannel[] = [
  "market",
  "order",
  "position",
  "notification",
];

let sequence = 0;

router.get("/stream", (req: Request, res: Response) => {
  initSSE(res);

  const channels = parseChannels(req.query.channels);
  const symbol =
    typeof req.query.symbol === "string" && req.query.symbol.length > 0
      ? req.query.symbol.toUpperCase()
      : SYMBOL;
  const connectionId = Math.random().toString(36).slice(2, 10);

  let lastPrice = 108_420;
  const open24h = lastPrice - 1_250;
  let high24h = lastPrice + 780;
  let low24h = lastPrice - 1_120;

  const marketTickerTimer: NodeJS.Timeout | null = channels.includes("market")
    ? setInterval(() => {
        const drift = randomBetween(-42, 56);
        lastPrice = round(lastPrice + drift, 2);
        high24h = Math.max(high24h, lastPrice);
        low24h = Math.min(low24h, lastPrice);

        const priceChange24h = round(lastPrice - open24h, 2);
        const ticker: TickerPayload = {
          symbol,
          lastPrice,
          markPrice: round(lastPrice + randomBetween(-8, 8), 2),
          indexPrice: round(lastPrice + randomBetween(-4, 4), 2),
          open24h,
          high24h,
          low24h,
          volume24h: round(7_500 + Math.random() * 1_200, 2),
          quoteVolume24h: round(810_000_000 + Math.random() * 42_000_000, 2),
          priceChange24h,
          priceChangePercent24h: round((priceChange24h / open24h) * 100, 2),
        };

        sendEnvelope(res, "ticker", "market", ticker);
      }, 800)
    : null;

  const marketKlineTimer: NodeJS.Timeout | null = channels.includes("market")
    ? setInterval(() => {
        const openTime = Date.now() - (Date.now() % 60_000);
        const open = round(lastPrice + randomBetween(-25, 18), 2);
        const close = round(lastPrice + randomBetween(-22, 20), 2);
        const high = round(Math.max(open, close) + Math.random() * 12, 2);
        const low = round(Math.min(open, close) - Math.random() * 12, 2);

        const kline: KlinePayload = {
          symbol,
          interval: "1m",
          openTime,
          closeTime: openTime + 59_999,
          open,
          high,
          low,
          close,
          volume: round(120 + Math.random() * 40, 2),
          turnover: round(14_000_000 + Math.random() * 5_000_000, 2),
          isFinal: false,
        };

        sendEnvelope(res, "kline", "market", kline);
      }, 3_000)
    : null;

  const orderTimer: NodeJS.Timeout | null = channels.includes("order")
    ? setInterval(() => {
        const states = ["new", "partially_filled", "filled", "canceled"] as const;
        const status = states[Math.floor(Math.random() * states.length)];
        const quantity = round(0.1 + Math.random() * 0.9, 4);
        const filledQuantity =
          status === "new"
            ? 0
            : status === "partially_filled"
              ? round(quantity * (0.2 + Math.random() * 0.6), 4)
              : quantity;

        const order: OrderUpdatePayload = {
          orderId: `ord_${Math.random().toString(36).slice(2, 10)}`,
          symbol,
          side: Math.random() > 0.5 ? "buy" : "sell",
          status,
          price: round(lastPrice + randomBetween(-120, 120), 2),
          quantity,
          filledQuantity,
          avgPrice: round(lastPrice + randomBetween(-60, 60), 2),
          updatedAt: Date.now(),
        };

        sendEnvelope(res, "orderUpdate", "order", order);
      }, 2_300)
    : null;

  const positionTimer: NodeJS.Timeout | null = channels.includes("position")
    ? setInterval(() => {
        const entryPrice = round(lastPrice + randomBetween(-180, 90), 2);
        const size = round(0.2 + Math.random() * 1.3, 4);
        const side = Math.random() > 0.45 ? "long" : "short";
        const pnlDirection = side === "long" ? lastPrice - entryPrice : entryPrice - lastPrice;

        const position: PositionUpdatePayload = {
          symbol,
          side,
          size,
          entryPrice,
          markPrice: lastPrice,
          unrealizedPnl: round(pnlDirection * size, 2),
          marginRatio: round(0.04 + Math.random() * 0.12, 4),
          leverage: 10,
          updatedAt: Date.now(),
        };

        sendEnvelope(res, "positionUpdate", "position", position);
      }, 4_200)
    : null;

  const notificationTimer: NodeJS.Timeout | null = channels.includes("notification")
    ? setInterval(() => {
        const payload: NotificationPayload = {
          id: `ntf_${Math.random().toString(36).slice(2, 9)}`,
          title: "Risk notice",
          content:
            Math.random() > 0.5
              ? "Mark price moved quickly. Review margin ratio and stop-loss settings."
              : "Order lifecycle update received. Check fills and downstream position sync.",
          level: Math.random() > 0.65 ? "warning" : "info",
          createdAt: Date.now(),
        };

        sendEnvelope(res, "notification", "notification", payload);
      }, 6_500)
    : null;

  const heartbeatTimer: NodeJS.Timeout = setInterval(() => {
    sendEnvelope(res, "heartbeat", "system", {
      connectionId,
      serverTime: Date.now(),
    });
    sendSSEComment(res, "keepalive");
  }, 10_000);

  bindSSEClose(req, () => {
    if (marketTickerTimer) clearInterval(marketTickerTimer);
    if (marketKlineTimer) clearInterval(marketKlineTimer);
    if (orderTimer) clearInterval(orderTimer);
    if (positionTimer) clearInterval(positionTimer);
    if (notificationTimer) clearInterval(notificationTimer);
    clearInterval(heartbeatTimer);
    res.end();
    console.log("[SSE] client disconnected", { channels, symbol, connectionId });
  });
});

export default router;

function parseChannels(input: unknown): SupportedChannel[] {
  if (typeof input !== "string" || input.length === 0) {
    return DEFAULT_CHANNELS;
  }

  const requested = input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean) as SupportedChannel[];

  const unique = Array.from(new Set(requested));

  return unique.length > 0 ? unique : DEFAULT_CHANNELS;
}

function sendEnvelope<TType extends SSEEventType>(
  res: Response,
  type: TType,
  channel: SSEChannel,
  data: SSEEnvelope<TType>["data"],
) {
  sequence += 1;

  const envelope: SSEEnvelope<TType> = {
    type,
    channel,
    sequence,
    sentAt: Date.now(),
    data,
  };

  sendSSE(res, envelope, type);
}

function randomBetween(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function round(value: number, digits: number) {
  return Number(value.toFixed(digits));
}
