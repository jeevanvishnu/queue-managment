import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { DoctorProfile, TokenItem, VisitType } from "@/lib/types";

export interface ReceptionSummary {
  waitingAtReception: number;
  nowCalling: string | null;
  sentToVitalSigns: number;
}

export interface ReceptionQueueResponse {
  tokens: TokenItem[];
  appointmentWaitingCount: number;
}

interface ListDoctorsResponse {
  doctors: DoctorProfile[];
}

export interface CreateReceptionTokenPayload {
  patientName: string;
  patientMeta?: string;
  visitType: VisitType;
  assignedTo?: string;
  doctorId?: string;
  slotDate?: string;
  slotTime?: string;
}

export interface CreateReceptionOnlyTokenPayload {
  patientName: string;
  comments?: string;
  visitType?: VisitType;
}

export interface CreateVitalTokenPayload {
  patientName: string;
  comments?: string;
  visitType?: VisitType;
  doctorId?: string;
}

export interface CreateReportTokenPayload {
  patientName: string;
  doctorId: string;
  comments?: string;
  visitType?: VisitType;
}

export interface CreateRevisitTokenPayload {
  patientName: string;
  comments?: string;
  visitType?: VisitType;
  doctorId?: string;
}

export interface ReceptionState {
  summary: ReceptionSummary | null;
  queue: TokenItem[];
  appointmentWaitingCount: number;
  doctors: DoctorProfile[];
  loading: boolean;
  submitting: boolean;
  actionTokenId: string | null;
  error: string | null;
}

const initialState: ReceptionState = {
  summary: null,
  queue: [],
  appointmentWaitingCount: 0,
  doctors: [],
  loading: false,
  submitting: false,
  actionTokenId: null,
  error: null,
};

/**
 * Fetches Receptionist Console KPI summary from GET /api/reception/summary.
 */
export const fetchReceptionSummary = createAsyncThunk<
  ReceptionSummary,
  void,
  { rejectValue: string }
>("reception/fetchReceptionSummary", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<ReceptionSummary>("/api/reception/summary");
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load reception summary."),
    );
  }
});

/**
 * Fetches FIFO Reception queue from GET /api/reception/queue.
 */
export const fetchReceptionQueue = createAsyncThunk<
  ReceptionQueueResponse,
  VisitType | "All" | undefined,
  { rejectValue: string }
>("reception/fetchReceptionQueue", async (visitType, { rejectWithValue }) => {
  try {
    return await apiGet<ReceptionQueueResponse>("/api/reception/queue", {
      params: {
        visitType: visitType && visitType !== "All" ? visitType : undefined,
      },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load reception queue."),
    );
  }
});

/**
 * Attempts to load doctors for optional assignment; returns [] on 403 Forbidden.
 */
export const fetchReceptionDoctors = createAsyncThunk<
  DoctorProfile[],
  void,
  { rejectValue: string }
>("reception/fetchReceptionDoctors", async (_, { rejectWithValue }) => {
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
 * Issues a new Reception token via POST /api/tokens.
 */
export const createToken = createAsyncThunk<
  TokenItem,
  CreateReceptionTokenPayload,
  { rejectValue: string }
>("reception/createToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateReceptionTokenPayload>(
      "/api/tokens",
      payload,
    );
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to create token."));
  }
});

/**
 * Creates a Reception-only token via POST /api/tokens/reception.
 */
export const createReceptionToken = createAsyncThunk<
  TokenItem,
  CreateReceptionOnlyTokenPayload,
  { rejectValue: string }
>("reception/createReceptionToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateReceptionOnlyTokenPayload>(
      "/api/tokens/reception",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create reception token."),
    );
  }
});

/**
 * Creates a token directly in Vital Signs via POST /api/tokens/vital.
 */
export const createVitalToken = createAsyncThunk<
  TokenItem,
  CreateVitalTokenPayload,
  { rejectValue: string }
>("reception/createVitalToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateVitalTokenPayload>(
      "/api/tokens/vital",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create vital signs token."),
    );
  }
});

/**
 * Creates a Report token directly in Consultation for the selected doctor via POST /api/tokens/report.
 */
export const createReportToken = createAsyncThunk<
  TokenItem,
  CreateReportTokenPayload,
  { rejectValue: string }
