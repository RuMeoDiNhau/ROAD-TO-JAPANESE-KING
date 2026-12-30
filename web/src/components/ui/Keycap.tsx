"use client";

import React from "react";

export function Keycap({ children }: { children: React.ReactNode }) {
  return (
    <kbd
      className="font-mono-num inline-flex h-5 min-w-5 items-center justify-center rounded px-1.5 text-[11px] font-normal select-none"
      style={{
        backgroundColor: "var(--bg-raised)",
        color: "var(--text-secondary)",
        border: "1px solid var(--border-strong)",
        boxShadow: "0 1px 0 var(--border-strong)",
      }}
    >
      {children}
    </kbd>
  );
}
