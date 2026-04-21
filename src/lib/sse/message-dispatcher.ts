import type {
  MessageParser,
  SSEEnvelope,
  SSEEventPayloadMap,
  SSEEventType,
} from "@/src/types/sse";

type EventHandler<TType extends SSEEventType> = (
  payload: SSEEventPayloadMap[TType],
  envelope: SSEEnvelope<TType>,
) => void;

type AnyEventHandler = <TType extends SSEEventType>(
  payload: SSEEventPayloadMap[TType],
  envelope: SSEEnvelope<TType>,
) => void;

export class SSEMessageDispatcher {
  private readonly handlers = new Map<
    SSEEventType,
    Set<EventHandler<SSEEventType>>
  >();

  private readonly anyHandlers = new Set<AnyEventHandler>();

  private readonly parsers = new Map<SSEEventType, MessageParser<SSEEventType>>();

  subscribe<TType extends SSEEventType>(
    eventType: TType,
    handler: EventHandler<TType>,
  ) {
    const bucket =
      this.handlers.get(eventType) ?? new Set<EventHandler<SSEEventType>>();

    bucket.add(handler as EventHandler<SSEEventType>);
    this.handlers.set(eventType, bucket);

    return () => {
      bucket.delete(handler as EventHandler<SSEEventType>);
      if (bucket.size === 0) {
        this.handlers.delete(eventType);
      }
    };
  }

  subscribeAll(handler: AnyEventHandler) {
    this.anyHandlers.add(handler);

    return () => {
      this.anyHandlers.delete(handler);
    };
  }

  registerParser<TType extends SSEEventType>(
    eventType: TType,
    parser: MessageParser<TType>,
  ) {
    this.parsers.set(eventType, parser as MessageParser<SSEEventType>);
  }

  dispatch(rawEventType: string, rawData: string) {
    const eventType = rawEventType as SSEEventType;
    const parser =
      this.parsers.get(eventType) ?? this.defaultParser<TTypeGuard<typeof eventType>>;
    const envelope = parser(rawData, rawEventType);

    this.emit(envelope);

    return envelope;
  }

  private emit<TType extends SSEEventType>(envelope: SSEEnvelope<TType>) {
    const eventHandlers = this.handlers.get(envelope.type);
    const payload = envelope.data;

    eventHandlers?.forEach((handler) => {
      handler(
        payload as SSEEventPayloadMap[SSEEventType],
        envelope as SSEEnvelope<SSEEventType>,
      );
    });

    this.anyHandlers.forEach((handler) => handler(payload, envelope));
  }

  private defaultParser<TType extends SSEEventType>(
    rawData: string,
    rawEventType: string,
  ): SSEEnvelope<TType> {
    const parsed = JSON.parse(rawData) as SSEEnvelope<TType>;

    if (!parsed.type) {
      return {
        ...(parsed as Omit<SSEEnvelope<TType>, "type">),
        type: rawEventType as TType,
      };
    }

    return parsed;
  }
}

type TTypeGuard<T> = T extends SSEEventType ? T : SSEEventType;
