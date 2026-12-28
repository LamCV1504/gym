import { loadEnvConfig } from "@next/env";
import { watchMoments } from "./moments";
import { createChatServer } from "./chat";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
const origin = process.env.CHAT_ORIGIN ?? "http://localhost:3000";
const port = Number(process.env.CHAT_PORT ?? 3001);
const demo = process.env.npm_lifecycle_event === "dev:socket" && process.env.NODE_ENV !== "production";
const { io, db } = createChatServer(origin, demo);
io.listen(port);
console.log(`Chat listening on :${port} for ${origin}`);

watchMoments(io, db);
