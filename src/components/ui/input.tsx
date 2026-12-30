"use client";

import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * The base styles are the site's own field treatment rather than shadcn's stock
 * neutral one, so a form control looks like the rest of the page without every
 * call site restating it. `ghost` is the chat composer: a field that sits inside
 * a bordered row and shouldn't draw a second box around itself.
 */
const inputVariants = cva(
  "w-full text-[17px] font-medium text-foreground placeholder:text-body disabled:cursor-not-allowed disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "min-h-13 border-2 border-input bg-card px-3.5 py-3 aria-invalid:border-destructive",
        ghost: "bg-transparent outline-none",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, VariantProps<typeof inputVariants> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, variant, type, ...props }, ref) => (
  <input ref={ref} type={type} className={cn(inputVariants({ variant, className }))} {...props} />
));
Input.displayName = "Input";

export { Input, inputVariants };
