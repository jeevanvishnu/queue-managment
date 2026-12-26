import http from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { getPort } from "./config/envConfig.js";
import logger from "./config/logger.js";
import { initWebSocketServer } from "./config/websocket.js";

const port = getPort();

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
