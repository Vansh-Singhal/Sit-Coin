import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";

export function Dialog({ open, onClose, title, description, children, className }) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="veil fixed inset-0 z-40 bg-[rgba(2,38,46,.5)]" />
        <DialogPrimitive.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={cn("sheet fixed inset-x-0 inset-y-0 z-50 m-auto h-fit max-h-[calc(100dvh-32px)] w-[min(380px,calc(100%-32px))] overflow-y-auto rounded-[30px] p-6", className)}
        >
          <DialogPrimitive.Title className="text-center">{title}</DialogPrimitive.Title>
          {description && <DialogPrimitive.Description className="mt-1 text-center text-mut">{description}</DialogPrimitive.Description>}
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
