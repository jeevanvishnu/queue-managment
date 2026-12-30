import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, apiGet, apiPost } from "@/lib/apiClient";
import type {
  IssuePublicKioskTokenPayload,
  KioskAppointmentDoctorsPayload,
  PublicKioskDisplayPayload,
  PublicKioskTokenResponse,
  TokenItem,
  VerifyKioskAppointmentPayload,
} from "@/lib/types";

export interface KioskDisplayState {
  data: PublicKioskDisplayPayload | null;
  appointmentDoctors: KioskAppointmentDoctorsPayload | null;
  issuedToken: TokenItem | null;
  loading: boolean;
  appointmentLoading: boolean;
  issuing: boolean;
  error: string | null;
}

const initialState: KioskDisplayState = {
  data: null,
  appointmentDoctors: null,
  issuedToken: null,
  loading: false,
  appointmentLoading: false,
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

/**
 * Fetches appointment-enabled doctors and today's slot grids for the public kiosk.
 */
export const fetchKioskAppointmentDoctors = createAsyncThunk<
  KioskAppointmentDoctorsPayload,
  void,
  { rejectValue: string }
>("kioskDisplay/fetchAppointmentDoctors", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<KioskAppointmentDoctorsPayload>(
      "/api/display/kiosk/appointments/doctors",
      { cache: "no-store" },
    );
  } catch (error) {
    return rejectWithValue(
      formatPublicKioskError(
        error,
        "Could not load appointment doctors. Please try again.",
      ),
    );
  }
});

/**
 * Verifies a booked appointment at the public kiosk and generates a Reception token.
 */
export const verifyKioskAppointment = createAsyncThunk<
  PublicKioskTokenResponse,
  VerifyKioskAppointmentPayload,
  { rejectValue: string }
>("kioskDisplay/verifyAppointment", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<PublicKioskTokenResponse, VerifyKioskAppointmentPayload>(
      "/api/display/kiosk/appointments/verify",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatPublicKioskError(
        error,
        "Could not verify appointment. Please check your details and try again.",
      ),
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
      })
      .addCase(fetchKioskAppointmentDoctors.pending, (state) => {
        state.appointmentLoading = true;
      })
      .addCase(fetchKioskAppointmentDoctors.fulfilled, (state, action) => {
        state.appointmentLoading = false;
        state.appointmentDoctors = action.payload;
      })
      .addCase(fetchKioskAppointmentDoctors.rejected, (state) => {
        state.appointmentLoading = false;
      })
      .addCase(verifyKioskAppointment.pending, (state) => {
        state.issuing = true;
        state.error = null;
      })
      .addCase(verifyKioskAppointment.fulfilled, (state, action) => {
        state.issuing = false;
        state.issuedToken = action.payload.token;
      })
      .addCase(verifyKioskAppointment.rejected, (state, action) => {
        state.issuing = false;
        state.error = action.payload ?? "Could not verify appointment.";
      });
  },
});

export const { clearIssuedKioskToken } = kioskDisplaySlice.actions;
export const kioskDisplayReducer = kioskDisplaySlice.reducer;
