import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, apiGet, apiPost } from "@/lib/apiClient";
import type {
  IssuePublicKioskTokenPayload,
  PublicKioskDisplayPayload,
  PublicKioskTokenResponse,
  TokenItem,
} from "@/lib/types";

export interface KioskDisplayState {
  data: PublicKioskDisplayPayload | null;
  issuedToken: TokenItem | null;
  loading: boolean;
  issuing: boolean;
  error: string | null;
}

const initialState: KioskDisplayState = {
  data: null,
  issuedToken: null,
  loading: false,
  issuing: false,
  error: null,
};

function formatPublicKioskError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Cannot reach the server. Check your connection.";
    }
    if (error.status >= 400 && error.status < 500 && error.message.trim().length > 0) {
      return error.message;
    }
  }
  return fallback;
}

/**
 * Fetches public Self-Service Kiosk display settings and active ads from GET /api/display/kiosk.
 */
export const fetchPublicKioskDisplay = createAsyncThunk<
  PublicKioskDisplayPayload,
  void,
  { rejectValue: string }
>("kioskDisplay/fetchDisplay", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<PublicKioskDisplayPayload>("/api/display/kiosk", {
      cache: "no-store",
    });
  } catch (error) {
    return rejectWithValue(
      formatPublicKioskError(error, "Could not load kiosk display. Please try again."),
    );
  }
});

/**
 * Issues a self-service reception token via POST /api/display/kiosk/tokens.
 */
export const issuePublicKioskToken = createAsyncThunk<
  PublicKioskTokenResponse,
  IssuePublicKioskTokenPayload,
  { rejectValue: string }
>("kioskDisplay/issueToken", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<PublicKioskTokenResponse, IssuePublicKioskTokenPayload>(
      "/api/display/kiosk/tokens",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatPublicKioskError(error, "Could not issue token. Please try again."),
    );
  }
});

const kioskDisplaySlice = createSlice({
  name: "kioskDisplay",
  initialState,
  reducers: {
    clearIssuedKioskToken(state) {
      state.issuedToken = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicKioskDisplay.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPublicKioskDisplay.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchPublicKioskDisplay.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Could not load kiosk display.";
      })
      .addCase(issuePublicKioskToken.pending, (state) => {
        state.issuing = true;
        state.error = null;
      })
      .addCase(issuePublicKioskToken.fulfilled, (state, action) => {
        state.issuing = false;
        state.issuedToken = action.payload.token;
      })
      .addCase(issuePublicKioskToken.rejected, (state, action) => {
        state.issuing = false;
        state.error = action.payload ?? "Could not issue token.";
      });
  },
});

export const { clearIssuedKioskToken } = kioskDisplaySlice.actions;
export const kioskDisplayReducer = kioskDisplaySlice.reducer;
