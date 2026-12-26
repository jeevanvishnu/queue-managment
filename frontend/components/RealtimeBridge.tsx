"use client";

import { useEffect } from "react";
import { createClinicWsClient } from "@/lib/wsClient";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  applyRolePermissionUpdate,
  applyUserStationUpdate,
} from "@/lib/store/slices/authSlice";
import {
  handleWsMessage,
  resetRealtimeState,
} from "@/lib/store/slices/realtimeSlice";
import { setWsConnected } from "@/lib/store/store";

/**
 * Maintains a WebSocket connection while a staff user is authenticated
 * and dispatches real-time events into Redux.
 */
export function RealtimeBridge() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.user?.id ?? null);

  useEffect(() => {
    if (!userId) {
      dispatch(setWsConnected(false));
      dispatch(resetRealtimeState());
      return;
    }

    const client = createClinicWsClient({
      onOpen: () => {
        dispatch(setWsConnected(true));
      },
      onClose: () => {
        dispatch(setWsConnected(false));
      },
      onMessage: (message) => {
        dispatch(handleWsMessage(message));
        if (message.event === "role_permissions:updated") {
          dispatch(applyRolePermissionUpdate(message.payload));
        } else if (message.event === "user:station_updated") {
          dispatch(applyUserStationUpdate(message.payload));
        }
      },
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, [dispatch, userId]);

  return null;
}
