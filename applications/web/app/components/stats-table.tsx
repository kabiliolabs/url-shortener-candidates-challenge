// Table of every short URL with its click stats; dates arrive as ISO strings from the loader.
import { Badge } from "~/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";

export type StatsRow = {
  code: string;
  shortUrl: string;
  targetUrl: string;
  clicks: number;
  lastClickedAt: string | null;
  createdAt: string;
};

// Fixed locale and time zone so the server and browser render the same text (no hydration mismatch).
const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

/** Renders the stats table, or an empty state when there are no rows. */
export function StatsTable({ rows }: { rows: StatsRow[] }) {
  if (rows.length === 0) {
    return <p className="rounded-lg border p-8 text-center text-muted-foreground">No short URLs yet. Shorten one to see its stats here.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Short URL</TableHead>
          <TableHead>Target</TableHead>
          <TableHead className="text-right">Clicks</TableHead>
          <TableHead>Last click (UTC)</TableHead>
          <TableHead>Created (UTC)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.code}>
            <TableCell>
              <a href={row.shortUrl} className="font-medium underline-offset-4 hover:underline">
                {row.code}
              </a>
            </TableCell>
            <TableCell className="max-w-64 truncate" title={row.targetUrl}>
              {row.targetUrl}
            </TableCell>
            <TableCell className="text-right">
              <Badge variant="secondary">{row.clicks}</Badge>
            </TableCell>
            <TableCell>{row.lastClickedAt ? <DateTime iso={row.lastClickedAt} /> : "Never"}</TableCell>
            <TableCell>
              <DateTime iso={row.createdAt} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Renders an ISO date as readable UTC text, keeping the machine value in the time element. */
function DateTime({ iso }: { iso: string }) {
  return <time dateTime={iso}>{dateFormat.format(new Date(iso))}</time>;
}
