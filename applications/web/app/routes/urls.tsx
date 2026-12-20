// Stats page: every short link with its click count and last visit.

import { useCases } from "~/.server/container";
import { shortLinkFor } from "~/.server/http";
import { StatsTable } from "~/components/stats-table";
import type { Route } from "./+types/urls";

export function meta() {
  return [{ title: "Stats · URL Shortener" }];
}

// Loads every short URL, with dates as ISO strings so server and browser render them identically.
export async function loader({ request }: Route.LoaderArgs) {
  const shortUrls = await useCases().listShortUrlStats.execute();
  return {
    rows: shortUrls.map((shortUrl) => ({
      code: shortUrl.code,
      shortUrl: shortLinkFor(request, shortUrl.code),
      targetUrl: shortUrl.url,
      clicks: shortUrl.clicks,
      lastClickedAt: shortUrl.lastClickedAt?.toISOString() ?? null,
      createdAt: shortUrl.createdAt.toISOString(),
    })),
  };
}

// Renders the stats table.
export default function Urls({ loaderData }: Route.ComponentProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Stats</h1>
      <StatsTable rows={loaderData.rows} />
    </div>
  );
}
