import type http from "node:http";
import websocket, {
  type connection as WebSocketConnection,
  type request as WebSocketRequest,
} from "websocket";
import { getFrontendUrl } from "./envConfig.js";
import logger from "./logger.js";

const { server: WebSocketServer } = websocket;

export interface TokenEventPayload {
  id: string;
  tokenNumber: string;
  patientName: string;
  visitType: string;
  stage: string;
  status: string;
  assignedTo: string;
  doctorId?: string | null;
  stageUpdatedAt?: string | Date;
  completedAt?: string | Date | null;
}

export interface DoctorStatusEventPayload {
  id: string;
  name: string;
  status: string;
  room?: string;
}

export interface RolePermissionsEventPayload {
  id: string;
  capability: string;
  adminEnabled: boolean;
  receptionistEnabled: boolean;
  vitalsNurseEnabled: boolean;
  doctorEnabled: boolean;
}

export interface KioskConfigEventPayload {
  kioskDisplayEnabled: boolean;
  kioskOfflineMessage: string;
  updatedAt: string | Date;
}

export interface TvConfigEventPayload {
  tvDisplayEnabled: boolean;
  receptionTvEnabled: boolean;
  doctorTvEnabled: boolean;
  tvOfflineMessage: string;
  updatedAt: string | Date;
}

export interface AdsUpdatedEventPayload {
  action: "created" | "updated" | "status_changed" | "deleted";
  adId: string;
}

export interface PatientsUpdatedEventPayload {
  action: "registered" | "visit_incremented" | "updated" | "deleted";
  patientId: string;
}

export interface UserStationUpdatedEventPayload {
  id: string;
  role: string;
  assignedStation: string;
}

export interface FloorsUpdatedEventPayload {
  action: "created" | "updated" | "status_changed" | "deleted";
  floorId: string;
}

export interface AppointmentsUpdatedEventPayload {
  action: "created" | "checked_in" | "cancelled";
  appointmentId: string;
  doctorId: string;
  slotDate: string;
}

export interface WebSocketEventPayloads {
  "token:created": TokenEventPayload;
  "token:stage_changed": TokenEventPayload;
  "token:status_changed": TokenEventPayload;
  "token:called": TokenEventPayload;
  "token:recalled": TokenEventPayload;
  "token:held": TokenEventPayload;
  "token:deleted": TokenEventPayload;
  "token:completed": TokenEventPayload;
  "doctor:status_changed": DoctorStatusEventPayload;
  "role_permissions:updated": RolePermissionsEventPayload;
  "kiosk:config_updated": KioskConfigEventPayload;
  "tv:config_updated": TvConfigEventPayload;
  "ads:updated": AdsUpdatedEventPayload;
  "patients:updated": PatientsUpdatedEventPayload;
  "user:station_updated": UserStationUpdatedEventPayload;
  "appointments:updated": AppointmentsUpdatedEventPayload;
  "floors:updated": FloorsUpdatedEventPayload;
}

export type WebSocketEventName = keyof WebSocketEventPayloads;

export interface WebSocketBroadcastMessage<T extends WebSocketEventName> {
  event: T;
  payload: WebSocketEventPayloads[T];
  timestamp: string;
}

const clients = new Set<WebSocketConnection>();
let wsServer: InstanceType<typeof WebSocketServer> | null = null;

/**
 * Validates whether an incoming WebSocket upgrade origin is permitted.
 */
function isOriginAllowed(origin: string | undefined): boolean {
  const allowedOrigin = getFrontendUrl();

  if (!origin) {
    return process.env.NODE_ENV !== "production";
  }

  return origin === allowedOrigin;
}

/**
 * Attaches the WebSocket server to the given HTTP server and tracks active clients.
 */
export function initWebSocketServer(
  httpServer: http.Server,
): InstanceType<typeof WebSocketServer> {
  if (wsServer) {
    return wsServer;
  }

  wsServer = new WebSocketServer({
    httpServer,
    autoAcceptConnections: false,
  });

  wsServer.on("request", (req: WebSocketRequest) => {
    if (!isOriginAllowed(req.origin)) {
      req.reject(403, "Origin not allowed");
      logger.warn(
        `Rejected WebSocket connection from origin: ${req.origin ?? "unknown"}`,
      );
      return;
    }

    const conn = req.accept(null, req.origin);
    clients.add(conn);
    logger.info(`WebSocket client connected (active: ${clients.size})`);

    const pingTimer = setInterval(() => {
      if (conn.connected) {
        conn.ping("keepalive");
      }
    }, 25000);

    conn.on("close", () => {
      clearInterval(pingTimer);
      clients.delete(conn);
      logger.info(`WebSocket client disconnected (active: ${clients.size})`);
    });

    conn.on("error", (error: Error) => {
      clearInterval(pingTimer);
      clients.delete(conn);
      const errCode = (error as NodeJS.ErrnoException).code;
      if (errCode === "ECONNRESET") {
        logger.info(
          `WebSocket client connection reset (active: ${clients.size})`,
        );
        return;
      }
      logger.error(`WebSocket connection error: ${error.message}`);
    });
  });

  logger.info("WebSocket server attached");
  return wsServer;
}

/**
 * Broadcasts a typed real-time event to all connected WebSocket clients.
 */
export function broadcastEvent<T extends WebSocketEventName>(
  event: T,
  payload: WebSocketEventPayloads[T],
): void {
  const message: WebSocketBroadcastMessage<T> = {
    event,
    payload,
    timestamp: new Date().toISOString(),
  };

  const serialized = JSON.stringify(message);

  for (const conn of clients) {
    if (!conn.connected) {
      clients.delete(conn);
      continue;
    }

    try {
      conn.sendUTF(serialized);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      logger.error(`Failed to broadcast WebSocket event: ${errorMessage}`);
    }
  }
}

/**
 * Returns the number of currently connected WebSocket clients.
 */
export function getConnectedClientCount(): number {
  return clients.size;
}
