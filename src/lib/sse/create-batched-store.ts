type Listener = () => void;

interface CreateBatchedStoreOptions<State, Message> {
  initialState: State;
  reduce: (state: State, batch: Message[]) => State;
}

export interface BatchedStore<State, Message> {
  enqueue: (message: Message) => void;
  subscribe: (listener: Listener) => () => void;
  getState: () => State;
  reset: () => void;
  flush: () => void;
}

export function createBatchedStore<State, Message>({
  initialState,
  reduce,
}: CreateBatchedStoreOptions<State, Message>): BatchedStore<State, Message> {
  let state = initialState;
  let queue: Message[] = [];
  let frameId: number | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const listeners = new Set<Listener>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const clearScheduledFlush = () => {
    if (typeof window !== "undefined" && frameId !== null) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }

    if (timeoutId !== null) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
  };

  const flush = () => {
    clearScheduledFlush();

    if (queue.length === 0) {
      return;
    }

    const batch = queue;
    queue = [];
    state = reduce(state, batch);
    notify();
  };

  const scheduleFlush = () => {
    if (frameId !== null || timeoutId !== null) {
      return;
    }

    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      frameId = window.requestAnimationFrame(flush);
      return;
    }

    timeoutId = setTimeout(flush, 16);
  };

  return {
    enqueue(message) {
      queue.push(message);
      scheduleFlush();
    },
    subscribe(listener) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    getState() {
      return state;
    },
    reset() {
      clearScheduledFlush();
      queue = [];
      state = initialState;
      notify();
    },
    flush,
  };
}
