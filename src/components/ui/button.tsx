import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

/** A lit face and a shaded one, the way every flat surface in the town is painted. */
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 font-bold whitespace-nowrap no-underline transition-transform duration-150 active:translate-y-0.5 disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-[linear-gradient(118deg,var(--sun-light)_0_46%,var(--sun)_46%_100%)] text-ink",
        red: "bg-[linear-gradient(118deg,#dc4031_0_46%,#cf2f20_46%_100%)] text-white",
        ink: "bg-ink text-white hover:bg-red",
        outline: "text-foreground shadow-[inset_0_0_0_2px_currentColor] hover:bg-soft",
        secondary: "bg-soft text-foreground hover:bg-[color-mix(in_srgb,var(--soft),var(--ink)_12%)]",
        ghost: "text-foreground hover:bg-soft",
        link: "text-foreground underline",
      },
      size: {
        default: "min-h-12.5 px-6 text-[17px]",
        sm: "min-h-11 px-4 text-[16px]",
        lg: "min-h-15 px-8.5 text-[19px]",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
