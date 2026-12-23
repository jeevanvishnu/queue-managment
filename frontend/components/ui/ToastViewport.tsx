"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { removeToast, type ToastVariant } from "@/lib/store/slices/toastSlice";

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; dot: string; titleText: string; bodyText: string; closeBtn: string }
> = {
  success: {
    container: "bg-[#16A34A] text-white",
    dot: "bg-white",
    titleText: "text-white",
    bodyText: "text-white/95",
    closeBtn: "bg-white/20 hover:bg-white/30 text-white",
  },
  error: {
    container: "bg-[#DC2626] text-white",
    dot: "bg-white",
    titleText: "text-white",
    bodyText: "text-white/95",
    closeBtn: "bg-white/20 hover:bg-white/30 text-white",
  },
  warning: {
    container: "bg-[#D97706] text-white",
    dot: "bg-white",
    titleText: "text-white",
    bodyText: "text-white/95",
    closeBtn: "bg-white/20 hover:bg-white/30 text-white",
  },
  info: {
    container: "bg-[#0284C7] text-white",
    dot: "bg-white",
    titleText: "text-white",
    bodyText: "text-white/95",
    closeBtn: "bg-white/20 hover:bg-white/30 text-white",
  },
};

/**
 * Renders active Redux toast notifications and auto-dismisses them on timeout.
 */
export function ToastViewport() {
  const dispatch = useAppDispatch();
  const toasts = useAppSelector((state) => state.toast.items);

  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }

    const timers = toasts.map((toast) =>
      window.setTimeout(() => {
        dispatch(removeToast(toast.id));
      }, toast.durationMs),
    );

    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [dispatch, toasts]);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-[360px] pointer-events-none print:hidden"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto rounded-xl p-3.5 floating-elevation flex items-start gap-3 ${style.container}`}
          >
            <span
              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${style.dot}`}
              aria-hidden="true"
            />
            <div className="flex-1 min-w-0">
              {toast.title && (
                <div className={`text-[12px] font-semibold mb-0.5 ${style.titleText}`}>
                  {toast.title}
                </div>
              )}
              <p className={`text-[13px] leading-[1.4] break-words ${style.bodyText}`}>
                {toast.message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => dispatch(removeToast(toast.id))}
              aria-label="Dismiss notification"
              className={`w-6 h-6 rounded-md text-[11px] flex items-center justify-center shrink-0 tactile-press ${style.closeBtn}`}
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}
