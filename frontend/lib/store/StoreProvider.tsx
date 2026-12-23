"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { store } from "./store";

interface StoreProviderProps {
  children: ReactNode;
}

/**
 * Client-side Redux store provider for the Next.js App Router tree.
 */
export function StoreProvider({ children }: StoreProviderProps) {
  return (
    <Provider store={store}>
      {children}
      <ToastViewport />
    </Provider>
  );
}
