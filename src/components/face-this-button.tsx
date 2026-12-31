"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Hand, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Signature Pain-to-Product interaction: "I face this too."
 * Tactile spring animation, strictly separate from likes, deduplicated per account.
 * Offers an optional, non-forced opt-in chip for future builder solution invitations.
 */
export function FaceThisButton({
  confirmed,
  count,
  onToggle,
  size = "md",
  showOptInPrompt = false,
  optedIn = false,
  onOptIn,
  tone = "light",
  className,
}: {
  confirmed: boolean;
  count?: number;
  onToggle: () => void;
  size?: "sm" | "md" | "lg";
  showOptInPrompt?: boolean;
  optedIn?: boolean;
  onOptIn?: () => void;
  tone?: "light" | "dark";
  className?: string;
}) {
  const [justConfirmed, setJustConfirmed] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !confirmed;
    onToggle();
    if (next) {
      setJustConfirmed(true);
      setTimeout(() => setJustConfirmed(false), 4500);
    } else {
      setJustConfirmed(false);
    }
  };

  return (
    <div className={cn("inline-flex flex-wrap items-center gap-2", className)}>
      <motion.button
        type="button"
        onClick={handleClick}
        whileTap={{ scale: 0.94 }}
        animate={{ scale: justConfirmed ? [1, 1.05, 1] : 1 }}
        transition={{ type: "spring", stiffness: 460, damping: 24 }}
        aria-pressed={confirmed}
        className={cn(
          "relative inline-flex items-center gap-2 rounded-full font-semibold transition-colors cursor-pointer whitespace-nowrap",
          size === "sm" && "px-3 py-1.5 text-[11.5px]",
          size === "md" && "px-4 py-2 text-xs",
          size === "lg" && "px-5 py-2.5 text-[13px]",
          confirmed
            ? "bg-[#D9F2A2] text-[#17211B] shadow-[0_1px_2px_rgba(23,33,27,0.08)]"
            : tone === "dark"
            ? "border border-white/25 bg-white/10 text-white hover:bg-white/20"
            : "border border-[#DDE4DA] bg-white text-[#17211B] hover:border-[#6F914F] hover:bg-[#F6FAF0]"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {confirmed ? (
            <motion.span
              key="check"
              initial={{ scale: 0.5, opacity: 0, rotate: -20 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
              className="inline-flex"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.6]" />
            </motion.span>
          ) : (
            <motion.span
              key="hand"
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="inline-flex"
            >
              <Hand className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </AnimatePresence>

        <span>{confirmed ? "You face this too" : "I face this too."}</span>

        {typeof count === "number" && (
          <span
            className={cn(
              "ml-0.5 rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold tabular-nums",
              confirmed
                ? "bg-[#17211B]/10 text-[#17211B]"
                : tone === "dark"
                ? "bg-white/15 text-[#D9F2A2]"
                : "bg-[#EDF0EB] text-[#4E5A51]"
            )}
          >
            {count}
          </span>
        )}
      </motion.button>

      <AnimatePresence>
        {showOptInPrompt && confirmed && justConfirmed && onOptIn && !optedIn && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => {
              e.stopPropagation();
              onOptIn();
              setJustConfirmed(false);
            }}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer",
              tone === "dark"
                ? "border border-[#D9F2A2]/40 bg-[#D9F2A2]/15 text-[#D9F2A2] hover:bg-[#D9F2A2]/25"
                : "border border-[#C7DFB1] bg-[#F6FAF0] text-[#4E6B33] hover:bg-[#E7F2D4]"
            )}
          >
            <Sparkles className="h-3 w-3" />
            Notify me if a builder solves this
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
