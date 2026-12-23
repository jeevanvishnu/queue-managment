import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  ApiError,
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { DoctorProfile, TokenItem } from "@/lib/types";

export interface DoctorConsoleKpis {
  myWaitingQueue: number;
  currentPatientToken: string | null;
  completedToday: number;
}

export interface DoctorConsoleResponse {
  doctor: DoctorProfile;
  kpis: DoctorConsoleKpis;
  currentPatient: TokenItem | null;
  waitingQueue: TokenItem[];
}

interface ListDoctorsResponse {
  doctors: DoctorProfile[];
}

export interface CompleteDoctorTokenPayload {
  id: string;
  consultationNotes?: string;
}

export interface DoctorConsoleState {
  doctor: DoctorProfile | null;
  kpis: DoctorConsoleKpis | null;
  currentPatient: TokenItem | null;
  waitingQueue: TokenItem[];
  doctors: DoctorProfile[];
  loading: boolean;
  completing: boolean;
  actionTokenId: string | null;
  error: string | null;
}

const initialState: DoctorConsoleState = {
  doctor: null,
  kpis: null,
  currentPatient: null,
  waitingQueue: [],
  doctors: [],
  loading: false,
  completing: false,
  actionTokenId: null,
  error: null,
};

/**
 * Attempts to load doctors for the console selector; returns [] on 403 Forbidden.
 */
export const fetchConsoleDoctors = createAsyncThunk<
  DoctorProfile[],
  void,
  { rejectValue: string }
>("doctorConsole/fetchConsoleDoctors", async (_, { rejectWithValue }) => {
  try {
    const res = await apiGet<ListDoctorsResponse>("/api/doctors");
    return res.doctors;
  } catch (error) {
    if (error instanceof ApiError && error.status === 403) {
      return [];
    }
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load doctors."),
    );
  }
});

/**
 * Fetches Doctor Consultation Console KPIs, active patient, and FIFO queue.
 */
export const fetchDoctorConsole = createAsyncThunk<
  DoctorConsoleResponse,
  string,
  { rejectValue: string }
>("doctorConsole/fetchDoctorConsole", async (doctorId, { rejectWithValue }) => {
  try {
    return await apiGet<DoctorConsoleResponse>(
      `/api/doctors/${doctorId}/console`,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load doctor console."),
    );
  }
});

/**
 * Calls a token into Consultation In Progress via PATCH /api/tokens/:id/call.
 */
export const callDoctorToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("doctorConsole/callDoctorToken", async (id, { rejectWithValue }) => {
  try {
    return await apiPatch<TokenItem, Record<string, never>>(
      `/api/tokens/${id}/call`,
      {},
    );
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to call token."));
  }
});

/**
 * Broadcasts a WebSocket recall event via POST /api/tokens/:id/recall.
 */
export const recallDoctorToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("doctorConsole/recallDoctorToken", async (id, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem>(`/api/tokens/${id}/recall`);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to recall token."),
    );
  }
});

/**
 * Marks a consultation token as Completed via PATCH /api/tokens/:id/complete.
 */
export const completeDoctorToken = createAsyncThunk<
  TokenItem,
  CompleteDoctorTokenPayload,
  { rejectValue: string }
>(
  "doctorConsole/completeDoctorToken",
  async ({ id, consultationNotes }, { rejectWithValue }) => {
    try {
      return await apiPatch<TokenItem, { consultationNotes?: string }>(
        `/api/tokens/${id}/complete`,
        consultationNotes ? { consultationNotes } : {},
      );
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to complete consultation."),
      );
    }
  },
);

const doctorConsoleSlice = createSlice({
  name: "doctorConsole",
  initialState,
  reducers: {
    clearDoctorConsoleError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConsoleDoctors.fulfilled, (state, action) => {
        state.doctors = action.payload;
      })
      .addCase(fetchDoctorConsole.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDoctorConsole.fulfilled, (state, action) => {
        state.loading = false;
        state.doctor = action.payload.doctor;
        state.kpis = action.payload.kpis;
        state.currentPatient = action.payload.currentPatient;
        state.waitingQueue = action.payload.waitingQueue;
      })
      .addCase(fetchDoctorConsole.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load doctor console.";
      })
      .addCase(callDoctorToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(callDoctorToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.currentPatient = action.payload;
        state.waitingQueue = state.waitingQueue.filter(
          (t) => t.id !== action.payload.id,
        );
      })
      .addCase(callDoctorToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to call token.";
      })
      .addCase(recallDoctorToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(recallDoctorToken.fulfilled, (state) => {
        state.actionTokenId = null;
      })
      .addCase(recallDoctorToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to recall token.";
      })
      .addCase(completeDoctorToken.pending, (state) => {
        state.completing = true;
      })
      .addCase(completeDoctorToken.fulfilled, (state) => {
        state.completing = false;
        state.currentPatient = null;
      })
      .addCase(completeDoctorToken.rejected, (state, action) => {
        state.completing = false;
        state.error = action.payload ?? "Failed to complete consultation.";
      });
  },
});

export const { clearDoctorConsoleError } = doctorConsoleSlice.actions;
export const doctorConsoleReducer = doctorConsoleSlice.reducer;
