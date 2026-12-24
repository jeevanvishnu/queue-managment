import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, apiGet, apiPost } from "@/lib/apiClient";
import type {
  IssuePublicKioskTokenPayload,
  PublicKioskDisplayPayload,
  PublicKioskTokenResponse,
  TokenItem,
  VerifyPublicKioskOtpPayload,
  VisitType,
} from "@/lib/types";

export interface PendingKioskOtp {
  patientName: string;
  mobile: string;
  visitType: VisitType;
  expiresInSeconds: number;
}

export interface KioskDisplayState {
  data: PublicKioskDisplayPayload | null;
  issuedToken: TokenItem | null;
  pendingOtp: PendingKioskOtp | null;
  loading: boolean;
  issuing: boolean;
  verifyingOtp: boolean;
  error: string | null;
}

const initialState: KioskDisplayState = {
  data: null,
  issuedToken: null,
  pendingOtp: null,
  loading: false,
  issuing: false,
  verifyingOtp: false,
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
 * Issues a self-service reception token (or triggers OTP for new patients) via POST /api/display/kiosk/tokens.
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

/**
 * Verifies a 4-digit OTP and issues a self-service kiosk token via POST /api/display/kiosk/tokens/verify-otp.
 */
export const verifyPublicKioskOtp = createAsyncThunk<
  { requiresOtp: false; token: TokenItem },
  VerifyPublicKioskOtpPayload,
  { rejectValue: string }
>("kioskDisplay/verifyOtp", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<{ requiresOtp: false; token: TokenItem }, VerifyPublicKioskOtpPayload>(
      "/api/display/kiosk/tokens/verify-otp",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatPublicKioskError(error, "Could not verify OTP. Please try again."),
    );
  }
});

const kioskDisplaySlice = createSlice({
  name: "kioskDisplay",
  initialState,
  reducers: {
    clearIssuedKioskToken(state) {
      state.issuedToken = null;
      state.pendingOtp = null;
      state.error = null;
    },
    clearPendingKioskOtp(state) {
      state.pendingOtp = null;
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
        if (action.payload.requiresOtp) {
          state.issuedToken = null;
          state.pendingOtp = {
            patientName: action.meta.arg.patientName.trim(),
            mobile: (action.meta.arg.mobile ?? "").trim(),
            visitType: action.meta.arg.visitType ?? "Walk-in",
            expiresInSeconds: action.payload.expiresInSeconds,
          };
        } else {
          state.pendingOtp = null;
          state.issuedToken = action.payload.token;
        }
      })
      .addCase(issuePublicKioskToken.rejected, (state, action) => {
        state.issuing = false;
        state.error = action.payload ?? "Could not issue token.";
      })
      .addCase(verifyPublicKioskOtp.pending, (state) => {
        state.verifyingOtp = true;
        state.error = null;
      })
      .addCase(verifyPublicKioskOtp.fulfilled, (state, action) => {
        state.verifyingOtp = false;
        state.pendingOtp = null;
        state.issuedToken = action.payload.token;
      })
      .addCase(verifyPublicKioskOtp.rejected, (state, action) => {
        state.verifyingOtp = false;
        state.error = action.payload ?? "Could not verify OTP.";
      });
  },
});

export const { clearIssuedKioskToken, clearPendingKioskOtp } = kioskDisplaySlice.actions;
export const kioskDisplayReducer = kioskDisplaySlice.reducer;
