// Shows a freshly created short link with a button that copies it to the clipboard.
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";

type CopyState = "idle" | "copied" | "failed";

/** Renders the short link, its target and a copy button with Copied feedback. */
export function ShortUrlResult({ shortUrl, targetUrl }: { shortUrl: string; targetUrl: string }) {
  const [copyState, setCopyState] = useState<CopyState>("idle");

  // Return to the idle label a moment after copying, so the button can be used again.
  useEffect(() => {
    if (copyState !== "copied") return;
    const timer = setTimeout(() => setCopyState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [copyState]);

  return (
    <div className="flex flex-col gap-1 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <a href={shortUrl} className="truncate font-medium underline-offset-4 hover:underline">
          {shortUrl}
        </a>
        <Button type="button" variant="outline" size="sm" onClick={() => copyToClipboard(shortUrl, setCopyState)}>
          {copyState === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copyState === "copied" ? "Copied" : "Copy"}
        </Button>
      </div>
      <p className="truncate text-sm text-muted-foreground" title={targetUrl}>
        {targetUrl}
      </p>
      <p aria-live="polite" className="text-sm text-destructive">
        {copyState === "failed" && "Could not copy. Select the link and copy it manually."}
      </p>
    </div>
  );
}

/** Copies text and reports the outcome; the clipboard API is missing outside secure contexts (plain http). */
async function copyToClipboard(text: string, setCopyState: (state: CopyState) => void) {
  try {
    await navigator.clipboard.writeText(text);
    setCopyState("copied");
  } catch {
    setCopyState("failed");
  }
}
