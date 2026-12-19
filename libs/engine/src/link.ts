export interface CreateLinkInput {
  code: string;
  url: string;
}

export interface ShortLink {
  code: string;
  url: string;
  clicks: number;
  lastClickedAt: Date | null;
  createdAt: Date;
}

export interface LinkStats {
  totalLinks: number;
  totalClicks: number;
}

/** Thrown by repositories when the unique code constraint is violated. */
export class DuplicateCodeError extends Error {
  constructor(readonly code: string) {
    super(`Short code "${code}" is already in use`);
    this.name = "DuplicateCodeError";
  }
}

/**
 * Port through which use cases read/write links. Implementations live in
 * the application layer (in-memory for tests, Prisma for production); the
 * domain never depends on infrastructure.
 */
export interface LinkRepository {
  create(input: CreateLinkInput): Promise<ShortLink>;
  findByCode(code: string): Promise<ShortLink | null>;
  incrementClicks(code: string, clickedAt: Date): Promise<ShortLink | null>;
  list(limit: number): Promise<ShortLink[]>;
  stats(): Promise<LinkStats>;
}
