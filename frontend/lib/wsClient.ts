export interface TokenEventPayload {
  id: string;
  tokenNumber: string;
  patientName: string;
  visitType: string;
  stage: string;
  status: string;
  assignedTo: string;
  doctorId?: string | null;
  stageUpdatedAt?: string;
  completedAt?: string | null;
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

export interface UserStationUpdatedEventPayload {
  id: string;
  role: string;
  assignedStation: string;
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
  "kiosk:config_updated": Record<string, unknown>;
  "tv:config_updated": Record<string, unknown>;
  "ads:updated": Record<string, unknown>;
  "patients:updated": Record<string, unknown>;
  "user:station_updated": UserStationUpdatedEventPayload;
  "floors:updated": Record<string, unknown>;
  "appointments:updated": Record<string, unknown>;
}

export type WebSocketEventName = keyof WebSocketEventPayloads;

export type WebSocketBroadcastMessage = {
  [K in WebSocketEventName]: {
    event: K;
    payload: WebSocketEventPayloads[K];
    timestamp: string;
  };
}[WebSocketEventName];

export interface ClinicWsClientOptions {
  onOpen?: () => void;
  onClose?: () => void;
  onMessage: (message: WebSocketBroadcastMessage) => void;
}

export interface ClinicWsClient {
  connect: () => void;
  disconnect: () => void;
}

const VALID_EVENT_NAMES = new Set<string>([
  "token:created",
  "token:stage_changed",
  "token:status_changed",
  "token:called",
  "token:recalled",
  "token:held",
  "token:deleted",
  "token:completed",
  "doctor:status_changed",
  "role_permissions:updated",
  "kiosk:config_updated",
  "tv:config_updated",
  "ads:updated",
  "patients:updated",
  "user:station_updated",
  "floors:updated",
]);

const BASE_RECONNECT_MS = 1000;
const MAX_RECONNECT_MS = 15000;

function getWebSocketUrl(): string | null {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!apiUrl) {
    return null;
  }
  const normalized = apiUrl.replace(/\/+$/, "");
  if (normalized.startsWith("https://")) {
    return `wss://${normalized.slice("https://".length)}`;
  }
  if (normalized.startsWith("http://")) {
    return `ws://${normalized.slice("http://".length)}`;
  }
  return normalized;
}

function parseWsMessage(raw: string): WebSocketBroadcastMessage | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.event !== "string" ||
      !VALID_EVENT_NAMES.has(candidate.event) ||
      typeof candidate.payload !== "object" ||
      candidate.payload === null
    ) {
      return null;
    }
    return parsed as WebSocketBroadcastMessage;
  } catch {
    return null;
  }
}

/**
 * Creates a resilient WebSocket client with exponential backoff reconnects.
 */
export function createClinicWsClient(
  options: ClinicWsClientOptions,
): ClinicWsClient {
  let socket: WebSocket | null = null;
  let reconnectTimer: number | null = null;
  let reconnectAttempt = 0;
  let shouldReconnect = false;

  function clearReconnectTimer() {
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function scheduleReconnect() {
    if (!shouldReconnect || reconnectTimer !== null) {
      return;
    }
    const delay = Math.min(
      BASE_RECONNECT_MS * 2 ** reconnectAttempt,
      MAX_RECONNECT_MS,
    );
    reconnectAttempt += 1;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      openSocket();
    }, delay);
  }

  function openSocket() {
    if (!shouldReconnect || typeof window === "undefined") {
      return;
    }
    const url = getWebSocketUrl();
    if (!url) {
      return;
    }

    const currentSocket = new WebSocket(url);
    socket = currentSocket;

    currentSocket.onopen = () => {
      if (!shouldReconnect || socket !== currentSocket) {
        currentSocket.close(1000, "Client disconnected");
        return;
      }
      reconnectAttempt = 0;
      options.onOpen?.();
    };

    currentSocket.onmessage = (event: MessageEvent<string>) => {
      if (typeof event.data !== "string") {
        return;
      }
      const message = parseWsMessage(event.data);
      if (message) {
        options.onMessage(message);
      }
    };

    currentSocket.onclose = () => {
      if (socket === currentSocket) {
        socket = null;
        options.onClose?.();
        scheduleReconnect();
      }
    };

    currentSocket.onerror = () => {
      if (
        currentSocket.readyState === WebSocket.OPEN ||
        currentSocket.readyState === WebSocket.CONNECTING
      ) {
        currentSocket.close();
      }
    };
  }

  return {
    connect() {
      if (shouldReconnect) {
        return;
      }
      shouldReconnect = true;
      openSocket();
    },
    disconnect() {
      shouldReconnect = false;
      clearReconnectTimer();
      if (socket) {
        const currentSocket = socket;
        socket = null;
        if (currentSocket.readyState === WebSocket.OPEN) {
          currentSocket.close(1000, "Client disconnected");
        }
      }
      options.onClose?.();
    },
  };
}
