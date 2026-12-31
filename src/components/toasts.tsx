"use client";

import React from "react";
import { CheckCircle2, Info, X, AlertCircle } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (!toasts.length) return null;
  return (
    <div className="fixed bottom-20 right-4 z-[90] flex flex-col gap-2 lg:bottom-5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex min-w-[260px] max-w-[360px] items-start gap-2.5 rounded-xl border bg-white px-3.5 py-3 shadow-lg",
            t.variant === "success" && "border-[#C7DFB1]",
            t.variant === "error" && "border-[#EAC4C0]",
            (!t.variant || t.variant === "default") && "border-[#DDE4DA]"
          )}
        >
          {t.variant === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#6F914F]" />
          ) : t.variant === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B44136]" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#68746B]" />
          )}
          <div className="flex-1">
            <div className="text-xs font-semibold text-[#17211B]">{t.title}</div>
            {t.description && (
              <div className="mt-0.5 text-[11px] text-[#68746B]">{t.description}</div>
            )}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-[#68746B] hover:text-[#17211B]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
