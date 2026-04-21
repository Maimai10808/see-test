# SSE module layout

- `src/types/sse.ts`: SSE event envelope, payload types and parser signatures.
- `src/lib/sse/`: transport layer, reconnect policy, dispatcher, batched store and shared client registry.
- `src/hooks/sse/`: client acquisition hook. Keeps App Router page code away from transport details.
- `src/features/*/`: one domain store plus one domain hook per business stream.
- `src/features/trading-terminal/trading-terminal.tsx`: UI consumption layer, close to a trading terminal page instead of a toy list demo.
