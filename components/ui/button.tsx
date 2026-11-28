"use client";

import clsx from "clsx";
import Link from "next/link";
import { motion } from "motion/react";
import { forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "light" | "glass" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

type Common = {
  variant?: Variant;
  size?: Size;
  icon?: boolean;
  loading?: boolean;
  className?: string;
  children?: React.ReactNode;
  style?: React.CSSProperties;
};

const classes = ({ variant = "secondary", size = "md", icon, className }: Common) =>
  clsx(
    "sp-btn",
    variant !== "secondary" && `sp-btn--${variant}`,
    size !== "md" && `sp-btn--${size}`,
    icon && "sp-btn--icon",
    className,
  );

const MotionLink = motion.create(Link);

export type ButtonProps = Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof Common | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd">;

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, icon, loading, className, children, disabled, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      whileTap={disabled || loading ? undefined : { scale: 0.97 }}
      className={classes({ variant, size, icon, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className="sp-spinner" style={{ width: 16, height: 16, borderWidth: 2, borderTopColor: "currentColor" }} aria-hidden />}
      {children}
    </motion.button>
  );
});

export type ButtonLinkProps = Common & { href: string; target?: string; "aria-label"?: string; onClick?: React.MouseEventHandler };

export function ButtonLink({ variant, size, icon, className, children, href, ...rest }: ButtonLinkProps) {
  return (
    <MotionLink whileTap={{ scale: 0.97 }} href={href} className={classes({ variant, size, icon, className })} {...rest}>
      {children}
    </MotionLink>
  );
}

/** Round icon button used on art (add to list, remind, share) */
export function RoundButton({
  label,
  active,
  fill,
  children,
  className,
  style,
  ...rest
}: { label: string; active?: boolean; fill?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-pressed={active}
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.06 }}
      className={clsx("sp-round", fill && "sp-round--fill", className)}
      style={{ ...(active ? { borderColor: "var(--marquee)", color: "var(--marquee)" } : null), ...style }}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
}
