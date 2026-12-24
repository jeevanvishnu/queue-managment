import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  ApiError,
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  apiPut,
  apiUploadBinary,
} from "@/lib/apiClient";
import type {
  AdDisplayTarget,
  AdItem,
  AdminKioskSettings,
  AdminTvSettings,
  CreateAdPayload,
  UpdateAdPayload,
  UpdateKioskConfigPayload,
  UpdateTvConfigPayload,
  UploadedAdMedia,
} from "@/lib/types";

export interface FetchAdminAdsParams {
  displayTarget?: AdDisplayTarget;
  active?: boolean;
}

export interface KioskAdminState {
  kioskConfig: AdminKioskSettings | null;
  tvConfig: AdminTvSettings | null;
  ads: AdItem[];
  loadingKiosk: boolean;
  loadingTv: boolean;
  loadingAds: boolean;
  savingKiosk: boolean;
  savingTv: boolean;
  uploadingMedia: boolean;
  savingAd: boolean;
  mutatingAdIds: string[];
  error: string | null;
}

const initialState: KioskAdminState = {
  kioskConfig: null,
  tvConfig: null,
  ads: [],
  loadingKiosk: false,
  loadingTv: false,
  loadingAds: false,
  savingKiosk: false,
  savingTv: false,
  uploadingMedia: false,
  savingAd: false,
  mutatingAdIds: [],
  error: null,
};

function formatUserFriendlyError(error: unknown, fallback: string): string {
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
 * Fetches Self-Service Kiosk configuration from GET /api/admin/kiosk.
 */
export const fetchAdminKioskConfig = createAsyncThunk<
  AdminKioskSettings,
  void,
  { rejectValue: string }
>("kioskAdmin/fetchKioskConfig", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<AdminKioskSettings>("/api/admin/kiosk");
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not load kiosk settings. Please try again."),
    );
  }
});

/**
 * Updates Self-Service Kiosk configuration via PUT /api/admin/kiosk/config.
 */
export const updateAdminKioskConfig = createAsyncThunk<
  AdminKioskSettings,
  UpdateKioskConfigPayload,
  { rejectValue: string }
>("kioskAdmin/updateKioskConfig", async (payload, { rejectWithValue }) => {
  try {
    return await apiPut<AdminKioskSettings, UpdateKioskConfigPayload>(
      "/api/admin/kiosk/config",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not save kiosk settings. Please try again."),
    );
  }
});

/**
 * Fetches TV Waiting-Room Display configuration from GET /api/admin/tv.
 */
export const fetchAdminTvConfig = createAsyncThunk<
  AdminTvSettings,
  void,
  { rejectValue: string }
>("kioskAdmin/fetchTvConfig", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<AdminTvSettings>("/api/admin/tv");
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not load TV display settings. Please try again."),
    );
  }
});

/**
 * Updates TV Waiting-Room Display configuration via PUT /api/admin/tv/config.
 */
export const updateAdminTvConfig = createAsyncThunk<
  AdminTvSettings,
  UpdateTvConfigPayload,
  { rejectValue: string }
>("kioskAdmin/updateTvConfig", async (payload, { rejectWithValue }) => {
  try {
    return await apiPut<AdminTvSettings, UpdateTvConfigPayload>(
      "/api/admin/tv/config",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not save TV display settings. Please try again."),
    );
  }
});

/**
 * Lists all advertisements from GET /api/admin/ads.
 */
export const fetchAdminAds = createAsyncThunk<
  AdItem[],
  FetchAdminAdsParams | void,
  { rejectValue: string }
>("kioskAdmin/fetchAds", async (params, { rejectWithValue }) => {
  try {
    return await apiGet<AdItem[]>("/api/admin/ads", {
      params: params
        ? {
            displayTarget: params.displayTarget,
            active: params.active,
          }
        : undefined,
    });
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not load advertisements. Please try again."),
    );
  }
});

/**
 * Uploads an image or video file to Cloudinary via POST /api/admin/ads/upload.
 */
export const uploadAdminAdMedia = createAsyncThunk<
  UploadedAdMedia,
  File,
  { rejectValue: string }
>("kioskAdmin/uploadAdMedia", async (file, { rejectWithValue }) => {
  try {
    return await apiUploadBinary<UploadedAdMedia>("/api/admin/ads/upload", file);
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not upload media file. Please try again."),
    );
  }
});

/**
 * Creates a new advertisement via POST /api/admin/ads.
 */
export const createAdminAd = createAsyncThunk<
  AdItem,
  CreateAdPayload,
  { rejectValue: string }
>("kioskAdmin/createAd", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<AdItem, CreateAdPayload>("/api/admin/ads", payload);
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not create advertisement. Please try again."),
    );
  }
});

/**
 * Updates an existing advertisement via PATCH /api/admin/ads/:id.
 */
export const updateAdminAd = createAsyncThunk<
  AdItem,
  { id: string; payload: UpdateAdPayload },
  { rejectValue: string }
>("kioskAdmin/updateAd", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await apiPatch<AdItem, UpdateAdPayload>(`/api/admin/ads/${id}`, payload);
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not update advertisement. Please try again."),
    );
  }
});

/**
 * Toggles or sets an advertisement's active status via PATCH /api/admin/ads/:id/status.
 */
export const toggleAdminAdStatus = createAsyncThunk<
  AdItem,
  { id: string; active?: boolean },
  { rejectValue: string }
>("kioskAdmin/toggleAdStatus", async ({ id, active }, { rejectWithValue }) => {
  try {
    return await apiPatch<AdItem, { active?: boolean }>(
      `/api/admin/ads/${id}/status`,
      active === undefined ? {} : { active },
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not update advertisement status. Please try again."),
    );
  }
});

