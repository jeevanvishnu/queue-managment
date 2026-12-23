import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ToastVariant = "success" | "error" | "info" | "warning";

export interface ToastPayload {
  id?: string;
  title?: string;
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
}

export interface ToastItem {
  id: string;
  title?: string;
  message: string;
  variant: ToastVariant;
  durationMs: number;
}

interface ToastState {
  items: ToastItem[];
}

const MAX_VISIBLE_TOASTS = 4;
const DEFAULT_DURATION_MS = 4000;

let nextToastSeq = 1;

function createToastId(): string {
  const id = `toast-${nextToastSeq}`;
  nextToastSeq += 1;
  return id;
}

const initialState: ToastState = {
  items: [],
};

const toastSlice = createSlice({
  name: "toast",
  initialState,
  reducers: {
    addToast(state, action: PayloadAction<ToastPayload>) {
      const nextItem: ToastItem = {
        id: action.payload.id ?? createToastId(),
        title: action.payload.title,
        message: action.payload.message,
        variant: action.payload.variant ?? "info",
        durationMs: action.payload.durationMs ?? DEFAULT_DURATION_MS,
      };
      state.items = [...state.items, nextItem].slice(-MAX_VISIBLE_TOASTS);
    },
    removeToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((item) => item.id !== action.payload);
    },
    clearToasts(state) {
      state.items = [];
    },
  },
});

export const { addToast, removeToast, clearToasts } = toastSlice.actions;
export const toastReducer = toastSlice.reducer;
