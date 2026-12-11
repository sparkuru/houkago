import { cn } from "@/lib/utils"
import { type VariantProps, cva } from "class-variance-authority"
import type { ComponentProps } from "react"
const buttonVariants = cva(
  "inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-4 py-2 text-sm font-medium transition-[color,background-color,border-color,opacity] duration-150 disabled:pointer-events-none disabled:opacity-45 aria-busy:cursor-progress",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[var(--color-action-hover)]",
        secondary:
          "border border-[var(--color-border-strong)] bg-transparent text-foreground hover:bg-[var(--color-interactive-subtle)]",
        ghost: "text-foreground hover:bg-[var(--color-interactive-subtle)]",
        danger: "bg-[var(--color-danger)] text-[var(--color-canvas)] hover:opacity-90",
      },
      size: {
        default: "",
        icon: "w-11 px-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)
export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ComponentProps<"button"> & VariantProps<typeof buttonVariants>) {
  return (
    <button
      type={type}
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}
