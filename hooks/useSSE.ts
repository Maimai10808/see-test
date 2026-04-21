"use client";

import { useEffect, useState } from "react";

export function useSSE<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<
    "connecting" | "open" | "error" | "closed"
  >("connecting");

  useEffect(() => {
    const es = new EventSource(url);

    es.onopen = () => {
      setStatus("open");
    };

    es.onmessage = (event) => {
      try {
        setData(JSON.parse(event.data));
      } catch (error) {
        console.error("parse error:", error);
      }
    };

    es.onerror = (error) => {
      console.error("sse error:", error);
      setStatus("error");
    };

    return () => {
      es.close();
      setStatus("closed");
    };
  }, [url]);

  return { data, status };
}
