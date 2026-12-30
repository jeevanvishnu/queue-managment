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
  AdBottomTextItem,
  AdDisplayTarget,
  AdItem,
  AdminKioskSettings,
  AdminTvSettings,
  CreateAdBottomTextPayload,
  CreateAdPayload,
  CreateFloorPayload,
  FloorAssignmentItem,
  UpdateAdBottomTextPayload,
  UpdateAdPayload,
  UpdateFloorPayload,
  UpdateKioskConfigPayload,
  UpdateTvConfigPayload,
  UploadedAdMedia,
} from "@/lib/types";

export interface FetchAdminAdsParams {
  displayTarget?: AdDisplayTarget;
  targetFloor?: string;
  active?: boolean;
}

export interface KioskAdminState {
  kioskConfig: AdminKioskSettings | null;
  tvConfig: AdminTvSettings | null;
  ads: AdItem[];
  bottomTexts: AdBottomTextItem[];
  floors: FloorAssignmentItem[];
  loadingKiosk: boolean;
  loadingTv: boolean;
  loadingAds: boolean;
  loadingBottomTexts: boolean;
  loadingFloors: boolean;
  savingKiosk: boolean;
  savingTv: boolean;
  uploadingMedia: boolean;
  savingAd: boolean;
  savingBottomText: boolean;
  savingFloor: boolean;
  mutatingAdIds: string[];
  mutatingBottomTextIds: string[];
  mutatingFloorIds: string[];
  error: string | null;
}

const initialState: KioskAdminState = {
  kioskConfig: null,
  tvConfig: null,
  ads: [],
  bottomTexts: [],
  floors: [],
  loadingKiosk: false,
  loadingTv: false,
  loadingAds: false,
  loadingBottomTexts: false,
  loadingFloors: false,
  savingKiosk: false,
  savingTv: false,
  uploadingMedia: false,
  savingAd: false,
  savingBottomText: false,
  savingFloor: false,
  mutatingAdIds: [],
  mutatingBottomTextIds: [],
  mutatingFloorIds: [],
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
            targetFloor: params.targetFloor,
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

function sortAds<T extends { sortOrder: number; createdAt: string }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) {
      return a.sortOrder - b.sortOrder;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Lists all bottom screen text items from GET /api/admin/ads/bottom-texts.
 */
export const fetchAdminBottomTexts = createAsyncThunk<
  AdBottomTextItem[],
  FetchAdminAdsParams | void,
  { rejectValue: string }
>("kioskAdmin/fetchBottomTexts", async (params, { rejectWithValue }) => {
  try {
    return await apiGet<AdBottomTextItem[]>("/api/admin/ads/bottom-texts", {
      params: params
        ? {
            displayTarget: params.displayTarget,
            targetFloor: params.targetFloor,
            active: params.active,
          }
        : undefined,
    });
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not load bottom screen texts. Please try again.",
      ),
    );
  }
});

/**
 * Creates a new bottom screen text item via POST /api/admin/ads/bottom-texts.
 */
export const createAdminBottomText = createAsyncThunk<
  AdBottomTextItem,
  CreateAdBottomTextPayload,
  { rejectValue: string }
>("kioskAdmin/createBottomText", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<AdBottomTextItem, CreateAdBottomTextPayload>(
      "/api/admin/ads/bottom-texts",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not create bottom screen text. Please try again.",
      ),
    );
  }
});

/**
 * Updates an existing bottom screen text item via PATCH /api/admin/ads/bottom-texts/:id.
 */
export const updateAdminBottomText = createAsyncThunk<
  AdBottomTextItem,
  { id: string; payload: UpdateAdBottomTextPayload },
  { rejectValue: string }
>("kioskAdmin/updateBottomText", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await apiPatch<AdBottomTextItem, UpdateAdBottomTextPayload>(
      `/api/admin/ads/bottom-texts/${id}`,
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not update bottom screen text. Please try again.",
      ),
    );
  }
});

/**
 * Deletes a bottom screen text item via DELETE /api/admin/ads/bottom-texts/:id.
 */
