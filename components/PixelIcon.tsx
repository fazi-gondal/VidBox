import React, { memo } from 'react';
import {
  AlarmClock,
  AlertTriangle,
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Bell,
  Bookmark,
  Bot,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clipboard,
  Clock,
  Cloud,
  Code,
  Coffee,
  Copy,
  CreditCard,
  Disc,
  Download,
  ExternalLink,
  File,
  FileText,
  Film,
  Filter,
  Folder,
  Gauge,
  GitBranch,
  Globe,
  HardDrive,
  Heart,
  Home,
  Image,
  Info,
  LayoutGrid,
  Link,
  ListOrdered,
  Lock,
  Magnet,
  Minus,
  Moon,
  MoreVertical,
  Move,
  Music,
  Network,
  Pause,
  Pencil,
  Percent,
  Play,
  Plus,
  Power,
  Radio,
  RefreshCw,
  RotateCcw,
  Rss,
  Search,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Square,
  Subtitles,
  Sun,
  Trash2,
  Type,
  Undo2,
  Upload,
  Users,
  Wifi,
  X,
  Zap,
  ZapOff,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';
import { ICON_PATHS } from './icons.generated';

export type PixelIconName = keyof typeof ICON_PATHS;

/** Allowed icon sizes (px). 24 is the default; 16/20 for inline UI; 48 for empty states. */
export type PixelIconSize = 16 | 20 | 24 | 48;

export interface PixelIconProps {
  name: PixelIconName;
  size?: PixelIconSize;
  color?: string;
  accessibilityLabel?: string;
}

const LUCIDE_MAP: Record<PixelIconName, LucideIcon> = {
  transfers: Home,
  search: Search,
  feeds: Rss,
  settings: Settings,
  'tab-transfers': Home,
  'tab-search': Search,
  'tab-feeds': Rss,
  'tab-settings': Settings,
  heart: Heart,
  coffee: Coffee,
  upi: CreditCard,
  code: Code,
  github: GitBranch,
  plus: Plus,
  minus: Minus,
  'arrow-up': ArrowUp,
  'arrow-down': ArrowDown,
  'text-size': Type,
  close: X,
  back: ArrowLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  more: MoreVertical,
  check: Check,
  pause: Pause,
  play: Play,
  stop: Square,
  retry: RotateCcw,
  trash: Trash2,
  folder: Folder,
  file: File,
  share: Share2,
  'speed-limit': Gauge,
  move: Move,
  rule: Filter,
  calendar: Calendar,
  alarm: AlarmClock,
  link: Link,
  bookmark: Bookmark,
  clipboard: Clipboard,
  sort: ArrowUpDown,
  filter: Filter,
  select: CheckSquare,
  'checkbox-empty': Square,
  copy: Copy,
  external: ExternalLink,
  magnet: Magnet,
  download: Download,
  upload: Upload,
  clock: Clock,
  peers: Users,
  tracker: Radio,
  pieces: LayoutGrid,
  grid: LayoutGrid,
  storage: HardDrive,
  bandwidth: Gauge,
  queue: ListOrdered,
  ratio: Percent,
  interface: SlidersHorizontal,
  network: Network,
  browser: Globe,
  wifi: Wifi,
  power: Zap,
  schedule: Calendar,
  about: Info,
  cloud: Cloud,
  assistant: Bot,
  'tab-assistant': Bot,
  bell: Bell,
  shield: Shield,
  warning: AlertTriangle,
  stream: RefreshCw,
  sun: Sun,
  moon: Moon,
  'power-off': Power,
  recheck: RefreshCw,
  reannounce: Radio,
  'priority-first': ArrowUp,
  'file-video': Film,
  'file-audio': Music,
  'file-image': Image,
  'file-archive': Archive,
  'file-doc': FileText,
  'file-app': Smartphone,
  'file-disc': Disc,
  boost: Zap,
  boostOff: ZapOff,
  lock: Lock,
  forward: ArrowRight,
  subtitles: Subtitles,
  pencil: Pencil,
  undo: Undo2,
  'card-text': FileText,
  'grid-3x2': LayoutGrid,
};

/**
 * Unified rounded vector icon renderer powered by lucide-react-native.
 * Keeps the PixelIcon name/API so every screen upgrades cleanly without churn.
 */
const IconGlyph = memo(function IconGlyph({
  name,
  size,
  color,
  accessibilityLabel,
}: {
  name: PixelIconName;
  size: number;
  color?: string;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const Icon = LUCIDE_MAP[name] ?? Info;
  const stroke = color ?? colors.accentText;
  return (
    <Icon
      size={size}
      color={stroke}
      strokeWidth={1.9}
      {...(accessibilityLabel
        ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
        : null)}
    />
  );
});

export function PixelIcon({ name, size = 24, color, accessibilityLabel }: PixelIconProps) {
  return <IconGlyph name={name} size={size} color={color} accessibilityLabel={accessibilityLabel} />;
}

export default PixelIcon;
