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

// Raised when no short URL exists for a well-formed code.
export class ShortUrlNotFoundError extends Error {
  name = "ShortUrlNotFoundError";

  constructor(code: string) {
    super(`No short URL for code: ${code}`);
  }
}

// Raised by a repository when the code is already stored; the caller retries with a new code.
export class CodeTakenError extends Error {
  name = "CodeTakenError";

  constructor(code: string) {
    super(`Short code already taken: ${code}`);
  }
}

// Raised when every attempt hit a taken code, a sign the code space is filling up.
export class ShortCodeGenerationError extends Error {
  name = "ShortCodeGenerationError";

  constructor(attempts: number) {
    super(`Could not find a free short code after ${attempts} attempts`);
  }
}
