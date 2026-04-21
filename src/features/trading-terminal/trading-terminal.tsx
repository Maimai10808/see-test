"use client";

import { useMarketSSE } from "@/src/features/market/use-market-sse";
import { useNotificationSSE } from "@/src/features/notification/use-notification-sse";
import { useOrderSSE } from "@/src/features/order/use-order-sse";
import { usePositionSSE } from "@/src/features/position/use-position-sse";

const symbol = "BTCUSDT";

export function TradingTerminal() {
  const market = useMarketSSE(symbol);
  const order = useOrderSSE(symbol);
  const position = usePositionSSE(symbol);
  const notification = useNotificationSSE(symbol);

  const ticker = market.ticker;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,#162033_0%,#0b1020_44%,#060812_100%)] px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <section className="rounded-3xl border border-white/10 bg-slate-950/55 p-6 shadow-[0_24px_120px_rgba(2,6,23,0.45)] backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-300/70">
                Trading SSE Architecture Demo
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                Shared SSE pipeline for market, orders and account streams
              </h1>
              <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-300">
                A project-style frontend layering: transport, dispatcher, batched
                store, domain hook and terminal UI. The page consumes only the
                business hooks; EventSource and reconnect logic stay below the
                boundary.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatusCard label="Market" status={market.status} />
              <StatusCard label="Orders" status={order.status} />
              <StatusCard label="Positions" status={position.status} />
              <StatusCard label="Notify" status={notification.status} />
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.35fr_0.95fr]">
          <article className="rounded-3xl border border-cyan-400/15 bg-slate-950/55 p-6 backdrop-blur">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  Market Feed
                </p>
                <div className="mt-3 flex items-end gap-3">
                  <h2 className="text-4xl font-semibold text-white">
                    {formatNumber(ticker?.lastPrice, 2)}
                  </h2>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      (ticker?.priceChangePercent24h ?? 0) >= 0
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-rose-500/15 text-rose-300"
                    }`}
                  >
                    {formatSignedPercent(ticker?.priceChangePercent24h)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-400">{symbol} perpetual</p>
              </div>

              <div className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm text-slate-300">
                <Metric label="Mark" value={formatNumber(ticker?.markPrice, 2)} />
                <Metric label="Index" value={formatNumber(ticker?.indexPrice, 2)} />
                <Metric label="24h High" value={formatNumber(ticker?.high24h, 2)} />
                <Metric label="24h Low" value={formatNumber(ticker?.low24h, 2)} />
                <Metric label="24h Vol" value={formatNumber(ticker?.volume24h, 2)} />
                <Metric
                  label="Quote Vol"
                  value={formatCompactNumber(ticker?.quoteVolume24h)}
                />
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-white/5">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/5 text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">1m Kline</th>
                    <th className="px-4 py-3 font-medium">Open</th>
                    <th className="px-4 py-3 font-medium">High</th>
                    <th className="px-4 py-3 font-medium">Low</th>
                    <th className="px-4 py-3 font-medium">Close</th>
                    <th className="px-4 py-3 font-medium">Volume</th>
                  </tr>
                </thead>
                <tbody>
                  {market.candles.slice(0, 8).map((candle) => (
                    <tr key={candle.openTime} className="border-t border-white/5">
                      <td className="px-4 py-3 text-slate-300">
                        {new Date(candle.openTime).toLocaleTimeString()}
                      </td>
                      <td className="px-4 py-3">{formatNumber(candle.open, 2)}</td>
                      <td className="px-4 py-3 text-emerald-300">
                        {formatNumber(candle.high, 2)}
                      </td>
                      <td className="px-4 py-3 text-rose-300">
                        {formatNumber(candle.low, 2)}
                      </td>
                      <td className="px-4 py-3 text-white">
                        {formatNumber(candle.close, 2)}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {formatCompactNumber(candle.volume)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <div className="grid gap-6">
            <Panel title="Open Orders" subtitle="Latest order state stream">
              <div className="space-y-3">
                {order.openOrders.map((item) => (
                  <div
                    key={item.orderId}
                    className="rounded-2xl border border-white/6 bg-white/[0.03] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">
                        {item.side.toUpperCase()} {item.symbol}
                      </span>
                      <span className="text-xs uppercase tracking-[0.2em] text-cyan-300">
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-400">
                      <Metric label="Price" value={formatNumber(item.price, 2)} />
                      <Metric label="Qty" value={formatNumber(item.quantity, 4)} />
                      <Metric
                        label="Filled"
                        value={formatNumber(item.filledQuantity, 4)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel title="Positions" subtitle="Account stream snapshot">
              <div className="space-y-3">
                {position.positions.map((item) => (
                  <div
                    key={item.symbol}
                    className="rounded-2xl border border-white/6 bg-white/[0.03] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-white">{item.symbol}</span>
                      <span
                        className={`text-sm ${
                          item.unrealizedPnl >= 0 ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {formatSignedNumber(item.unrealizedPnl, 2)} USDT
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-4 gap-3 text-xs text-slate-400">
                      <Metric label="Side" value={item.side} />
                      <Metric label="Size" value={formatNumber(item.size, 4)} />
                      <Metric label="Entry" value={formatNumber(item.entryPrice, 2)} />
                      <Metric label="Mark" value={formatNumber(item.markPrice, 2)} />
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <Panel title="Recent Orders" subtitle="Batched order updates">
            <div className="overflow-hidden rounded-2xl border border-white/5">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-white/5 text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order ID</th>
                    <th className="px-4 py-3 font-medium">Side</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Avg Price</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {order.recentOrders.map((item) => (
                    <tr key={item.orderId} className="border-t border-white/5">
                      <td className="px-4 py-3 font-mono text-xs text-slate-300">
                        {item.orderId}
                      </td>
                      <td
                        className={`px-4 py-3 font-medium ${
                          item.side === "buy" ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {item.side.toUpperCase()}
                      </td>
                      <td className="px-4 py-3 text-white">{item.status}</td>
                      <td className="px-4 py-3">{formatNumber(item.avgPrice, 2)}</td>
                      <td className="px-4 py-3 text-slate-300">
                        {new Date(item.updatedAt).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          <Panel
            title="Notifications"
            subtitle={`Unread ${notification.unreadCount}`}
          >
            <div className="space-y-3">
              {notification.items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-white/6 bg-white/[0.03] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{item.title}</p>
                      <p className="mt-1 text-sm text-slate-300">{item.content}</p>
                    </div>
                    <span className={notificationToneClassName(item.level)}>
                      {item.level}
                    </span>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </main>
  );
}

function StatusCard({
  label,
  status,
}: {
  label: string;
  status: string;
}) {
  const tone =
    status === "open"
      ? "bg-emerald-400"
      : status === "connecting"
        ? "bg-amber-400"
        : status === "error"
          ? "bg-rose-400"
          : "bg-slate-500";

  return (
    <div className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{label}</p>
      <div className="mt-2 flex items-center gap-2 text-sm font-medium text-white">
        <span className={`size-2 rounded-full ${tone}`} />
        {status}
      </div>
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children,
}: Readonly<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}>) {
  return (
    <article className="rounded-3xl border border-white/10 bg-slate-950/55 p-6 backdrop-blur">
      <div className="mb-5">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-400">{title}</p>
        <p className="mt-2 text-sm text-slate-300">{subtitle}</p>
      </div>
      {children}
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-white">{value}</p>
    </div>
  );
}

function formatNumber(value?: number | null, digits = 2) {
  if (typeof value !== "number") {
    return "--";
  }

  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function formatCompactNumber(value?: number | null) {
  if (typeof value !== "number") {
    return "--";
  }

  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatSignedPercent(value?: number | null) {
  if (typeof value !== "number") {
    return "--";
  }

  const prefix = value >= 0 ? "+" : "";

  return `${prefix}${value.toFixed(2)}%`;
}

function formatSignedNumber(value?: number | null, digits = 2) {
  if (typeof value !== "number") {
    return "--";
  }

  const prefix = value >= 0 ? "+" : "";
  return `${prefix}${formatNumber(value, digits)}`;
}

function notificationToneClassName(level: string) {
  if (level === "success") {
    return "rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300";
  }

  if (level === "warning") {
    return "rounded-full bg-amber-500/15 px-2.5 py-1 text-xs text-amber-300";
  }

  if (level === "error") {
    return "rounded-full bg-rose-500/15 px-2.5 py-1 text-xs text-rose-300";
  }

  return "rounded-full bg-cyan-500/15 px-2.5 py-1 text-xs text-cyan-300";
}