>("reception/createReportToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateReportTokenPayload>(
      "/api/tokens/report",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create report token."),
    );
  }
});

/**
 * Creates a Revisit token directly in Vital Signs via POST /api/tokens/revisit.
 */
export const createRevisitToken = createAsyncThunk<
  TokenItem,
  CreateRevisitTokenPayload,
  { rejectValue: string }
>("reception/createRevisitToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateRevisitTokenPayload>(
      "/api/tokens/revisit",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create revisit token."),
    );
  }
});

/**
 * Calls a token into Reception In Progress via PATCH /api/tokens/:id/call.
 */
export const callToken = createAsyncThunk<
  TokenItem,
  { id: string; assignedTo?: string },
  { rejectValue: string }
>("reception/callToken", async ({ id, assignedTo }, { rejectWithValue }) => {
  try {
    return await apiPatch<TokenItem, { assignedTo?: string }>(
      `/api/tokens/${id}/call`,
      assignedTo ? { assignedTo } : {},
    );
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to call token."));
  }
});

/**
 * Broadcasts a WebSocket recall event via POST /api/tokens/:id/recall.
 */
export const recallToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("reception/recallToken", async (id, { rejectWithValue }) => {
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
export const holdToken = createAsyncThunk<
  TokenItem,
  string,
  { rejectValue: string }
>("reception/holdToken", async (id, { rejectWithValue }) => {
  try {
    return await apiPatch<TokenItem>(`/api/tokens/${id}/hold`);
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to hold token."));
  }
});

/**
 * Deletes/cancels a token via DELETE /api/tokens/:id.
 */
export const deleteToken = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("reception/deleteToken", async (id, { rejectWithValue }) => {
  try {
    await apiDelete<unknown>(`/api/tokens/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to remove token."),
    );
  }
});

const receptionSlice = createSlice({
  name: "reception",
  initialState,
  reducers: {
    clearReceptionError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchReceptionSummary.fulfilled, (state, action) => {
        state.summary = action.payload;
      })
      .addCase(fetchReceptionSummary.rejected, (state, action) => {
        state.error = action.payload ?? "Failed to load reception summary.";
      })
      .addCase(fetchReceptionQueue.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchReceptionQueue.fulfilled, (state, action) => {
        state.loading = false;
        state.queue = action.payload.tokens;
        state.appointmentWaitingCount = action.payload.appointmentWaitingCount;
      })
      .addCase(fetchReceptionQueue.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load reception queue.";
      })
      .addCase(fetchReceptionDoctors.fulfilled, (state, action) => {
        state.doctors = action.payload;
      })
      .addCase(createReceptionToken.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createReceptionToken.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createReceptionToken.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create reception token.";
      })
      .addCase(createVitalToken.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createVitalToken.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createVitalToken.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create vital signs token.";
      })
      .addCase(createReportToken.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createReportToken.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createReportToken.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create report token.";
      })
      .addCase(createRevisitToken.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createRevisitToken.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createRevisitToken.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create revisit token.";
      })
      .addCase(callToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg.id;
      })
      .addCase(callToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.queue = state.queue.map((t) =>
          t.id === action.payload.id ? action.payload : t,
        );
      })
      .addCase(callToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to call token.";
      })
      .addCase(recallToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(recallToken.fulfilled, (state) => {
        state.actionTokenId = null;
      })
      .addCase(recallToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to recall token.";
      })
      .addCase(holdToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(holdToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.queue = state.queue.map((t) =>
          t.id === action.payload.id ? action.payload : t,
        );
      })
      .addCase(holdToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to hold token.";
      })
      .addCase(deleteToken.pending, (state, action) => {
        state.actionTokenId = action.meta.arg;
      })
      .addCase(deleteToken.fulfilled, (state, action) => {
        state.actionTokenId = null;
        state.queue = state.queue.filter((t) => t.id !== action.payload);
      })
      .addCase(deleteToken.rejected, (state, action) => {
        state.actionTokenId = null;
        state.error = action.payload ?? "Failed to remove token.";
      });
  },
});

export const { clearReceptionError } = receptionSlice.actions;
export const receptionReducer = receptionSlice.reducer;