/**
 * Deletes an advertisement and its Cloudinary asset via DELETE /api/admin/ads/:id.
 */
export const deleteAdminAd = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("kioskAdmin/deleteAd", async (id, { rejectWithValue }) => {
  try {
    await apiDelete<AdItem>(`/api/admin/ads/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(error, "Could not delete advertisement. Please try again."),
    );
  }
});

function sortAds(items: AdItem[]): AdItem[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

const kioskAdminSlice = createSlice({
  name: "kioskAdmin",
  initialState,
  reducers: {
    clearKioskAdminError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminKioskConfig.pending, (state) => {
        state.loadingKiosk = true;
        state.error = null;
      })
      .addCase(fetchAdminKioskConfig.fulfilled, (state, action) => {
        state.loadingKiosk = false;
        state.kioskConfig = action.payload;
      })
      .addCase(fetchAdminKioskConfig.rejected, (state, action) => {
        state.loadingKiosk = false;
        state.error = action.payload ?? "Could not load kiosk settings.";
      })
      .addCase(updateAdminKioskConfig.pending, (state) => {
        state.savingKiosk = true;
        state.error = null;
      })
      .addCase(updateAdminKioskConfig.fulfilled, (state, action) => {
        state.savingKiosk = false;
        state.kioskConfig = action.payload;
      })
      .addCase(updateAdminKioskConfig.rejected, (state, action) => {
        state.savingKiosk = false;
        state.error = action.payload ?? "Could not save kiosk settings.";
      })
      .addCase(fetchAdminTvConfig.pending, (state) => {
        state.loadingTv = true;
        state.error = null;
      })
      .addCase(fetchAdminTvConfig.fulfilled, (state, action) => {
        state.loadingTv = false;
        state.tvConfig = action.payload;
      })
      .addCase(fetchAdminTvConfig.rejected, (state, action) => {
        state.loadingTv = false;
        state.error = action.payload ?? "Could not load TV display settings.";
      })
      .addCase(updateAdminTvConfig.pending, (state) => {
        state.savingTv = true;
        state.error = null;
      })
      .addCase(updateAdminTvConfig.fulfilled, (state, action) => {
        state.savingTv = false;
        state.tvConfig = action.payload;
      })
      .addCase(updateAdminTvConfig.rejected, (state, action) => {
        state.savingTv = false;
        state.error = action.payload ?? "Could not save TV display settings.";
      })
      .addCase(fetchAdminAds.pending, (state) => {
        state.loadingAds = true;
        state.error = null;
      })
      .addCase(fetchAdminAds.fulfilled, (state, action) => {
        state.loadingAds = false;
        state.ads = sortAds(action.payload);
      })
      .addCase(fetchAdminAds.rejected, (state, action) => {
        state.loadingAds = false;
        state.error = action.payload ?? "Could not load advertisements.";
      })
      .addCase(uploadAdminAdMedia.pending, (state) => {
        state.uploadingMedia = true;
        state.error = null;
      })
      .addCase(uploadAdminAdMedia.fulfilled, (state) => {
        state.uploadingMedia = false;
      })
      .addCase(uploadAdminAdMedia.rejected, (state, action) => {
        state.uploadingMedia = false;
        state.error = action.payload ?? "Could not upload media file.";
      })
      .addCase(createAdminAd.pending, (state) => {
        state.savingAd = true;
        state.error = null;
      })
      .addCase(createAdminAd.fulfilled, (state, action) => {
        state.savingAd = false;
        state.ads = sortAds([action.payload, ...state.ads]);
      })
      .addCase(createAdminAd.rejected, (state, action) => {
        state.savingAd = false;
        state.error = action.payload ?? "Could not create advertisement.";
      })
      .addCase(updateAdminAd.pending, (state) => {
        state.savingAd = true;
        state.error = null;
      })
      .addCase(updateAdminAd.fulfilled, (state, action) => {
        state.savingAd = false;
        state.ads = sortAds(
          state.ads.map((ad) => (ad.id === action.payload.id ? action.payload : ad)),
        );
      })
      .addCase(updateAdminAd.rejected, (state, action) => {
        state.savingAd = false;
        state.error = action.payload ?? "Could not update advertisement.";
      })
      .addCase(toggleAdminAdStatus.pending, (state, action) => {
        state.mutatingAdIds.push(action.meta.arg.id);
        state.error = null;
      })
      .addCase(toggleAdminAdStatus.fulfilled, (state, action) => {
        state.mutatingAdIds = state.mutatingAdIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.ads = sortAds(
          state.ads.map((ad) => (ad.id === action.payload.id ? action.payload : ad)),
        );
      })
      .addCase(toggleAdminAdStatus.rejected, (state, action) => {
        state.mutatingAdIds = state.mutatingAdIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.error = action.payload ?? "Could not update advertisement status.";
      })
      .addCase(deleteAdminAd.pending, (state, action) => {
        state.mutatingAdIds.push(action.meta.arg);
        state.error = null;
      })
      .addCase(deleteAdminAd.fulfilled, (state, action) => {
        state.mutatingAdIds = state.mutatingAdIds.filter(
          (id) => id !== action.payload,
        );
        state.ads = state.ads.filter((ad) => ad.id !== action.payload);
      })
      .addCase(deleteAdminAd.rejected, (state, action) => {
        state.mutatingAdIds = state.mutatingAdIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.error = action.payload ?? "Could not delete advertisement.";
      });
  },
});

export const { clearKioskAdminError } = kioskAdminSlice.actions;
export const kioskAdminReducer = kioskAdminSlice.reducer;
