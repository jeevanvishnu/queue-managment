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
}

const initialState: RealtimeState = {
  lastEvent: null,
  lastTimestamp: null,
  tokenVersion: 0,
  doctorVersion: 0,
  permissionsVersion: 0,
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
      }
    },
    resetRealtimeState() {
      return initialState;
    },
  },
});

export const { handleWsMessage, resetRealtimeState } = realtimeSlice.actions;
export const realtimeReducer = realtimeSlice.reducer;
