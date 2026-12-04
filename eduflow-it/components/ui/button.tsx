import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/**
 * Buttons follow DESIGN.md: pill-shaped (`rounded-full`), label-lg text,
 * 120ms state changes. `default` = button-primary, `secondary` = button-secondary.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-gutter-sm rounded-full border border-transparent bg-clip-padding text-label-lg whitespace-nowrap transition-colors duration-state-change ease-state-change outline-none select-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-on-primary shadow-sm hover:bg-primary-container",
        secondary:
          "bg-secondary-container text-on-secondary-container hover:bg-surface-variant",
        tonal:
          "bg-surface-container text-on-surface hover:bg-surface-container-high",
        outline:
          "border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low",
        ghost:
          "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
        destructive:
          "bg-error-container text-on-error-container hover:bg-error hover:text-white",
        link: "rounded-none px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-gutter-lg",
        sm: "h-8 px-gutter-md text-label-md",
        xs: "h-7 px-3 text-label-sm",
        lg: "h-11 px-gutter-xl",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-xs": "size-7",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
