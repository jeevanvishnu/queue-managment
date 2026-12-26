import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  apiGet,
  apiPatch,
  apiPost,
  getApiErrorMessage,
} from "@/lib/apiClient";
import type { RolePermission, StaffRole, StaffStatus } from "@/lib/types";

export interface RoleSummaryItem {
  role: StaffRole;
  activeLogins: number;
}

interface BackendRolePermission {
  id: string;
  capability: string;
  description: string;
  adminEnabled: boolean;
  receptionistEnabled: boolean;
  vitalsNurseEnabled: boolean;
  doctorEnabled: boolean;
}

export interface TogglePermissionPayload {
  id: string;
  role: Exclude<StaffRole, "Admin">;
  enabled: boolean;
}

export interface CreateStaffMemberPayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  password: string;
  role: StaffRole;
  assignedStation: string;
  status?: StaffStatus;
}

export interface RolesState {
  summary: RoleSummaryItem[];
  permissions: RolePermission[];
  loading: boolean;
  togglingKey: string | null;
  submitting: boolean;
  error: string | null;
}

const initialState: RolesState = {
  summary: [],
  permissions: [],
  loading: false,
  togglingKey: null,
  submitting: false,
  error: null,
};

function normalizePermission(row: BackendRolePermission): RolePermission {
  return {
    id: row.id,
    capability: row.capability,
    description: row.description,
    roles: {
      Admin: row.adminEnabled,
      Receptionist: row.receptionistEnabled,
      "Vitals Nurse": row.vitalsNurseEnabled,
      Doctor: row.doctorEnabled,
    },
  };
}

/**
 * Fetches active login counts per role from GET /api/roles/summary.
 */
export const fetchRoleSummary = createAsyncThunk<
  RoleSummaryItem[],
  void,
  { rejectValue: string }
>("roles/fetchRoleSummary", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<RoleSummaryItem[]>("/api/roles/summary");
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load role summary."),
    );
  }
});

/**
 * Fetches the role permissions matrix from GET /api/roles/permissions.
 */
export const fetchPermissions = createAsyncThunk<
  RolePermission[],
  void,
  { rejectValue: string }
>("roles/fetchPermissions", async (_, { rejectWithValue }) => {
  try {
    const rows = await apiGet<BackendRolePermission[]>("/api/roles/permissions");
    return rows.map(normalizePermission);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to load role permissions."),
    );
  }
});

/**
 * Toggles a capability for a non-Admin role via PATCH /api/roles/permissions/:id.
 */
export const togglePermission = createAsyncThunk<
  RolePermission,
  TogglePermissionPayload,
  { rejectValue: string }
>("roles/togglePermission", async ({ id, role, enabled }, { rejectWithValue }) => {
  try {
    const updated = await apiPatch<
      BackendRolePermission,
      { role: Exclude<StaffRole, "Admin">; enabled: boolean }
    >(`/api/roles/permissions/${id}`, { role, enabled });
    return normalizePermission(updated);
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to update permission."),
    );
  }
});

/**
 * Creates a new staff user via POST /api/users from the Role Management modal.
 */
export const createStaffFromRoles = createAsyncThunk<
  void,
  CreateStaffMemberPayload,
  { rejectValue: string }
>("roles/createStaffFromRoles", async (payload, { dispatch, rejectWithValue }) => {
  try {
    await apiPost<unknown, CreateStaffMemberPayload>("/api/users", payload);
    void dispatch(fetchRoleSummary());
  } catch (error) {
    return rejectWithValue(
      getApiErrorMessage(error, "Failed to create staff member."),
    );
  }
});

const rolesSlice = createSlice({
  name: "roles",
  initialState,
  reducers: {
    clearRolesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRoleSummary.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoleSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
      })
      .addCase(fetchRoleSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load role summary.";
      })
      .addCase(fetchPermissions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPermissions.fulfilled, (state, action) => {
        state.loading = false;
        state.permissions = action.payload;
      })
      .addCase(fetchPermissions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload ?? "Failed to load role permissions.";
      })
      .addCase(togglePermission.pending, (state, action) => {
        state.togglingKey = `${action.meta.arg.id}:${action.meta.arg.role}`;
        state.error = null;
      })
      .addCase(togglePermission.fulfilled, (state, action) => {
        state.togglingKey = null;
        state.permissions = state.permissions.map((perm) =>
          perm.id === action.payload.id ? action.payload : perm,
        );
      })
      .addCase(togglePermission.rejected, (state, action) => {
        state.togglingKey = null;
        state.error = action.payload ?? "Failed to update permission.";
      })
      .addCase(createStaffFromRoles.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createStaffFromRoles.fulfilled, (state) => {
        state.submitting = false;
      })
      .addCase(createStaffFromRoles.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload ?? "Failed to create staff member.";
      });
  },
});

export const { clearRolesError } = rolesSlice.actions;
export const rolesReducer = rolesSlice.reducer;

