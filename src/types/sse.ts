export type SSEConnectionStatus =
  | "idle"
  | "connecting"
  | "open"
  | "error"
  | "closed";

export type SSEChannel =
  | "system"
  | "market"
  | "order"
  | "position"
  | "notification";

export type SSEEventType =
  | "heartbeat"
  | "ticker"
  | "kline"
  | "orderUpdate"
  | "positionUpdate"
  | "notification";

export type OrderStatus =
  | "new"
  | "partially_filled"
  | "filled"
  | "canceled"
  | "rejected";

export type OrderSide = "buy" | "sell";

export type NotificationLevel = "info" | "success" | "warning" | "error";

export interface HeartbeatPayload {
  connectionId: string;
  serverTime: number;
}

export interface TickerPayload {
  symbol: string;
  lastPrice: number;
  markPrice: number;
  indexPrice: number;
  open24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  quoteVolume24h: number;
  priceChange24h: number;
  priceChangePercent24h: number;
}

export interface KlinePayload {
  symbol: string;
  interval: "1m";
  openTime: number;
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  turnover: number;
  isFinal: boolean;
}

export interface OrderUpdatePayload {
  orderId: string;
  symbol: string;
  side: OrderSide;
  status: OrderStatus;
  price: number;
  quantity: number;
  filledQuantity: number;
  avgPrice: number;
  updatedAt: number;
  reason?: string;
}

export interface PositionUpdatePayload {
  symbol: string;
  side: "long" | "short";
  size: number;
  entryPrice: number;
  markPrice: number;
  unrealizedPnl: number;
  marginRatio: number;
  leverage: number;
  updatedAt: number;
}

export interface NotificationPayload {
  id: string;
  title: string;
  content: string;
  level: NotificationLevel;
  createdAt: number;
}

export interface SSEEventPayloadMap {
  heartbeat: HeartbeatPayload;
  ticker: TickerPayload;
  kline: KlinePayload;
  orderUpdate: OrderUpdatePayload;
  positionUpdate: PositionUpdatePayload;
  notification: NotificationPayload;
}

export interface SSEEnvelope<TType extends SSEEventType = SSEEventType> {
  type: TType;
  channel: SSEChannel;
  sequence: number;
  sentAt: number;
  data: SSEEventPayloadMap[TType];
}

export interface SSESubscriptionMessage<TType extends SSEEventType = SSEEventType> {
  eventType: TType;
  envelope: SSEEnvelope<TType>;
  payload: SSEEventPayloadMap[TType];
}

export type MessageParser<TType extends SSEEventType> = (
  rawData: string,
  rawEventType: string,
) => SSEEnvelope<TType>;
