import type { Request, Response } from "express";

export function initSSE(res: Response) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}

export function sendSSE<T>(res: Response, data: T, event?: string) {
  res.write(`id: ${Date.now()}\n`);

  if (event) {
    res.write(`event: ${event}\n`);
  }

  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export function sendSSEComment(res: Response, comment: string) {
  res.write(`: ${comment}\n\n`);
}

export function bindSSEClose(req: Request, onClose: () => void) {
  req.on("close", onClose);
}
