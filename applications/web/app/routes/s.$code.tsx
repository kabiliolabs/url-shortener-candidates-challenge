// Short link: sends visitors on to the target URL, counting the visit unless it comes from a bot.

import { isbot } from "isbot";
import { data, redirect } from "react-router";
import { useCases } from "~/.server/container";
import { toHttpError } from "~/.server/http";
import type { Route } from "./+types/s.$code";

// Resolves the code and redirects; unknown or malformed codes throw a 404 rendered by the root error page.
export async function loader({ request, params }: Route.LoaderArgs) {
  try {
    const shortUrl = await useCases().resolveShortUrl.execute({
      code: params.code,
      countVisit: !isbot(request.headers.get("user-agent")),
    });
    // 302, not 301: browsers cache 301s, so repeat visits would skip the server and never be counted.
    return redirect(shortUrl.url, 302);
  } catch (error) {
    const { status, message } = toHttpError(error);
    throw data(message, { status });
  }
}

// Never rendered (the loader always redirects or throws); it makes this a page so errors get the styled error page.
export default function ShortLink() {
  return null;
}
