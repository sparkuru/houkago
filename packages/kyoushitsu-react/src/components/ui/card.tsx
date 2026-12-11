import { cn } from "@/lib/utils"
import type { ComponentProps } from "react"
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "rounded-[14px] border border-outline bg-card p-6 text-card-foreground shadow-[var(--shadow-soft)]",
        className,
      )}
      {...props}
    />
  )
}
