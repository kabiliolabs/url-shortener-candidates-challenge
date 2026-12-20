// Domain errors: each names a rule the input broke, so the HTTP layer can map it to a status code.

// Raised when user input can't be shortened; the message is written for the user.
export class InvalidUrlError extends Error {
  name = "InvalidUrlError";
}

// Raised when a short code is malformed, e.g. a hand-edited link.
export class InvalidShortCodeError extends Error {
  name = "InvalidShortCodeError";

  constructor(code: string) {
    super(`Invalid short code: ${code}`);
  }
}
