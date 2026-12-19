import type { ShortLink } from "@url-shortener/engine";
import { Badge } from "./ui/badge";
import { CopyButton } from "./copy-button";

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function formatDate(value: Date | null): string {
  if (!value) return "—";
  return dateFormat.format(new Date(value));
}

export function LinksTable({
  baseUrl,
  links,
}: {
  baseUrl: string;
  links: ShortLink[];
}) {
  if (links.length === 0) {
    return (
      <p className="p-8 text-center text-sm text-neutral-500">
        No links yet — shorten your first URL above.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-neutral-500">
            <th className="py-3 pr-4 font-medium">Short link</th>
            <th className="py-3 pr-4 font-medium">Original URL</th>
            <th className="py-3 pr-4 text-right font-medium">Clicks</th>
            <th className="py-3 pr-4 font-medium">Last click</th>
            <th className="py-3 font-medium">Created</th>
          </tr>
        </thead>
        <tbody>
          {links.map((link) => (
            <tr
              key={link.code}
              className="border-b border-neutral-100 last:border-0"
            >
              <td className="py-3 pr-4">
                <div className="flex items-center gap-2">
                  <a
                    href={`${baseUrl}${link.code}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-indigo-600 underline hover:text-indigo-800"
                  >
                    /s/{link.code}
                  </a>
                  <CopyButton value={`${baseUrl}${link.code}`} />
                </div>
              </td>
              <td className="max-w-xs py-3 pr-4">
                <span
                  className="block truncate text-neutral-600"
                  title={link.url}
                >
                  {link.url}
                </span>
              </td>
              <td className="py-3 pr-4 text-right">
                <Badge>{link.clicks}</Badge>
              </td>
              <td className="py-3 pr-4 text-neutral-500">
                {formatDate(link.lastClickedAt)}
              </td>
              <td className="py-3 text-neutral-500">{formatDate(link.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
