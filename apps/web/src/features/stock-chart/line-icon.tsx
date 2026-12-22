import type { ComponentProps } from "react";

export function LineIcon(props: ComponentProps<"svg">) {
  return (
    <svg
      {...props}
      viewBox="0 0 256 256"
      fill="none"
      stroke="currentColor"
      strokeWidth={16}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M32 176l60-64 56 40 76-80" />
    </svg>
  );
}
