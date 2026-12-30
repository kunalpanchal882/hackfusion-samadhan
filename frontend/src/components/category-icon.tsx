import {
  AccessibilityIcon,
  BabyIcon,
  BusIcon,
  CarFrontIcon,
  CircleHelpIcon,
  CloudLightningIcon,
  DropletsIcon,
  FileTextIcon,
  HandHelpingIcon,
  HeartPulseIcon,
  LandmarkIcon,
  LampIcon,
  type LucideProps,
  MonitorSmartphoneIcon,
  PawPrintIcon,
  SchoolIcon,
  ShieldAlertIcon,
  ShieldUserIcon,
  SproutIcon,
  Trash2Icon,
  TrafficConeIcon,
  TreesIcon,
  WavesIcon,
  WheatIcon,
} from "lucide-react";

/** Matches words of the policy's group names, so new versions still get a fitting picture. */
const ICONS = [
  [/road/i, CarFrontIcon],
  [/traffic/i, TrafficConeIcon],
  [/water/i, DropletsIcon],
  [/waste/i, Trash2Icon],
  [/drain|sewer/i, WavesIcon],
  [/light|electric/i, LampIcon],
  [/health/i, HeartPulseIcon],
  [/record/i, FileTextIcon],
  [/women/i, ShieldUserIcon],
  [/child/i, BabyIcon],
  [/ration|food/i, WheatIcon],
  [/school|education/i, SchoolIcon],
  [/transport/i, BusIcon],
  [/agri/i, SproutIcon],
  [/animal/i, PawPrintIcon],
  [/safety/i, ShieldAlertIcon],
  [/disaster/i, CloudLightningIcon],
  [/forest/i, TreesIcon],
  [/accessib/i, AccessibilityIcon],
  [/digital/i, MonitorSmartphoneIcon],
  [/welfare/i, HandHelpingIcon],
  [/civic|municipal|department|coordination/i, LandmarkIcon],
] as const;

export function CategoryIcon({ group, ...props }: LucideProps & { group?: string }) {
  const Icon = ICONS.find(([words]) => group && words.test(group))?.[1] ?? CircleHelpIcon;
  return <Icon strokeWidth={1.75} aria-hidden="true" {...props} />;
}
