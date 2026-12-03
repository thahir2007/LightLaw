import React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-[#1A1A4E]/15 bg-white/95 shadow-sm backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "default" | "brass" | "success" | "danger" | "outline";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-[#1A1A4E] text-[#F7F3E8]",
    brass: "bg-[#C9A227]/20 text-[#1A1A4E] border border-[#C9A227]",
    success: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    danger: "bg-red-50 text-red-800 border border-red-200",
    outline: "border border-[#1A1A4E]/25 text-[#1A1A4E] bg-[#F7F3E8]/60",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  className = "",
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "brass" | "outline" | "ghost";
  disabled?: boolean;
  className?: string;
  type?: "button" | "submit";
}) {
  const styles: Record<string, string> = {
    primary: "bg-[#1A1A4E] text-[#F7F3E8] hover:bg-[#1A1A4E]/90",
    brass: "bg-[#C9A227] text-[#1A1A4E] font-semibold hover:bg-[#C9A227]/90",
    outline: "border border-[#1A1A4E]/25 bg-white text-[#1A1A4E] hover:bg-[#F7F3E8]",
    ghost: "text-[#1A1A4E] hover:bg-[#1A1A4E]/10",
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
