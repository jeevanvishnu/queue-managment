import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { TokenItem, TokenStage, TokenStatus, VisitType } from "@/lib/types";

export type DashboardSlaStatus = "On Track" | "At Risk" | "Breached";
export type DashboardPeriod = "today" | "weekly" | "monthly";

export interface DashboardSummary {
  totalTokensToday: {
    count: number;
    deltaPctVsYesterday: number;
  };
  walkInTokens: {
    count: number;
    sharePct: number;
  };
  appointmentTokens: {
    count: number;
    sharePct: number;
  };
  currentlyPending: {
    count: number;
    avgWaitMinutes: number;
    slaStatus: DashboardSlaStatus;
  };
  stageCounts: Record<TokenStage, number>;
}

export interface DashboardBottleneckRow {
  station: string;
  stage: Exclude<TokenStage, "Completed">;
  doctorId: string | null;
  waitingCount: number;
  avgWaitMinutes: number;
  oldestPendingToken: string | null;
  loadPct: number;
}

export interface DashboardTokenFilters {
  period?: DashboardPeriod;
  stage?: TokenStage | "All";
  visitType?: VisitType | "All";
  assignedTo?: string | null;
}

export interface CreateDashboardTokenPayload {
  patientName: string;
  patientMeta?: string;
  visitType: VisitType;
  assignedTo?: string;
  doctorId?: string;
  slotDate?: string;
  slotTime?: string;
}

export interface UpdateTokenStagePayload {
  tokenId: string;
  stage: TokenStage;
  status?: TokenStatus;
  assignedTo?: string;
  doctorId?: string;
}

export interface DashboardState {
  summary: DashboardSummary | null;
  tokens: TokenItem[];
  bottlenecks: DashboardBottleneckRow[];
  loading: boolean;
  updatingTokenId: string | null;
  error: string | null;
}

const initialState: DashboardState = {
  summary: null,
  tokens: [],
  bottlenecks: [],
  loading: false,
  updatingTokenId: null,
  error: null,
};

/**
 * Fetches admin dashboard KPIs and stage counts from GET /api/dashboard/summary.
 */
export const fetchSummary = createAsyncThunk<
  DashboardSummary,
  DashboardPeriod | undefined,
  { rejectValue: string }
>("dashboard/fetchSummary", async (period = "today", { rejectWithValue }) => {
  try {
    return await apiGet<DashboardSummary>("/api/dashboard/summary", {
      params: { period },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load dashboard summary."),
    );
  }
});

/**
 * Fetches live dashboard tokens with optional filters from GET /api/dashboard/tokens.
 */
export const fetchTokens = createAsyncThunk<
  TokenItem[],
  DashboardTokenFilters | undefined,
  { rejectValue: string }
>("dashboard/fetchTokens", async (filters, { rejectWithValue }) => {
  try {
    return await apiGet<TokenItem[]>("/api/dashboard/tokens", {
      params: {
        period: filters?.period ?? "today",
        stage: filters?.stage && filters.stage !== "All" ? filters.stage : undefined,
        visitType:
          filters?.visitType && filters.visitType !== "All"
            ? filters.visitType
            : undefined,
        assignedTo: filters?.assignedTo ?? undefined,
      },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load dashboard tokens."),
    );
  }
});

/**
 * Fetches station and doctor queue bottlenecks from GET /api/dashboard/bottlenecks.
 */
export const fetchBottlenecks = createAsyncThunk<
  DashboardBottleneckRow[],
  DashboardPeriod | undefined,
  { rejectValue: string }
>("dashboard/fetchBottlenecks", async (period = "today", { rejectWithValue }) => {
  try {
    return await apiGet<DashboardBottleneckRow[]>("/api/dashboard/bottlenecks", {
      params: { period },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load queue bottlenecks."),
    );
  }
});

/**
 * Creates a new token via POST /api/tokens.
 */
export const createToken = createAsyncThunk<
  TokenItem,
  CreateDashboardTokenPayload,
  { rejectValue: string }
>("dashboard/createToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<TokenItem, CreateDashboardTokenPayload>(
      "/api/tokens",
      payload,
    );
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Failed to create token."));
  }
});

/**
 * Advances or updates a token stage via PATCH /api/tokens/:id/stage.
 */
export const updateTokenStage = createAsyncThunk<
  TokenItem,
  UpdateTokenStagePayload,
  { rejectValue: string }
>(
  "dashboard/updateTokenStage",
  async ({ tokenId, ...body }, { rejectWithValue }) => {
    try {
      return await apiPatch<TokenItem, Omit<UpdateTokenStagePayload, "tokenId">>(
        `/api/tokens/${tokenId}/stage`,
        body,
      );
    } catch (error) {
      return rejectWithValue(
        getApiErrorMessage(error, "Failed to update token stage."),
      );
    }
  },
);

const dashboardSlice = createSlice({
  name: "dashboard",
  initialState,
  reducers: {
    clearDashboardError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSummary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(fetchSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load dashboard summary.";
      })
      .addCase(fetchTokens.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTokens.fulfilled, (state, action) => {
        state.loading = false;
        state.tokens = action.payload;
      })
      .addCase(fetchTokens.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load dashboard tokens.";
      })
      .addCase(fetchBottlenecks.fulfilled, (state, action) => {
        state.bottlenecks = action.payload;
      })
      .addCase(fetchBottlenecks.rejected, (state, action) => {
        state.error = action.payload ?? "Failed to load queue bottlenecks.";
      })
      .addCase(createToken.fulfilled, (state, action) => {
        state.tokens = [action.payload, ...state.tokens];
      })
      .addCase(updateTokenStage.pending, (state, action) => {
        state.updatingTokenId = action.meta.arg.tokenId;
        state.error = null;
      })
      .addCase(updateTokenStage.fulfilled, (state, action) => {
        state.updatingTokenId = null;
        state.tokens = state.tokens.map((token) =>
          token.id === action.payload.id ? action.payload : token,
        );
      })
      .addCase(updateTokenStage.rejected, (state, action) => {
        state.updatingTokenId = null;
        state.error = action.payload ?? "Failed to update token stage.";
      });
  },
});

export const { clearDashboardError } = dashboardSlice.actions;
export const dashboardReducer = dashboardSlice.reducer;
