import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  ApiError,
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { DoctorProfile, TokenItem, VitalsRecord } from "@/lib/types";

export interface VitalsSummary {
  waitingForVitals: number;
  inProgress: string | null;
  forwardedToDoctors: number;
}

export interface VitalsQueueResponse {
  tokens: TokenItem[];
}

interface ListDoctorsResponse {
  doctors: DoctorProfile[];
}

export interface TransferVitalsPayload {
  id: string;
  doctorId: string;
  vitals?: VitalsRecord;
}

export interface VitalsState {
  summary: VitalsSummary | null;
  queue: TokenItem[];
  doctors: DoctorProfile[];
  loading: boolean;
  transferring: boolean;
  actionTokenId: string | null;
  error: string | null;
}

const initialState: VitalsState = {
  summary: null,
  queue: [],
  doctors: [],
  loading: false,
  transferring: false,
  actionTokenId: null,
  error: null,
};

/**
 * Fetches Vital Signs Station KPI summary from GET /api/vitals/summary.
 */
export const fetchVitalsSummary = createAsyncThunk<
  VitalsSummary,
  void,
  { rejectValue: string }
>("vitals/fetchVitalsSummary", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<VitalsSummary>("/api/vitals/summary");
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load vitals summary."),
    );
  }
});

/**
 * Fetches FIFO Vital Signs queue from GET /api/vitals/queue.
 */
export const fetchVitalsQueue = createAsyncThunk<
  VitalsQueueResponse,
  void,
  { rejectValue: string }
>("vitals/fetchVitalsQueue", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<VitalsQueueResponse>("/api/vitals/queue");
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load vitals queue."),
    );
  }
});

/**
 * Attempts to load doctors for transfer; returns [] on 403 Forbidden.
 */
export const fetchVitalsDoctors = createAsyncThunk<
  DoctorProfile[],
  void,
  { rejectValue: string }
>("vitals/fetchVitalsDoctors", async (_, { rejectWithValue }) => {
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
 * Calls a token into Vital Signs In Progress via PATCH /api/tokens/:id/call.
 */
export const callVitalsToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("vitals/callVitalsToken", async (id, { rejectWithValue }) => {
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
export const recallVitalsToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("vitals/recallVitalsToken", async (id, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem>(`/api/tokens/${id}/recall`);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to recall token."),
    );
  }
});

/**
 * Places a token On Hold via PATCH /api/tokens/:id/hold.
 */
export const holdVitalsToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("vitals/holdVitalsToken", async (id, { rejectWithValue }) => {
  try {
    return await apiPatch<TokenItem>(`/api/tokens/${id}/hold`);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to hold token."));
  }
});

/**
 * Transfers a token to Consultation for a doctor via PATCH /api/tokens/:id/transfer.
 */
export const transferVitalsToken = createAsyncThunk<
  TokenItem,
  TransferVitalsPayload,
  { rejectValue: string }
>("vitals/transferVitalsToken", async ({ id, doctorId, vitals }, { rejectWithValue }) => {
  try {
    return await apiPatch<
      TokenItem,
      { doctorId: string; vitals?: VitalsRecord }
    >(`/api/tokens/${id}/transfer`, {
      doctorId,
      ...(vitals ? { vitals } : {}),
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to transfer token to doctor."),
    );
  }
});

const vitalsSlice = createSlice({
  name: "vitals",
  initialState,
  reducers: {
    clearVitalsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVitalsSummary.fulfilled, (state, action) => {
        state.summary = action.payload;
      })
      .addCase(fetchVitalsSummary.rejected, (state, action) => {
        state.error = action.payload ?? "Failed to load vitals summary.";
      })
      .addCase(fetchVitalsQueue.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVitalsQueue.fulfilled, (state, action) => {
        state.loading = false;
        state.queue = action.payload.tokens;
      })
      .addCase(fetchVitalsQueue.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load vitals queue.";
      })
      .addCase(fetchVitalsDoctors.fulfilled, (state, action) => {
        state.doctors = action.payload;
      })
      .addCase(callVitalsToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(callVitalsToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.queue = state.queue.map((t) =>
          t.id === action.payload.id ? action.payload : t,
        );
      })
      .addCase(callVitalsToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to call token.";
      })
      .addCase(recallVitalsToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(recallVitalsToken.fulfilled, (state) => {
        state.actionTokenId = null;
      })
      .addCase(recallVitalsToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to recall token.";
      })
      .addCase(holdVitalsToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(holdVitalsToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.queue = state.queue.map((t) =>
          t.id === action.payload.id ? action.payload : t,
        );
      })
      .addCase(holdVitalsToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to hold token.";
      })
      .addCase(transferVitalsToken.pending, (state) => {
        state.transferring = true;
      })
      .addCase(transferVitalsToken.fulfilled, (state, action) => {
        state.transferring = false;
        state.queue = state.queue.filter((t) => t.id !== action.payload.id);
      })
      .addCase(transferVitalsToken.rejected, (state, action) => {
        state.transferring = false;
        state.error = action.payload ?? "Failed to transfer token to doctor.";
      });
  },
});

export const { clearVitalsError } = vitalsSlice.actions;
export const vitalsReducer = vitalsSlice.reducer;
