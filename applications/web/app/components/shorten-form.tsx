import { Form, useNavigation } from "react-router";
import { Alert } from "./ui/alert";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { CopyButton } from "./copy-button";

export interface ShortenFormData {
  error?: string;
  shortenedUrl?: string;
}

export function ShortenForm({ data }: { data?: ShortenFormData }) {
  const navigation = useNavigation();
  const submitting = navigation.state === "submitting";

  return (
    <div className="flex flex-col gap-4">
      <Form method="post" className="flex flex-col gap-2">
        <Label htmlFor="url">Destination URL</Label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id="url"
            name="url"
            type="url"
            placeholder="https://example.com/your-long-url"
            required
            className="flex-1"
            aria-describedby={data?.error ? "url-error" : undefined}
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? "Shortening…" : "Shorten"}
          </Button>
        </div>
      </Form>

      <div aria-live="polite" className="flex flex-col gap-3">
        {data?.error && (
          <Alert id="url-error" variant="error">
            {data.error}
          </Alert>
        )}
        {data?.shortenedUrl && (
          <Alert
            variant="success"
            className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <a
              href={data.shortenedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-sm break-all underline"
            >
              {data.shortenedUrl}
            </a>
            <CopyButton value={data.shortenedUrl} />
          </Alert>
        )}
      </div>
    </div>
  );
}
