import { motion } from "motion/react";
import { cn } from "@/lib/utils";

const spring = { type: "spring", stiffness: 320, damping: 30, mass: 0.9 };

/**
 * A pane of frosted glass. The glass is its own layer behind the content, so when two screens
 * share a morph name the glass glides from one shape to the other and the text never stretches.
 */
export function Glass({ morph, radius = 30, as: Tag = "section", className, inner, children, ...props }) {
  return (
    <Tag className={cn("g", className)} {...props}>
      <motion.i
        aria-hidden="true"
        className="sh"
        layoutId={morph}
        style={{ borderRadius: radius }}
        transition={spring}
        {...(morph ? {} : { initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } })}
      />
      <motion.div className={cn("in", inner)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.08, ease: "easeOut" }}>
        {children}
      </motion.div>
    </Tag>
  );
}

// A row that can grow into a full pane with the same morph name.
export function Row({ morph, as: Tag = "button", className, children, ...props }) {
  return (
    <Tag className={cn("row", className)} {...(Tag === "button" ? { type: "button" } : {})} {...props}>
      <motion.i aria-hidden="true" className="sh" layoutId={morph} style={{ borderRadius: 21 }} transition={spring} />
      <span className="in">{children}</span>
    </Tag>
  );
}

// Tabs whose highlight slides between options.
export function Segmented({ name, options, value, onChange, className }) {
  return (
    <div className={cn("seg", className)} role="group" aria-label={name}>
      {options.map(([key, label]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {key === value && <motion.i layoutId={`seg-${name}`} transition={spring} style={{ borderRadius: 22 }} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}
