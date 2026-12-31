import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("", {
  variants: {
    variant: { primary: "act", glass: "sec", chip: "chip", round: "round", link: "link" },
    wide: { true: "w-full" },
  },
  defaultVariants: { variant: "primary" },
});

export function Button({ className, variant, wide, asChild = false, type = "button", ...props }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, wide }), className)} {...(asChild ? {} : { type })} {...props} />;
}
