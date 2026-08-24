import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const t = useTranslations("common");

  return (
    <div className="gap-3 py-16 flex flex-col items-center justify-center text-center">
      <AlertTriangle className="size-10 text-destructive" aria-hidden />
      <p className="text-sm text-muted-foreground">
        {message ?? t("errors.generic")}
      </p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          {t("actions.retry")}
        </Button>
      ) : null}
    </div>
  );
}
