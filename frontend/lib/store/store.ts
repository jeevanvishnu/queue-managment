import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { authReducer } from "./slices/authSlice";
import { dashboardReducer } from "./slices/dashboardSlice";
import { realtimeReducer } from "./slices/realtimeSlice";
import { rolesReducer } from "./slices/rolesSlice";
import { toastReducer } from "./slices/toastSlice";
import { usersReducer } from "./slices/usersSlice";

interface AppFoundationState {
  wsConnected: boolean;
}

const initialState: AppFoundationState = {
  wsConnected: false,
};

const appSlice = createSlice({
  name: "app",
  initialState,
  reducers: {
    setWsConnected(state, action: PayloadAction<boolean>) {
      state.wsConnected = action.payload;
    },
  },
});

export const { setWsConnected } = appSlice.actions;

/**
 * Creates a configured Redux store instance for the Next.js App Router client tree.
 */
export function makeStore() {
  return configureStore({
    reducer: {
      app: appSlice.reducer,
      auth: authReducer,
      dashboard: dashboardReducer,
      realtime: realtimeReducer,
      roles: rolesReducer,
      toast: toastReducer,
      users: usersReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const store: AppStore = makeStore();
