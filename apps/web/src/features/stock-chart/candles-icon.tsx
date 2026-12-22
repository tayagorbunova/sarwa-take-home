import type { ComponentProps } from "react";

export function CandlesIcon(props: ComponentProps<"svg">) {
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
      <path d="M80 56v32m0 80v32M56 88h48v80H56z" />
      <path d="M176 32v32m0 80v32M152 64h48v80h-48z" />
    </svg>
  );
}
