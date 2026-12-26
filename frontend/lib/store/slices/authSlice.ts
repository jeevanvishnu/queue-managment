import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiPost,
  getApiErrorMessage,
  getAuthMe,
  setAuthToken,
  type AuthMePayload,
  type AuthUser,
} from "@/lib/apiClient";
import type { EffectivePermission } from "@/lib/types";
import type {
  RolePermissionsEventPayload,
  UserStationUpdatedEventPayload,
} from "@/lib/wsClient";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthState {
  user: AuthUser | null;
  permissions: EffectivePermission[];
  initialized: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  permissions: [],
  initialized: false,
  loading: false,
  error: null,
};

/**
 * Authenticates a staff member via POST /api/auth/login.
 */
export const loginUser = createAsyncThunk<
  AuthMePayload,
  LoginCredentials,
  { rejectValue: string }
>("auth/loginUser", async (credentials, { rejectWithValue }) => {
  try {
    return await apiPost<AuthMePayload, LoginCredentials>(
      "/api/auth/login",
      credentials,
    );
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Invalid email or password."),
    );
  }
});

/**
 * Hydrates the active staff session via GET /api/auth/me.
 */
export const fetchAuthMe = createAsyncThunk<
  AuthMePayload,
  void,
  { rejectValue: string }
>("auth/fetchAuthMe", async (_, { rejectWithValue }) => {
  try {
    return await getAuthMe();
  } catch (error) {
    return rejectWithValue(getApiErrorMessage(error, "Not authenticated."));
  }
});

/**
 * Ends the active staff session via POST /api/auth/logout.
 */
export const logoutUser = createAsyncThunk<void, void, { rejectValue: string }>(
  "auth/logoutUser",
  async (_, { rejectWithValue }) => {
    try {
      await apiPost<{ success: boolean; message?: string }>("/api/auth/logout");
    } catch (error) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to sign out."));
    }
  },
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuthError(state) {
      state.error = null;
    },
    clearSession(state) {
      state.user = null;
      state.permissions = [];
      state.initialized = true;
      state.loading = false;
      setAuthToken(null);
    },
    applyRolePermissionUpdate(
      state,
      action: { payload: RolePermissionsEventPayload },
    ) {
      const updated = action.payload;
      const role = state.user?.role;
      const enabled =
        role === "Admin"
          ? updated.adminEnabled
          : role === "Receptionist"
            ? updated.receptionistEnabled
            : role === "Vitals Nurse"
              ? updated.vitalsNurseEnabled
              : role === "Doctor"
                ? updated.doctorEnabled
                : false;

      state.permissions = state.permissions.map((perm) =>
        perm.id === updated.id
          ? {
              ...perm,
              capability: updated.capability,
              enabled,
            }
          : perm,
      );
    },
    applyUserStationUpdate(
      state,
      action: { payload: UserStationUpdatedEventPayload },
    ) {
      if (state.user && state.user.id === action.payload.id) {
        state.user.assignedStation = action.payload.assignedStation;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.permissions = action.payload.permissions;
        state.initialized = true;
        state.error = null;
        if (action.payload.token) {
          setAuthToken(action.payload.token);
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Unable to sign in.";
      })
      .addCase(fetchAuthMe.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAuthMe.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.permissions = action.payload.permissions;
        state.initialized = true;
      })
      .addCase(fetchAuthMe.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.permissions = [];
        state.initialized = true;
        setAuthToken(null);
      })
      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.permissions = [];
        state.initialized = true;
        state.error = null;
        setAuthToken(null);
      })
      .addCase(logoutUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.permissions = [];
        state.initialized = true;
        setAuthToken(null);
      });
  },
});

export const {
  clearAuthError,
  clearSession,
  applyRolePermissionUpdate,
  applyUserStationUpdate,
} = authSlice.actions;
export const authReducer = authSlice.reducer;
