import { redirect } from "react-router";
import type { Route } from "./+types/s.$code";
import { codeSchema } from "@url-shortener/engine";
import { LinkService } from "../server/services/link-service.server";
import { PrismaLinkRepository } from "../server/repositories/prisma-link-repository.server";
import { prisma } from "../server/db.server";
import { SECURITY_HEADERS } from "../server/security-headers.server";

export async function loader({ params }: Route.LoaderArgs) {
  const parsed = codeSchema.safeParse(params.code);
  if (!parsed.success) {
    // Invalid format never reaches the database.
    throw new Response("Not Found", { status: 404 });
  }

  const service = new LinkService(new PrismaLinkRepository(prisma));
  const link = await service.resolveAndTrack(parsed.data);
  if (!link) {
    throw new Response("Not Found", { status: 404 });
  }

  // 302 so the browser still requests the short URL on repeat visits and
  // every click is counted; no-store so browsers/caches never skip that.
  // Security headers set explicitly because route headers() only decorate
  // document responses, not redirects thrown from loaders.
  return redirect(link.url, {
    status: 302,
    headers: { "Cache-Control": "no-store", ...SECURITY_HEADERS },
  });
}
