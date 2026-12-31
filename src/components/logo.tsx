import React from "react";
import { cn } from "@/lib/utils";

/**
 * Custom Pain-to-Product mark:
 * Abstract visual combination of scattered problem signals (dots),
 * semantic connection (arcs/bridges), and a structured solution (central diamond/node).
 */
export function BrandLogo({
  showWordmark = true,
  size = 28,
  className,
}: {
  showWordmark?: boolean;
  size?: number;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Pain-to-Product logo"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="9" fill="#17211B" />
        {/* Connection arcs from problem signals to solution node */}
        <path
          d="M9.5 10.5L16 16M9.5 21.5L16 16M16 16H22.5"
          stroke="#D9F2A2"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Scattered problem signals */}
        <circle cx="9.2" cy="10.2" r="2.4" fill="#6F914F" />
        <circle cx="9.2" cy="21.8" r="2.4" fill="#6F914F" />
        {/* Clustered synthesis node */}
        <circle cx="16" cy="16" r="3" fill="#D9F2A2" />
        {/* Structured solution node */}
        <rect x="20.4" y="13.2" width="5.6" height="5.6" rx="1.6" fill="#FFFFFF" />
      </svg>
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-[#17211B]">
          Pain<span className="text-[#6F914F]">-to-</span>Product
        </span>
      )}
    </div>
  );
}
