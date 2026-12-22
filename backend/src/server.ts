import dotenv from "dotenv";
import http from "node:http";
import path from "node:path";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import logger from "./config/logger.js";
import { initWebSocketServer } from "./config/websocket.js";

const envFile =
  process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env.development";

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

const port = Number(process.env.PORT ?? 5000);

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    const httpServer = http.createServer(app);
    initWebSocketServer(httpServer);

    httpServer.listen(port, () => {
      logger.info(`Server running on port ${port}`);
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? (error.stack ?? error.message) : String(error);
    logger.error(`Failed to start server: ${message}`);
    process.exit(1);
  }
}

void startServer();
