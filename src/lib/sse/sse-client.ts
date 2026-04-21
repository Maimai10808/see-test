import type {
  MessageParser,
  SSEConnectionStatus,
  SSEEnvelope,
  SSEEventPayloadMap,
  SSEEventType,
} from "@/src/types/sse";
import { SSEMessageDispatcher } from "./message-dispatcher";
import type { ReconnectPolicy } from "./reconnect-policy";
import { createExponentialBackoffPolicy } from "./reconnect-policy";

interface SSEClientOptions {
  url: string;
  eventTypes: SSEEventType[];
  withCredentials?: boolean;
  heartbeatEventType?: SSEEventType;
  heartbeatTimeoutMs?: number;
  reconnectPolicy?: ReconnectPolicy;
}

type StatusListener = (status: SSEConnectionStatus) => void;

export class SSEClient {
  private eventSource: EventSource | null = null;

  private readonly dispatcher = new SSEMessageDispatcher();

  private readonly statusListeners = new Set<StatusListener>();

  private readonly options: Required<SSEClientOptions>;

  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  private heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  private reconnectAttempt = 0;

  private manuallyClosed = false;

  private status: SSEConnectionStatus = "idle";

  private lastHeartbeatAt = 0;

  constructor(options: SSEClientOptions) {
    this.options = {
      withCredentials: false,
      heartbeatEventType: "heartbeat",
      heartbeatTimeoutMs: 20_000,
      reconnectPolicy: createExponentialBackoffPolicy(),
      ...options,
    };
  }

  connect() {
    if (typeof window === "undefined") {
      return;
    }

    if (this.eventSource || this.status === "connecting") {
      return;
    }

    this.manuallyClosed = false;
    this.setStatus("connecting");
    this.openEventSource();
  }

  close() {
    this.manuallyClosed = true;
    this.clearReconnectTimer();
    this.stopHeartbeatWatchdog();
    this.teardownEventSource();
    this.setStatus("closed");
  }

  getStatus() {
    return this.status;
  }

  subscribeStatus(listener: StatusListener) {
    this.statusListeners.add(listener);

    return () => {
      this.statusListeners.delete(listener);
    };
  }

  subscribe<TType extends SSEEventType>(
    eventType: TType,
    handler: (
      payload: SSEEventPayloadMap[TType],
      envelope: SSEEnvelope<TType>,
    ) => void,
  ) {
    return this.dispatcher.subscribe(eventType, handler);
  }

  registerParser<TType extends SSEEventType>(
    eventType: TType,
    parser: MessageParser<TType>,
  ) {
    this.dispatcher.registerParser(eventType, parser);
  }

  private openEventSource() {
    this.teardownEventSource();

    const source = new EventSource(this.options.url, {
      withCredentials: this.options.withCredentials,
    });

    source.onopen = () => {
      this.reconnectAttempt = 0;
      this.lastHeartbeatAt = Date.now();
      this.setStatus("open");
      this.startHeartbeatWatchdog();
    };

    source.onerror = () => {
      this.setStatus("error");
      this.scheduleReconnect("error");
    };

    source.onmessage = (event) => {
      this.handleIncomingMessage("message", event.data);
    };

    this.options.eventTypes.forEach((eventType) => {
      source.addEventListener(eventType, (event) => {
        const messageEvent = event as MessageEvent<string>;
        this.handleIncomingMessage(eventType, messageEvent.data);
      });
    });

    this.eventSource = source;
  }

  private handleIncomingMessage(rawEventType: string, rawData: string) {
    this.lastHeartbeatAt = Date.now();

    try {
      const envelope = this.dispatcher.dispatch(rawEventType, rawData);

      if (envelope.type === this.options.heartbeatEventType) {
        this.lastHeartbeatAt = Date.now();
      }
    } catch (error) {
      console.error("[SSEClient] failed to parse message", {
        rawEventType,
        rawData,
        error,
      });
    }
  }

  private scheduleReconnect(reason: "error" | "heartbeat_timeout") {
    if (this.manuallyClosed) {
      return;
    }

    this.teardownEventSource();
    this.stopHeartbeatWatchdog();
    this.clearReconnectTimer();

    this.reconnectAttempt += 1;

    const context = {
      attempt: this.reconnectAttempt,
      reason,
    } as const;

    if (!this.options.reconnectPolicy.shouldReconnect(context)) {
      this.setStatus("closed");
      return;
    }

    const delayMs = this.options.reconnectPolicy.getDelayMs(context);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.setStatus("connecting");
      this.openEventSource();
    }, delayMs);
  }

  private startHeartbeatWatchdog() {
    this.stopHeartbeatWatchdog();

    this.heartbeatTimer = setInterval(() => {
      const now = Date.now();

      if (now - this.lastHeartbeatAt <= this.options.heartbeatTimeoutMs) {
        return;
      }

      this.setStatus("error");
      this.scheduleReconnect("heartbeat_timeout");
    }, 1_000);
  }

  private stopHeartbeatWatchdog() {
    if (!this.heartbeatTimer) {
      return;
    }

    clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = null;
  }

  private teardownEventSource() {
    if (!this.eventSource) {
      return;
    }

    this.eventSource.close();
    this.eventSource = null;
  }

  private clearReconnectTimer() {
    if (!this.reconnectTimer) {
      return;
    }

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private setStatus(nextStatus: SSEConnectionStatus) {
    if (this.status === nextStatus) {
      return;
    }

    this.status = nextStatus;
    this.statusListeners.forEach((listener) => listener(nextStatus));
  }
}
