// HTTP helpers for routes: domain errors to status codes, and short links built from the incoming request.

import { InvalidShortCodeError, InvalidUrlError, ShortUrlNotFoundError } from "@url-shortener/engine";

// Maps an error to a status and a message safe to show; anything unexpected is logged and hidden behind a 500.
export function toHttpError(error: unknown): { status: number; message: string } {
  if (error instanceof InvalidUrlError) return { status: 400, message: error.message };
  // Malformed and unknown codes look the same to visitors, so nobody can probe which codes are well formed.
  if (error instanceof ShortUrlNotFoundError || error instanceof InvalidShortCodeError) {
    return { status: 404, message: "This short link doesn't exist." };
  }
  console.error(error);
  return { status: 500, message: "Something went wrong on our side. Please try again." };
}

// Builds the public short link from the request's own origin, so it is right on any host or port.
export function shortLinkFor(request: Request, code: string): string {
  return `${new URL(request.url).origin}/s/${code}`;
}
