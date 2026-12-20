// Form that posts a long URL to the current route's action; all state arrives through props.
import { LoaderCircle } from "lucide-react";
import { Form } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";

const ERROR_ID = "url-error";

/** Renders the URL field, its error message and the submit button. */
export function ShortenForm({ error, pending, defaultValue }: { error?: string; pending: boolean; defaultValue?: string }) {
  return (
    <Form method="post" className="flex flex-col gap-2">
      <Label htmlFor="url">Long URL</Label>
      <div className="flex gap-2">
        {/* inputMode instead of type="url" so the server's validation message is the one users see. */}
        <Input
          id="url"
          name="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://example.com/a/long/path"
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? ERROR_ID : undefined}
        />
        <Button type="submit" disabled={pending}>
          {pending && <LoaderCircle className="animate-spin" aria-hidden="true" />}
          {pending ? "Shortening…" : "Shorten"}
        </Button>
      </div>
      {/* Always rendered: a live region must exist before its text changes to be announced. */}
      <p id={ERROR_ID} aria-live="polite" className="min-h-5 text-sm text-destructive">
        {error}
      </p>
    </Form>
  );
}
