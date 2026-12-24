import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { DoctorAvailability, DoctorProfile } from "@/lib/types";

export interface DoctorSummary {
  totalDoctors: number;
  availableNow: number;
  inConsultation: number;
  onBreakOrOffline: number;
}

export interface DoctorWithQueueLoad extends DoctorProfile {
  queueLoad: number;
}

export interface ListDoctorsResponse {
  summary: DoctorSummary;
  doctors: DoctorWithQueueLoad[];
}

export interface DoctorsFilterParams {
  status?: DoctorAvailability | "All";
  search?: string;
}

export interface CreateDoctorPayload {
  firstName: string;
  lastName: string;
  qualification: string;
  specialty: string;
  room: string;
  shiftHours: string;
  status?: DoctorAvailability;
  linkedUserId?: string | null;
}

export interface UpdateDoctorPayload {
  id: string;
  firstName?: string;
  lastName?: string;
  qualification?: string;
  specialty?: string;
  room?: string;
  shiftHours?: string;
  status?: DoctorAvailability;
  linkedUserId?: string | null;
}

export interface DoctorsState {
  summary: DoctorSummary | null;
  items: DoctorWithQueueLoad[];
  loading: boolean;
  submitting: boolean;
  deletingId: string | null;
  error: string | null;
}

const initialState: DoctorsState = {
  summary: null,
  items: [],
  loading: false,
  submitting: false,
  deletingId: null,
  error: null,
};

/**
 * Fetches doctor summary counts and filtered list from GET /api/doctors.
 */
export const fetchDoctors = createAsyncThunk<
  ListDoctorsResponse,
  DoctorsFilterParams | undefined,
  { rejectValue: string }
>("doctors/fetchDoctors", async (filters, { rejectWithValue }) => {
  try {
    return await apiGet<ListDoctorsResponse>("/api/doctors", {
      params: {
        status:
          filters?.status && filters.status !== "All"
            ? filters.status
            : undefined,
        search: filters?.search?.trim() ? filters.search.trim() : undefined,
      },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load doctors."),
    );
  }
});

/**
 * Creates a new doctor profile via POST /api/doctors.
 */
export const createDoctor = createAsyncThunk<
  DoctorProfile,
  CreateDoctorPayload,
  { rejectValue: string }
>("doctors/createDoctor", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<DoctorProfile, CreateDoctorPayload>(
      "/api/doctors",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create doctor."),
    );
  }
});

/**
 * Updates an existing doctor profile via PATCH /api/doctors/:id.
 */
export const updateDoctor = createAsyncThunk<
  DoctorProfile,
  UpdateDoctorPayload,
  { rejectValue: string }
>("doctors/updateDoctor", async ({ id, ...body }, { rejectWithValue }) => {
  try {
    return await apiPatch<DoctorProfile, Omit<UpdateDoctorPayload, "id">>(
      `/api/doctors/${id}`,
      body,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to update doctor."),
    );
  }
});

/**
 * Deletes a doctor profile via DELETE /api/doctors/:id.
 */
export const deleteDoctor = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("doctors/deleteDoctor", async (id, { rejectWithValue }) => {
  try {
    await apiDelete<unknown>(`/api/doctors/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Unable to delete doctor."),
    );
  }
});

const doctorsSlice = createSlice({
  name: "doctors",
  initialState,
  reducers: {
    clearDoctorsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDoctors.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload.summary;
        state.items = action.payload.doctors;
      })
      .addCase(fetchDoctors.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load doctors.";
      })
      .addCase(createDoctor.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createDoctor.fulfilled, (state, action) => {
        state.submitting = false;
        state.items = [
          { ...action.payload, queueLoad: 0 },
          ...state.items,
        ];
      })
      .addCase(createDoctor.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create doctor.";
      })
      .addCase(updateDoctor.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateDoctor.fulfilled, (state, action) => {
        state.submitting = false;
        state.items = state.items.map((doc) =>
          doc.id === action.payload.id
            ? { ...action.payload, queueLoad: doc.queueLoad }
            : doc,
        );
      })
      .addCase(updateDoctor.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to update doctor.";
      })
      .addCase(deleteDoctor.pending, (state, action) => {
        state.deletingId = action.meta.arg;
        state.error = null;
      })
      .addCase(deleteDoctor.fulfilled, (state, action) => {
        state.deletingId = null;
        state.items = state.items.filter((doc) => doc.id !== action.payload);
      })
      .addCase(deleteDoctor.rejected, (state, action) => {
        state.deletingId = null;
        state.error = action.payload ?? "Unable to delete doctor.";
      });
  },
});

export const { clearDoctorsError } = doctorsSlice.actions;
export const doctorsReducer = doctorsSlice.reducer;
