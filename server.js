/* eslint-disable @typescript-eslint/no-require-imports */
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3001;

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);

app.get("/sse", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  if (res.flushHeaders) {
    res.flushHeaders();
  }

  let count = 0;

  const timer = setInterval(() => {
    const payload = {
      count,
      time: new Date().toISOString(),
      message: `hello ${count}`,
    };

    res.write(`data: ${JSON.stringify(payload)}\n\n`);
    count++;
  }, 1000);

  req.on("close", () => {
    clearInterval(timer);
    res.end();
    console.log("client disconnected");
  });
});

app.listen(PORT, () => {
  console.log(`SSE server running at http://localhost:${PORT}`);
});
