import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type {
  AppointmentItem,
  CreateAppointmentPayload,
  DoctorSlotItem,
  DoctorSlotsResponse,
} from "@/lib/types";

export interface AppointmentState {
  items: AppointmentItem[];
  slots: DoctorSlotItem[];
  loading: boolean;
  slotsLoading: boolean;
  submitting: boolean;
  cancellingId: string | null;
  error: string | null;
}

const initialState: AppointmentState = {
  items: [],
  slots: [],
  loading: false,
  slotsLoading: false,
  submitting: false,
  cancellingId: null,
  error: null,
};

export const fetchAppointments = createAsyncThunk<
  AppointmentItem[],
  { slotDate?: string; doctorId?: string } | undefined,
  { rejectValue: string }
>("appointments/fetchList", async (filters, { rejectWithValue }) => {
  try {
    return await apiGet<AppointmentItem[]>("/api/appointments", {
      params: {
        slotDate: filters?.slotDate,
        doctorId: filters?.doctorId,
      },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Could not load appointments. Please try again."),
    );
  }
});

export const fetchDoctorSlots = createAsyncThunk<
  DoctorSlotsResponse,
  { doctorId: string; slotDate?: string },
  { rejectValue: string }
>("appointments/fetchSlots", async ({ doctorId, slotDate }, { rejectWithValue }) => {
  try {
    return await apiGet<DoctorSlotsResponse>("/api/appointments/slots", {
      params: { doctorId, slotDate },
    });
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Could not load doctor slots. Please try again."),
    );
  }
});

export const createAppointment = createAsyncThunk<
  AppointmentItem,
  CreateAppointmentPayload,
  { rejectValue: string }
>("appointments/create", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<AppointmentItem, CreateAppointmentPayload>(
      "/api/appointments",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Could not book appointment. Please try again."),
    );
  }
});

export const cancelAppointment = createAsyncThunk<
  AppointmentItem,
  string,
  { rejectValue: string }
>("appointments/cancel", async (id, { rejectWithValue }) => {
  try {
    return await apiPatch<AppointmentItem, Record<string, never>>(
      `/api/appointments/${id}/cancel`,
      {},
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Could not cancel appointment. Please try again."),
    );
  }
});

const appointmentSlice = createSlice({
  name: "appointments",
  initialState,
  reducers: {
    clearDoctorSlots(state) {
      state.slots = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAppointments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Could not load appointments.";
      })
      .addCase(fetchDoctorSlots.pending, (state) => {
        state.slotsLoading = true;
      })
      .addCase(fetchDoctorSlots.fulfilled, (state, action) => {
        state.slotsLoading = false;
        state.slots = action.payload.slots;
      })
      .addCase(fetchDoctorSlots.rejected, (state) => {
        state.slotsLoading = false;
        state.slots = [];
      })
      .addCase(createAppointment.pending, (state) => {
        state.submitting = true;
      })
      .addCase(createAppointment.fulfilled, (state, action) => {
        state.submitting = false;
        state.items.push(action.payload);
      })
      .addCase(createAppointment.rejected, (state) => {
        state.submitting = false;
      })
      .addCase(cancelAppointment.pending, (state, action) => {
        state.cancellingId = action.meta.arg;
      })
      .addCase(cancelAppointment.fulfilled, (state, action) => {
        state.cancellingId = null;
        const idx = state.items.findIndex((item) => item.id === action.payload.id);
        if (idx !== -1) {
          state.items[idx] = {
            ...state.items[idx],
            status: action.payload.status,
          };
        }
      })
      .addCase(cancelAppointment.rejected, (state) => {
        state.cancellingId = null;
      });
  },
});

export const { clearDoctorSlots } = appointmentSlice.actions;
export const appointmentReducer = appointmentSlice.reducer;
