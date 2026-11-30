"use client";

import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        removeToast(id);
      }, 4000);
    },
    [removeToast]
  );

  const success = useCallback((msg: string) => addToast(msg, "success"), [addToast]);
  const error = useCallback((msg: string) => addToast(msg, "error"), [addToast]);
  const info = useCallback((msg: string) => addToast(msg, "info"), [addToast]);

  return (
    <ToastContext.Provider value={{ toast: addToast, success, error, info }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-[var(--space-6)] right-[var(--space-6)] z-50 flex flex-col gap-[var(--space-2)] max-w-sm w-[calc(100%-32px)] sm:w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-[var(--space-3)] p-[var(--space-4)] rounded-[var(--radius-md)] border shadow-dark transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] bg-[var(--black-2)] ${
              t.type === "success"
                ? "border-[var(--green)] text-[var(--text-on-dark)]"
                : t.type === "error"
                ? "border-[var(--error)] text-[var(--error)]"
                : "border-[var(--line)] text-[var(--text-on-dark)]"
            }`}
          >
            <div className="flex items-center gap-[var(--space-2)]">
              {t.type === "success" && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--green)]" />
              )}
              {t.type === "error" && (
                <AlertCircle className="h-5 w-5 shrink-0 text-[var(--error)]" />
              )}
              {t.type === "info" && (
                <Info className="h-5 w-5 shrink-0 text-[var(--text-on-dark)]" />
              )}
              <span className="text-small font-medium">{t.message}</span>
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="p-1 rounded hover:opacity-70 text-[var(--text-muted-on-dark)] hover:text-[var(--text-on-dark)] min-w-[32px] min-h-[32px] flex items-center justify-center"
              aria-label="Fermer la notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast doit être utilisé dans un ToastProvider");
  }
  return context;
}
