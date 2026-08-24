import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

import type { ArticleStatus, CommentStatus, UserRole } from "@/types/api/enums";

export type StatusDomain = "article" | "comment";
type Status = ArticleStatus | CommentStatus;

/**
 * §13.2 semantic mapping onto the globals.css tokens — token identity (not
 * hue) carries the meaning, so it survives any future palette change.
 */
const STATUS_STYLES: Record<Status, string> = {
  PUBLISHED: "bg-secondary/15 text-secondary-foreground border-secondary/30",
  APPROVED: "bg-secondary/15 text-secondary-foreground border-secondary/30",
  PENDING_REVIEW: "bg-accent text-primary border-primary/30",
  PENDING: "bg-accent text-primary border-primary/30",
  SCHEDULED: "bg-transparent text-primary border-primary/40",
  REJECTED: "bg-destructive/10 text-destructive border-destructive/30",
  SPAM: "bg-destructive/10 text-destructive border-destructive/30",
  DRAFT: "bg-muted text-muted-foreground border-border",
  ARCHIVED: "bg-muted text-muted-foreground border-border",
};

export function StatusBadge({
  status,
  domain,
}: {
  status: Status;
  domain: StatusDomain;
}) {
  const t = useTranslations(`common.status.${domain}`);

  return (
    <Badge
      variant="outline"
      className={cn("font-medium", STATUS_STYLES[status])}
    >
      {t(status)}
    </Badge>
  );
}

const ROLE_STYLES: Record<UserRole, string> = {
  SUPER_ADMIN: "bg-destructive/15 text-destructive border-destructive/40",
  ADMIN: "bg-destructive/10 text-destructive border-destructive/25",
  EDITOR: "bg-primary/10 text-primary border-primary/30",
  AUTHOR: "bg-muted text-foreground border-border",
  USER: "bg-muted text-muted-foreground border-border",
};

export function RoleBadge({ role }: { role: UserRole }) {
  const t = useTranslations("common.role");

  return (
    <Badge variant="outline" className={cn("font-medium", ROLE_STYLES[role])}>
      {t(role)}
    </Badge>
  );
}
