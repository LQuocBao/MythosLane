"use client";

import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

export interface ToastItem {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title?: string;
  message: string;
  duration?: number;
}

const TOAST_EVENT = "aussie_toast_event";

export function showToast(
  params:
    | string
    | {
        type?: "success" | "error" | "info" | "warning";
        title?: string;
        message: string;
        duration?: number;
      }
) {
  if (typeof window === "undefined") return;

  const detail: ToastItem =
    typeof params === "string"
      ? {
          id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          type: "success",
          message: params,
          duration: 3500,
        }
      : {
          id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          type: params.type || "success",
          title: params.title,
          message: params.message,
          duration: params.duration ?? 3500,
        };

  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail }));
}

export const ToastContainer: React.FC<{
  positionClassName?: string;
}> = ({
  positionClassName = "fixed top-4 left-4 sm:top-5 sm:left-6 lg:left-72 z-[99999]",
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handleToast = (e: Event) => {
      const customEvent = e as CustomEvent<ToastItem>;
      if (!customEvent.detail) return;

      const newToast = customEvent.detail;
      setToasts((prev) => [newToast, ...prev.slice(0, 4)]);

      if (newToast.duration && newToast.duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
        }, newToast.duration);
      }
    };

    window.addEventListener(TOAST_EVENT, handleToast);
    return () => {
      window.removeEventListener(TOAST_EVENT, handleToast);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div
      className={`${positionClassName} flex flex-col gap-2.5 max-w-sm w-full pointer-events-none transition-all`}
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === "success";
        const isError = toast.type === "error";
        const isWarning = toast.type === "warning";
        const isInfo = toast.type === "info";

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-haven-xl shadow-haven-lg p-3.5 border flex items-start gap-3 transition-all duration-300 animate-fadeIn backdrop-blur-md ${
              isSuccess
                ? "bg-emerald-50/95 border-emerald-300 text-emerald-950 shadow-emerald-900/10"
                : isError
                ? "bg-red-50/95 border-red-300 text-red-900 shadow-red-900/10"
                : isWarning
                ? "bg-amber-50/95 border-amber-300 text-amber-900 shadow-amber-900/10"
                : "bg-blue-50/95 border-blue-300 text-blue-900 shadow-blue-900/10"
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {isSuccess && <CheckCircle2 size={18} className="text-emerald-600" />}
              {isError && <AlertCircle size={18} className="text-red-600" />}
              {isWarning && <AlertTriangle size={18} className="text-amber-600" />}
              {isInfo && <Info size={18} className="text-blue-600" />}
            </div>

            <div className="flex-1 min-w-0 pr-1">
              {toast.title && (
                <h5 className="font-bold text-xs leading-snug truncate">
                  {toast.title}
                </h5>
              )}
              <p className="text-[11px] leading-relaxed opacity-90 break-words font-medium">
                {toast.message}
              </p>
            </div>

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="shrink-0 p-1 -mr-1 -mt-1 text-haven-text-muted hover:text-haven-primary rounded-haven-sm transition cursor-pointer"
              title="Close"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
