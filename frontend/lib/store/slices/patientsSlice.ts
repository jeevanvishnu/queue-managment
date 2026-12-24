import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, apiDelete, apiGet, apiPatch } from "@/lib/apiClient";
import type {
  PatientRecord,
  PatientsListPayload,
  UpdatePatientPayload,
} from "@/lib/types";

export interface PatientsState {
  patients: PatientRecord[];
  totalCount: number;
  loading: boolean;
  saving: boolean;
  deletingId: string | null;
  error: string | null;
}

const initialState: PatientsState = {
  patients: [],
  totalCount: 0,
  loading: false,
  saving: false,
  deletingId: null,
  error: null,
};

function formatPatientsError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 0 || error.code === "NETWORK_ERROR") {
      return "Cannot reach the server. Check your connection.";
    }
    if (error.status === 401) {
      return "Your session has expired. Please log in again.";
    }
    if (error.status === 403) {
      return "You do not have permission to do this.";
    }
    if (error.status >= 400 && error.status < 500 && error.message.trim().length > 0) {
      return error.message;
    }
  }
  return fallback;
}

/**
 * Fetches registered patients from GET /api/admin/patients with optional search filter.
 */
export const fetchPatients = createAsyncThunk<
  PatientsListPayload,
  string | undefined,
  { rejectValue: string }
>("patients/fetchAll", async (search, { rejectWithValue }) => {
  try {
    return await apiGet<PatientsListPayload>("/api/admin/patients", {
      cache: "no-store",
      params: search?.trim() ? { search: search.trim() } : undefined,
    });
  } catch (error) {
    return rejectWithValue(
      formatPatientsError(error, "Could not load patients. Please try again."),
    );
  }
});

/**
 * Updates a registered patient record via PATCH /api/admin/patients/:id.
 */
export const updatePatient = createAsyncThunk<
  PatientRecord,
  { id: string; payload: UpdatePatientPayload },
  { rejectValue: string }
>("patients/update", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await apiPatch<PatientRecord, UpdatePatientPayload>(
      `/api/admin/patients/${id}`,
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatPatientsError(error, "Could not update patient. Please try again."),
    );
  }
});

/**
 * Deletes a registered patient record via DELETE /api/admin/patients/:id.
 */
export const deletePatient = createAsyncThunk<
  PatientRecord,
  string,
  { rejectValue: string }
>("patients/delete", async (id, { rejectWithValue }) => {
  try {
    return await apiDelete<PatientRecord>(`/api/admin/patients/${id}`);
  } catch (error) {
    return rejectWithValue(
      formatPatientsError(error, "Could not delete patient. Please try again."),
    );
  }
});

const patientsSlice = createSlice({
  name: "patients",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchPatients.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPatients.fulfilled, (state, action) => {
        state.loading = false;
        state.patients = action.payload.patients;
        state.totalCount = action.payload.totalCount;
      })
      .addCase(fetchPatients.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Could not load patients.";
      })
      .addCase(updatePatient.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updatePatient.fulfilled, (state, action) => {
        state.saving = false;
        const index = state.patients.findIndex((p) => p.id === action.payload.id);
        if (index !== -1) {
          state.patients[index] = action.payload;
        }
      })
      .addCase(updatePatient.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload ?? "Could not update patient.";
      })
      .addCase(deletePatient.pending, (state, action) => {
        state.deletingId = action.meta.arg;
        state.error = null;
      })
      .addCase(deletePatient.fulfilled, (state, action) => {
        state.deletingId = null;
        state.patients = state.patients.filter((p) => p.id !== action.payload.id);
        state.totalCount = Math.max(0, state.totalCount - 1);
      })
      .addCase(deletePatient.rejected, (state, action) => {
        state.deletingId = null;
        state.error = action.payload ?? "Could not delete patient.";
      });
  },
});

export const patientsReducer = patientsSlice.reducer;
