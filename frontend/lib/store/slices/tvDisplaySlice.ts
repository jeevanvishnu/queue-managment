import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, apiGet } from "@/lib/apiClient";
import type {
  PublicDoctorTvDisplayPayload,
  PublicReceptionTvDisplayPayload,
} from "@/lib/types";

export interface TvDisplayState {
  reception: PublicReceptionTvDisplayPayload | null;
  doctor: PublicDoctorTvDisplayPayload | null;
  loadingReception: boolean;
  loadingDoctor: boolean;
  error: string | null;
}

const initialState: TvDisplayState = {
  reception: null,
  doctor: null,
  loadingReception: false,
  loadingDoctor: false,
  error: null,
};

function formatPublicTvError(error: unknown, fallback: string): string {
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
 * Fetches Reception TV waiting-room display state from GET /api/display/tv/reception.
 */
export const fetchPublicReceptionTvDisplay = createAsyncThunk<
  PublicReceptionTvDisplayPayload,
  void,
  { rejectValue: string }
>("tvDisplay/fetchReception", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<PublicReceptionTvDisplayPayload>(
      "/api/display/tv/reception",
      { cache: "no-store" },
    );
  } catch (error) {
    return rejectWithValue(
      formatPublicTvError(error, "Could not load Reception TV display."),
    );
  }
});

/**
 * Fetches Doctor TV waiting-room display state from GET /api/display/tv/doctor.
 */
export const fetchPublicDoctorTvDisplay = createAsyncThunk<
  PublicDoctorTvDisplayPayload,
  void,
  { rejectValue: string }
>("tvDisplay/fetchDoctor", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<PublicDoctorTvDisplayPayload>("/api/display/tv/doctor", {
      cache: "no-store",
    });
  } catch (error) {
    return rejectWithValue(
      formatPublicTvError(error, "Could not load Doctor TV display."),
    );
  }
});

const tvDisplaySlice = createSlice({
  name: "tvDisplay",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPublicReceptionTvDisplay.pending, (state) => {
        state.loadingReception = true;
        state.error = null;
      })
      .addCase(fetchPublicReceptionTvDisplay.fulfilled, (state, action) => {
        state.loadingReception = false;
        state.reception = action.payload;
      })
      .addCase(fetchPublicReceptionTvDisplay.rejected, (state, action) => {
        state.loadingReception = false;
        state.error = action.payload ?? "Could not load Reception TV display.";
      })
      .addCase(fetchPublicDoctorTvDisplay.pending, (state) => {
        state.loadingDoctor = true;
        state.error = null;
      })
      .addCase(fetchPublicDoctorTvDisplay.fulfilled, (state, action) => {
        state.loadingDoctor = false;
        state.doctor = action.payload;
      })
      .addCase(fetchPublicDoctorTvDisplay.rejected, (state, action) => {
        state.loadingDoctor = false;
        state.error = action.payload ?? "Could not load Doctor TV display.";
      });
  },
});

export const tvDisplayReducer = tvDisplaySlice.reducer;
