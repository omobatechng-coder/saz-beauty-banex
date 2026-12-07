import React from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="brand-logo" aria-label="SAZ BEAUTY BANEX">
      <svg
        width={compact ? 32 : 38}
        height={compact ? 32 : 38}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="42"
          height="42"
          rx="12"
          fill="#F5E8E8"
          stroke="#C78F99"
          strokeWidth="1.2"
        />
        <path
          d="M22 9.5C22 9.5 26 16.5 26 22C26 27.5 22 34.5 22 34.5C22 34.5 18 27.5 18 22C18 16.5 22 9.5 22 9.5Z"
          stroke="#9C5F6A"
          strokeWidth="1.25"
        />
        <path
          d="M9.5 22C9.5 22 16.5 18 22 18C27.5 18 34.5 22 34.5 22C34.5 22 27.5 26 22 26C16.5 26 9.5 22 9.5 22Z"
          stroke="#9C5F6A"
          strokeWidth="1.25"
        />
        <circle cx="22" cy="22" r="2.2" fill="#292526" />
      </svg>
      <span className="brand-wordmark">
        <span className="brand-wordmark-main">SAZ BEAUTY</span>
        <span className="brand-wordmark-sub">BANEX</span>
      </span>
    </span>
  );
}
