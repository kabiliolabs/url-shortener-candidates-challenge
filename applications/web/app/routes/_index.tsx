import { data, useActionData } from "react-router";
import type { Route } from "./+types/_index";
import { urlSchema } from "@url-shortener/engine";
import { getPublicUrl } from "../server/config.server";
import { LinkService } from "../server/services/link-service.server";
import { PrismaLinkRepository } from "../server/repositories/prisma-link-repository.server";
import { prisma } from "../server/db.server";
import { creationRateLimiter, getClientIp } from "../server/rate-limit.server";
import { Badge } from "../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { ShortenForm } from "../components/shorten-form";
import type { ShortenFormData } from "../components/shorten-form";
import { LinksTable } from "../components/links-table";

export async function loader({ request }: Route.LoaderArgs) {
  const service = new LinkService(new PrismaLinkRepository(prisma));
  const [links, stats] = await Promise.all([
    service.listLinks(),
    service.getStats(),
  ]);
  return {
    baseUrl: `${getPublicUrl(request)}/s/`,
    links,
    stats,
  };
}

type ActionData = { error?: string; shortenedUrl?: string };

export async function action({ request }: Route.ActionArgs) {
  if (!creationRateLimiter.isAllowed(getClientIp(request))) {
    return data<ActionData>(
      { error: "Too many links created. Try again in a few minutes." },
      { status: 429 },
    );
  }

  const formData = await request.formData();
  const rawUrl = formData.get("url");

  const parsed = urlSchema.safeParse(typeof rawUrl === "string" ? rawUrl : "");
  if (!parsed.success) {
    return data<ActionData>(
      { error: parsed.error.issues[0]?.message ?? "Invalid URL" },
      { status: 400 },
    );
  }

  const service = new LinkService(new PrismaLinkRepository(prisma));
  const link = await service.createShortLink(parsed.data);

  return data<ActionData>({
    shortenedUrl: `${getPublicUrl(request)}/s/${link.code}`,
  });
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: "URL Shortener" },
    { name: "description", content: "Shorten your URLs quickly and easily" },
  ];
}

export default function Index({ loaderData }: Route.ComponentProps) {
  const { baseUrl, links, stats } = loaderData;
  const actionData = useActionData<typeof action>() as
    | ShortenFormData
    | undefined;

  return (
    <main className="min-h-screen bg-neutral-50">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
        <header className="flex flex-col items-center gap-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900">
            URL Shortener
          </h1>
          <p className="text-sm text-neutral-500">
            Paste a long URL and get a short, trackable link.
          </p>
        </header>

        <Card>
          <CardContent className="pt-6">
            <ShortenForm data={actionData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <CardTitle>Your links</CardTitle>
              <CardDescription>
                Recently created links and their click counts.
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge>{stats.totalLinks} links</Badge>
              <Badge>{stats.totalClicks} clicks</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <LinksTable baseUrl={baseUrl} links={links} />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
