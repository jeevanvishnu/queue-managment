import { configureStore, createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { appointmentReducer } from "./slices/appointmentSlice";
import { authReducer } from "./slices/authSlice";
import { dashboardReducer } from "./slices/dashboardSlice";
import { doctorConsoleReducer } from "./slices/doctorConsoleSlice";
import { doctorsReducer } from "./slices/doctorsSlice";
import { kioskAdminReducer } from "./slices/kioskAdminSlice";
import { kioskDisplayReducer } from "./slices/kioskDisplaySlice";
import { patientsReducer } from "./slices/patientsSlice";
import { realtimeReducer } from "./slices/realtimeSlice";
import { receptionReducer } from "./slices/receptionSlice";
import { rolesReducer } from "./slices/rolesSlice";
import { toastReducer } from "./slices/toastSlice";
import { tvDisplayReducer } from "./slices/tvDisplaySlice";
import { usersReducer } from "./slices/usersSlice";
import { vitalsReducer } from "./slices/vitalsSlice";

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
      appointments: appointmentReducer,
      auth: authReducer,
      dashboard: dashboardReducer,
      doctorConsole: doctorConsoleReducer,
      doctors: doctorsReducer,
      kioskAdmin: kioskAdminReducer,
      kioskDisplay: kioskDisplayReducer,
      patients: patientsReducer,
      realtime: realtimeReducer,
      reception: receptionReducer,
      roles: rolesReducer,
      toast: toastReducer,
      tvDisplay: tvDisplayReducer,
      users: usersReducer,
      vitals: vitalsReducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        immutableCheck: false,
      }),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

export const store: AppStore = makeStore();
