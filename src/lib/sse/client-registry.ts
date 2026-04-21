import { SSEClient } from "./sse-client";

interface RegistryEntry {
  client: SSEClient;
  refs: number;
  disposeTimer: ReturnType<typeof setTimeout> | null;
}

const SHARED_CLIENT_TTL_MS = 15_000;
const registry = new Map<string, RegistryEntry>();

export function acquireSharedSSEClient(
  key: string,
  factory: () => SSEClient,
) {
  const existing = registry.get(key);

  if (existing) {
    existing.refs += 1;

    if (existing.disposeTimer) {
      clearTimeout(existing.disposeTimer);
      existing.disposeTimer = null;
    }

    return existing.client;
  }

  const entry: RegistryEntry = {
    client: factory(),
    refs: 1,
    disposeTimer: null,
  };

  registry.set(key, entry);

  return entry.client;
}

export function releaseSharedSSEClient(key: string) {
  const entry = registry.get(key);

  if (!entry) {
    return;
  }

  entry.refs -= 1;

  if (entry.refs > 0) {
    return;
  }

  entry.disposeTimer = setTimeout(() => {
    const pending = registry.get(key);

    if (!pending || pending.refs > 0) {
      return;
    }

    pending.client.close();
    registry.delete(key);
  }, SHARED_CLIENT_TTL_MS);
}
