import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  WebSocketBroadcastMessage,
  WebSocketEventName,
} from "@/lib/wsClient";

export interface RealtimeState {
  lastEvent: WebSocketEventName | null;
  lastTimestamp: string | null;
  tokenVersion: number;
  doctorVersion: number;
  permissionsVersion: number;
  kioskConfigVersion: number;
  tvConfigVersion: number;
  adsVersion: number;
  patientsVersion: number;
  floorsVersion: number;
  appointmentsVersion: number;
}

const initialState: RealtimeState = {
  lastEvent: null,
  lastTimestamp: null,
  tokenVersion: 0,
  doctorVersion: 0,
  permissionsVersion: 0,
  kioskConfigVersion: 0,
  tvConfigVersion: 0,
  adsVersion: 0,
  patientsVersion: 0,
  floorsVersion: 0,
  appointmentsVersion: 0,
};

const realtimeSlice = createSlice({
  name: "realtime",
  initialState,
  reducers: {
    handleWsMessage(state, action: PayloadAction<WebSocketBroadcastMessage>) {
      const { event, timestamp } = action.payload;
      state.lastEvent = event;
      state.lastTimestamp = timestamp;

      if (event.startsWith("token:")) {
        state.tokenVersion += 1;
      } else if (event === "doctor:status_changed") {
        state.doctorVersion += 1;
      } else if (event === "role_permissions:updated") {
        state.permissionsVersion += 1;
      } else if (event === "kiosk:config_updated") {
        state.kioskConfigVersion += 1;
      } else if (event === "tv:config_updated") {
        state.tvConfigVersion += 1;
      } else if (event === "ads:updated") {
        state.adsVersion += 1;
      } else if (event === "patients:updated") {
        state.patientsVersion += 1;
      } else if (event === "floors:updated") {
        state.floorsVersion += 1;
      } else if (event === "appointments:updated") {
        state.appointmentsVersion += 1;
      }
    },
    resetRealtimeState() {
      return initialState;
    },
  },
});

export const { handleWsMessage, resetRealtimeState } = realtimeSlice.actions;
export const realtimeReducer = realtimeSlice.reducer;
