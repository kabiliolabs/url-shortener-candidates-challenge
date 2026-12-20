// Home page: the shorten form and, after a successful submit, the new short link.

import { data, useNavigation } from "react-router";
import { useCases } from "~/.server/container";
import { shortLinkFor, toHttpError } from "~/.server/http";
import { ShortenForm } from "~/components/shorten-form";
import { ShortUrlResult } from "~/components/short-url-result";
import type { Route } from "./+types/_index";

export function meta() {
  return [
    { title: "URL Shortener" },
    { name: "description", content: "Shorten your URLs quickly and easily" },
  ];
}

// Shortens the submitted URL; on failure returns the reason with a 4xx/5xx status and keeps the input.
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const url = formData.get("url");

  try {
    const shortUrl = await useCases().shortenUrl.execute({ url, ownHost: new URL(request.url).host });
    return { shortUrl: shortLinkFor(request, shortUrl.code), targetUrl: shortUrl.url };
  } catch (error) {
    const { status, message } = toHttpError(error);
    return data({ error: message, submitted: typeof url === "string" ? url : "" }, { status });
  }
}

// Renders the form, with a pending state while the request is in flight.
export default function Index({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const failed = actionData && "error" in actionData ? actionData : undefined;
  const created = actionData && "shortUrl" in actionData ? actionData : undefined;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Shorten a link</h1>
      <ShortenForm error={failed?.error} pending={navigation.state === "submitting"} defaultValue={failed?.submitted} />
      {created && <ShortUrlResult shortUrl={created.shortUrl} targetUrl={created.targetUrl} />}
    </div>
  );
}
