import { RotateCw } from "lucide-react";
import { Button } from "./Button";
import { StatusBanner } from "./StatusBanner";

export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = "Coba lagi",
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <StatusBanner
      status="ERROR"
      title={title}
      action={
        onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            <RotateCw aria-hidden />
            {retryLabel}
          </Button>
        )
      }
    >
      {message}
    </StatusBanner>
  );
}
