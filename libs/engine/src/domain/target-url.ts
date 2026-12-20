// Target URL value object: a platform URL that also passed our rules, so it is safe to redirect to.

import { InvalidUrlError } from "./errors";

const MAX_LENGTH = 2048;
const ALLOWED_PROTOCOLS = ["http:", "https:"];

const MESSAGES = {
  empty: "Enter a URL to shorten.",
  tooLong: `That URL is too long. The limit is ${MAX_LENGTH} characters.`,
  notAUrl: "That doesn't look like a valid URL. Include http:// or https://.",
  badProtocol: "Only http and https links can be shortened.",
  ownHost: "Links to this shortener can't be shortened again.",
};

export class TargetUrl {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  // Checks raw user input against each rule in turn and returns it normalized.
  static create(raw: unknown, ownHost: string): TargetUrl {
    const input = typeof raw === "string" ? raw.trim() : "";

    if (!input) throw new InvalidUrlError(MESSAGES.empty);
    if (input.length > MAX_LENGTH) throw new InvalidUrlError(MESSAGES.tooLong);
    if (!URL.canParse(input)) throw new InvalidUrlError(MESSAGES.notAUrl);

    const url = new URL(input);

    if (!ALLOWED_PROTOCOLS.includes(url.protocol))
      throw new InvalidUrlError(MESSAGES.badProtocol);
    if (url.host === ownHost.toLowerCase())
      throw new InvalidUrlError(MESSAGES.ownHost);

    return new TargetUrl(url.href);
  }
}
