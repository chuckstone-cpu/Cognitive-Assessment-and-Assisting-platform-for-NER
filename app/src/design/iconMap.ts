import {
  Accessibility,
  BedDouble,
  CircleHelp,
  Droplet,
  Glasses,
  PersonStanding,
  Pill,
  Smartphone,
  Tractor,
  Umbrella,
  type LucideIcon,
} from "lucide-react";

// Pack content names lucide icons as strings. Only the icons listed here are bundled;
// later tasks add the ones they need (judgment options, lessons).
const ICONS: Record<string, LucideIcon> = {
  Accessibility,
  BedDouble,
  Droplet,
  Glasses,
  PersonStanding,
  Pill,
  Smartphone,
  Tractor,
  Umbrella,
};

export function iconByName(name: string): LucideIcon {
  return ICONS[name] ?? CircleHelp;
}

export function hasIcon(name: string): boolean {
  return name in ICONS;
}