export const deleteAdminBottomText = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("kioskAdmin/deleteBottomText", async (id, { rejectWithValue }) => {
  try {
    await apiDelete<AdBottomTextItem>(`/api/admin/ads/bottom-texts/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not delete bottom screen text. Please try again.",
      ),
    );
  }
});

/**
 * Lists all floor assignments from GET /api/admin/floors.
 */
export const fetchAdminFloors = createAsyncThunk<
  FloorAssignmentItem[],
  void,
  { rejectValue: string }
>("kioskAdmin/fetchFloors", async (_, { rejectWithValue }) => {
  try {
    return await apiGet<FloorAssignmentItem[]>("/api/admin/floors");
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not load floor assignments. Please try again.",
      ),
    );
  }
});

/**
 * Creates a new floor assignment via POST /api/admin/floors.
 */
export const createAdminFloor = createAsyncThunk<
  FloorAssignmentItem,
  CreateFloorPayload,
  { rejectValue: string }
>("kioskAdmin/createFloor", async (payload, { rejectWithValue }) => {
  try {
    return await apiPost<FloorAssignmentItem, CreateFloorPayload>(
      "/api/admin/floors",
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not create floor assignment. Please try again.",
      ),
    );
  }
});

/**
 * Updates an existing floor assignment via PATCH /api/admin/floors/:id.
 */
export const updateAdminFloor = createAsyncThunk<
  FloorAssignmentItem,
  { id: string; payload: UpdateFloorPayload },
  { rejectValue: string }
>("kioskAdmin/updateFloor", async ({ id, payload }, { rejectWithValue }) => {
  try {
    return await apiPatch<FloorAssignmentItem, UpdateFloorPayload>(
      `/api/admin/floors/${id}`,
      payload,
    );
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not update floor assignment. Please try again.",
      ),
    );
  }
});

/**
 * Toggles or sets a floor assignment's active status via PATCH /api/admin/floors/:id/status.
 */
export const toggleAdminFloorStatus = createAsyncThunk<
  FloorAssignmentItem,
  { id: string; active?: boolean },
  { rejectValue: string }
>(
  "kioskAdmin/toggleFloorStatus",
  async ({ id, active }, { rejectWithValue }) => {
    try {
      return await apiPatch<FloorAssignmentItem, { active?: boolean }>(
        `/api/admin/floors/${id}/status`,
        active !== undefined ? { active } : {},
      );
    } catch (error) {
      return rejectWithValue(
        formatUserFriendlyError(
          error,
          "Could not update floor status. Please try again.",
        ),
      );
    }
  },
);

/**
 * Deletes a floor assignment via DELETE /api/admin/floors/:id.
 */
export const deleteAdminFloor = createAsyncThunk<
  string,
  string,
  { rejectValue: string }
>("kioskAdmin/deleteFloor", async (id, { rejectWithValue }) => {
  try {
    await apiDelete<{ message: string; floor: FloorAssignmentItem }>(
      `/api/admin/floors/${id}`,
    );
    return id;
  } catch (error) {
    return rejectWithValue(
      formatUserFriendlyError(
        error,
        "Could not delete floor assignment. Please try again.",
      ),
    );
  }
});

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
      })
      .addCase(fetchAdminBottomTexts.pending, (state) => {
        state.loadingBottomTexts = true;
        state.error = null;
      })
      .addCase(fetchAdminBottomTexts.fulfilled, (state, action) => {
        state.loadingBottomTexts = false;
        state.bottomTexts = sortAds(action.payload);
      })
      .addCase(fetchAdminBottomTexts.rejected, (state, action) => {
        state.loadingBottomTexts = false;
        state.error = action.payload ?? "Could not load bottom screen texts.";
      })
      .addCase(createAdminBottomText.pending, (state) => {
        state.savingBottomText = true;
        state.error = null;
      })
      .addCase(createAdminBottomText.fulfilled, (state, action) => {
        state.savingBottomText = false;
        state.bottomTexts = sortAds([action.payload, ...state.bottomTexts]);
      })
      .addCase(createAdminBottomText.rejected, (state, action) => {
        state.savingBottomText = false;
        state.error = action.payload ?? "Could not create bottom screen text.";
      })
      .addCase(updateAdminBottomText.pending, (state, action) => {
        state.savingBottomText = true;
        state.mutatingBottomTextIds.push(action.meta.arg.id);
        state.error = null;
      })
      .addCase(updateAdminBottomText.fulfilled, (state, action) => {
        state.savingBottomText = false;
        state.mutatingBottomTextIds = state.mutatingBottomTextIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.bottomTexts = sortAds(
          state.bottomTexts.map((item) =>
            item.id === action.payload.id ? action.payload : item,
          ),
        );
      })
      .addCase(updateAdminBottomText.rejected, (state, action) => {
        state.savingBottomText = false;
        state.mutatingBottomTextIds = state.mutatingBottomTextIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.error = action.payload ?? "Could not update bottom screen text.";
      })
      .addCase(deleteAdminBottomText.pending, (state, action) => {
        state.mutatingBottomTextIds.push(action.meta.arg);
        state.error = null;
      })
      .addCase(deleteAdminBottomText.fulfilled, (state, action) => {
        state.mutatingBottomTextIds = state.mutatingBottomTextIds.filter(
          (id) => id !== action.payload,
        );
        state.bottomTexts = state.bottomTexts.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(deleteAdminBottomText.rejected, (state, action) => {
        state.mutatingBottomTextIds = state.mutatingBottomTextIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.error = action.payload ?? "Could not delete bottom screen text.";
      })
      .addCase(fetchAdminFloors.pending, (state) => {
        state.loadingFloors = true;
        state.error = null;
      })
      .addCase(fetchAdminFloors.fulfilled, (state, action) => {
        state.loadingFloors = false;
        state.floors = sortAds(action.payload);
      })
      .addCase(fetchAdminFloors.rejected, (state, action) => {
        state.loadingFloors = false;
        state.error = action.payload ?? "Could not load floor assignments.";
      })
      .addCase(createAdminFloor.pending, (state) => {
        state.savingFloor = true;
        state.error = null;
      })
      .addCase(createAdminFloor.fulfilled, (state, action) => {
        state.savingFloor = false;
        state.floors = sortAds([action.payload, ...state.floors]);
      })
      .addCase(createAdminFloor.rejected, (state, action) => {
        state.savingFloor = false;
        state.error = action.payload ?? "Could not create floor assignment.";
      })
      .addCase(updateAdminFloor.pending, (state, action) => {
        state.savingFloor = true;
        state.mutatingFloorIds.push(action.meta.arg.id);
        state.error = null;
      })
      .addCase(updateAdminFloor.fulfilled, (state, action) => {
        state.savingFloor = false;
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.floors = sortAds(
          state.floors.map((item) =>
            item.id === action.payload.id ? action.payload : item,
          ),
        );
      })
      .addCase(updateAdminFloor.rejected, (state, action) => {
        state.savingFloor = false;
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.error = action.payload ?? "Could not update floor assignment.";
      })
      .addCase(toggleAdminFloorStatus.pending, (state, action) => {
        state.mutatingFloorIds.push(action.meta.arg.id);
        state.error = null;
      })
      .addCase(toggleAdminFloorStatus.fulfilled, (state, action) => {
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.floors = sortAds(
          state.floors.map((item) =>
            item.id === action.payload.id ? action.payload : item,
          ),
        );
      })
      .addCase(toggleAdminFloorStatus.rejected, (state, action) => {
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.meta.arg.id,
        );
        state.error = action.payload ?? "Could not update floor status.";
      })
      .addCase(deleteAdminFloor.pending, (state, action) => {
        state.mutatingFloorIds.push(action.meta.arg);
        state.error = null;
      })
      .addCase(deleteAdminFloor.fulfilled, (state, action) => {
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.payload,
        );
        state.floors = state.floors.filter(
          (item) => item.id !== action.payload,
        );
      })
      .addCase(deleteAdminFloor.rejected, (state, action) => {
        state.mutatingFloorIds = state.mutatingFloorIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.error = action.payload ?? "Could not delete floor assignment.";
      });
  },
});

export const { clearKioskAdminError } = kioskAdminSlice.actions;
export const kioskAdminReducer = kioskAdminSlice.reducer;
