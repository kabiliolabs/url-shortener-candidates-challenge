import { useCallback, useState } from "react";
import { Button } from "./ui/button";

export function CopyButton({
  value,
  label = "Copy",
}: {
  value: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (permissions); keep the link visible.
      setCopied(false);
    }
  }, [value]);

  return (
    <Button type="button" variant="outline" size="sm" onClick={copy}>
      {copied ? "Copied!" : label}
    </Button>
  );
}
