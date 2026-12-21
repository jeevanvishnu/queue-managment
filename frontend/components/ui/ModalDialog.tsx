"use client";

import React, { useEffect } from "react";

interface ModalDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  title,
  subtitle,
  onClose,
  children,
}: ModalDialogProps) {
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141418]/25 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl p-6 floating-elevation max-h-[90vh] overflow-y-auto print:shadow-none print:max-h-none print:overflow-visible print:p-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5 print:hidden">
          <div>
            <h2
              id="modal-title"
              className="text-[18px] font-medium leading-[1.3] tracking-[-0.015em] text-[#141418]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-[#71717A] mt-1">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-lg bg-[#F1F1F4] hover:bg-[#E4E4E7] text-[#52525B] flex items-center justify-center text-sm tactile-press"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
