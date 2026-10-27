import {
  ArrowLeft,
  ChartNoAxesCombined,
  CodeXml,
  FileText,
  FolderClosed,
  Headphones,
  MessagesSquare,
  Monitor,
  RefreshCw,
  Server,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UsersRound,
  Zap,
  type LucideProps,
} from "lucide-react";
import type { IconName } from "@/content/site";

const icons = {
  monitor: Monitor,
  server: Server,
  "shopping-bag": ShoppingBag,
  users: UsersRound,
  chart: ChartNoAxesCombined,
  refresh: RefreshCw,
  folder: FolderClosed,
  sparkles: Sparkles,
  headphones: Headphones,
  zap: Zap,
  messages: MessagesSquare,
  file: FileText,
  code: CodeXml,
  shield: ShieldCheck,
};

export function Icon({ name, ...props }: LucideProps & { name: IconName }) {
  const Component = icons[name];
  return (
    <Component size={24} strokeWidth={1.7} aria-hidden="true" {...props} />
  );
}

export function MoreArrow() {
  return <ArrowLeft size={16} aria-hidden="true" />;
}
