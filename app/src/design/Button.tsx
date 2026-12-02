import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { usePress } from "./usePress";

export type ButtonVariant = "primary" | "secondary" | "quiet";
export type ButtonSize = "xl" | "lg" | "md";

interface ButtonProps {
  variant?: ButtonVariant;
  /** xl is the patient size (96px high or more). md is for the other areas (48px). */
  size?: ButtonSize;
  icon?: LucideIcon;
  iconSide?: "left" | "right";
  onPress?: () => void;
  /** Shown grey with a dashed outline. In the patient area it still tocks and calls onDisabledPress (rule T10). */
  disabled?: boolean;
  onDisabledPress?: () => void;
  lang?: string;
  className?: string;
  children: ReactNode;
}

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-ink border-2 border-primary",
  secondary: "bg-card text-ink border-2 border-ink",
  quiet: "bg-transparent text-ink border-2 border-transparent underline underline-offset-4",
};

const SIZE: Record<ButtonSize, string> = {
  xl: "min-h-[96px] min-w-[240px] px-8 gap-4 text-[28px]",
  /** Family and ASHA areas: 56px targets, 18px text (04_ELDERLY_UI_GUIDELINES section 12). */
  lg: "min-h-[56px] px-6 gap-3 text-[18px]",
  md: "min-h-[48px] px-5 gap-2 text-[16px]",
};

const DISABLED = "bg-line text-ink border-2 border-dashed border-ink";

export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  iconSide = "left",
  onPress,
  disabled,
  onDisabledPress,
  lang,
  className,
  children,
}: ButtonProps) {
  const { pressProps } = usePress(onPress, { disabled, onDisabledPress });
  const icon = Icon && <Icon size={size === "xl" ? 36 : size === "lg" ? 24 : 20} strokeWidth={2.5} aria-hidden className="shrink-0" />;
  return (
    <button
      type="button"
      aria-disabled={disabled || undefined}
      {...pressProps}
      className={`press inline-flex items-center justify-center rounded-medium font-semibold leading-tight ${SIZE[size]} ${disabled ? DISABLED : VARIANT[variant]} ${className ?? ""}`}
    >
      {iconSide === "left" && icon}
      <span lang={lang}>{children}</span>
      {iconSide === "right" && icon}
    </button>
  );
}
