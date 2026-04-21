"use client";

import { useEffect, useState } from "react";
import { useSSE } from "@/hooks/useSSE";

type SSEMessage = {
  count: number;
  time: string;
  message: string;
};

export default function Page() {
  const { data, status } = useSSE<SSEMessage>("http://localhost:3001/sse");
  const [messages, setMessages] = useState<SSEMessage[]>([]);

  useEffect(() => {
    if (!data) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages((prev) => [data, ...prev].slice(0, 20));
  }, [data]);

  return (
    <main style={{ padding: 24 }}>
      <h1>SSE Demo</h1>
      <p>Status: {status}</p>

      {messages.map((item) => (
        <div key={`${item.count}-${item.time}`}>
          {item.message} - {item.time}
        </div>
      ))}
    </main>
  );
}
