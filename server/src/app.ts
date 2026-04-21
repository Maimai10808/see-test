import express from "express";
import cors from "cors";
import sseRouter from "./routes/sse.route";

const app = express();
const PORT = 3001;

app.use(
  cors({
    origin: "http://localhost:3000",
  }),
);

app.use("/api", sseRouter);

app.listen(PORT, () => {
  console.log(`SSE server running at http://localhost:${PORT}`);
});
