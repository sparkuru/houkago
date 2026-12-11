import { cn } from "@/lib/utils"
import type { ComponentProps } from "react"
export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      className={cn(
        "min-h-[44px] w-full min-w-0 rounded-[10px] border border-input bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-foreground transition-colors placeholder:text-[var(--color-text-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus-ring)] disabled:opacity-50",
        className,
      )}
      {...props}
    />
  )
}
