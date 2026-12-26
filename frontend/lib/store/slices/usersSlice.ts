import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { StaffRole, StaffStatus, StaffUser } from "@/lib/types";

interface BackendSafeUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: StaffRole;
  assignedStation: string;
  status: StaffStatus;
  lastLoginAt: string | null;
  linkedDoctorId?: string;
}

export interface UsersFilterParams {
  role?: StaffRole | "All";
  status?: StaffStatus | "All";
  search?: string;
}

export interface CreateUserPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: StaffRole;
  assignedStation: string;
  status?: StaffStatus;
}

export interface UpdateUserPayload {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: StaffRole;
  assignedStation?: string;
  status?: StaffStatus;
}

export interface ToggleUserStatusPayload {
  id: string;
  status: StaffStatus;
}

export interface UsersState {
  items: StaffUser[];
  loading: boolean;
  submitting: boolean;
  togglingId: string | null;
  error: string | null;
}

const initialState: UsersState = {
  items: [],
  loading: false,
  submitting: false,
  togglingId: null,
  error: null,
};

function formatLastLogin(lastLoginAt: string | null): string {
  if (!lastLoginAt) {
    return "Never";
  }
  const date = new Date(lastLoginAt);
  if (Number.isNaN(date.getTime())) {
    return "Never";
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalizeUser(user: BackendSafeUser): StaffUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    assignedStation: user.assignedStation,
    status: user.status,
    lastLogin: formatLastLogin(user.lastLoginAt),
    linkedDoctorId: user.linkedDoctorId,
  };
}

/**
 * Fetches staff users with optional filters from GET /api/users.
 */
export const fetchUsers = createAsyncThunk<
  StaffUser[],
  UsersFilterParams | undefined,
  { rejectValue: string }
>("users/fetchUsers", async (filters, { rejectWithValue }) => {
  try {
    const rows = await apiGet<BackendSafeUser[]>("/api/users", {
      params: {
        role: filters?.role && filters.role !== "All" ? filters.role : undefined,
        status:
          filters?.status && filters.status !== "All"
            ? filters.status
            : undefined,
        search: filters?.search?.trim() ? filters.search.trim() : undefined,
      },
    });
    return rows.map(normalizeUser);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load staff users."),
    );
  }
});

/**
 * Creates a new staff user via POST /api/users.
 */
export const createUser = createAsyncThunk<
  StaffUser,
  CreateUserPayload,
  { rejectValue: string }
>("users/createUser", async (payload, { rejectWithValue }) => {
  try {
    const created = await apiPost<BackendSafeUser, CreateUserPayload>(
      "/api/users",
      payload,
    );
    return normalizeUser(created);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create staff user."),
    );
  }
});

/**
 * Updates an existing staff user via PATCH /api/users/:id.
 */
export const updateUser = createAsyncThunk<
  StaffUser,
  UpdateUserPayload,
  { rejectValue: string }
>("users/updateUser", async ({ id, ...body }, { rejectWithValue }) => {
  try {
    const updated = await apiPatch<
      BackendSafeUser,
      Omit<UpdateUserPayload, "id">
    >(`/api/users/${id}`, body);
    return normalizeUser(updated);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to update staff user."),
    );
  }
});

/**
 * Toggles a staff user's Active/Disabled status via PATCH /api/users/:id/status.
 */
export const toggleUserStatus = createAsyncThunk<
  StaffUser,
  ToggleUserStatusPayload,
  { rejectValue: string }
>("users/toggleUserStatus", async ({ id, status }, { rejectWithValue }) => {
  try {
    const updated = await apiPatch<BackendSafeUser, { status: StaffStatus }>(
      `/api/users/${id}/status`,
      { status },
    );
    return normalizeUser(updated);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to update staff status."),
    );
  }
});

const usersSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    clearUsersError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load staff users.";
      })
      .addCase(createUser.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createUser.fulfilled, (state, action) => {
        state.submitting = false;
        state.items = [action.payload, ...state.items];
      })
      .addCase(createUser.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create staff user.";
      })
      .addCase(updateUser.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateUser.fulfilled, (state, action) => {
        state.submitting = false;
        state.items = state.items.map((user) =>
          user.id === action.payload.id ? action.payload : user,
        );
      })
      .addCase(updateUser.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to update staff user.";
      })
      .addCase(toggleUserStatus.pending, (state, action) => {
        state.togglingId = action.meta.arg.id;
        state.error = null;
      })
      .addCase(toggleUserStatus.fulfilled, (state, action) => {
        state.togglingId = null;
        state.items = state.items.map((user) =>
          user.id === action.payload.id ? action.payload : user,
        );
      })
      .addCase(toggleUserStatus.rejected, (state, action) => {
        state.togglingId = null;
        state.error = action.payload ?? "Failed to update staff status.";
      });
  },
});

export const { clearUsersError } = usersSlice.actions;
export const usersReducer = usersSlice.reducer;
