export type ShortUrl = {
  readonly code: string;
  readonly url: string;
  readonly clicks: number;
  readonly lastClickedAt: Date | null;
  readonly createdAt: Date;
};
