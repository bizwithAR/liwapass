import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "md" | "sm" | "lg" | "icon";

type Common = { variant?: Variant; size?: Size; pill?: boolean; live?: boolean; className?: string; children?: ReactNode };
type AsButton = Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common> & { to?: undefined; href?: undefined };
type AsRouter = Common & Omit<LinkProps, keyof Common> & { to: LinkProps["to"] };
type AsAnchor = Common & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common> & { href: string; to?: undefined };

export type ButtonProps = AsButton | AsRouter | AsAnchor;

/** Moves the specular highlight of a liquid-metal button to wherever the finger/cursor is. */
function track(e: PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export const Button = forwardRef<HTMLElement, ButtonProps>(function Button(props, ref) {
  const { variant = "primary", size = "md", pill, live, className, children, ...rest } = props as Common & Record<string, unknown>;
  const classes = cn(
    "btn",
    `btn--${variant}`,
    size === "lg" && "btn--lg",
    size === "sm" && "btn--sm",
    size === "icon" && "btn--icon",
    pill && "btn--pill",
    live && "is-live",
    className,
  );
  const common = { className: classes, onPointerMove: track, onPointerDown: track, ref: ref as never };

  if ("to" in rest && rest["to"] !== undefined) {
    return (
      <Link {...(rest as unknown as LinkProps)} {...common}>
        {children}
      </Link>
    );
  }
  if ("href" in rest && rest["href"] !== undefined) {
    return (
      <a {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)} {...common}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)} {...common}>
      {children}
    </button>
  );
});
