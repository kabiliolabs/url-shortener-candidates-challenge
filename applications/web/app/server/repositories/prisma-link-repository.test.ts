import { execSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { DuplicateCodeError } from "@url-shortener/engine";
import { PrismaLinkRepository } from "./prisma-link-repository.server";

let prisma: PrismaClient;
let tempDir: string;
let repository: PrismaLinkRepository;

beforeAll(() => {
  tempDir = mkdtempSync(path.join(tmpdir(), "prisma-repo-"));
  const databaseUrl = `file:${path.join(tempDir, "test.db")}`;

  // Push the schema into a throwaway SQLite file (same schema/migrations as
  // production, isolated per test run).
  execSync("pnpm exec prisma db push --skip-generate", {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });

  prisma = new PrismaClient({ datasourceUrl: databaseUrl });
  repository = new PrismaLinkRepository(prisma);
});

afterAll(async () => {
  await prisma.$disconnect();
  rmSync(tempDir, { recursive: true, force: true });
});

describe("PrismaLinkRepository", () => {
  it("round-trips a created link", async () => {
    const created = await repository.create({
      code: "abc1234",
      url: "https://example.com",
    });

    expect(created.clicks).toBe(0);
    expect(created.lastClickedAt).toBeNull();
    expect(created.createdAt).toBeInstanceOf(Date);

    const found = await repository.findByCode("abc1234");
    expect(found?.url).toBe("https://example.com");
  });

  it("maps a unique constraint violation to DuplicateCodeError", async () => {
    await repository.create({ code: "dupcode", url: "https://first.com" });

    await expect(
      repository.create({ code: "dupcode", url: "https://second.com" }),
    ).rejects.toBeInstanceOf(DuplicateCodeError);
  });

  it("maps unknown codes to null in incrementClicks", async () => {
    expect(await repository.incrementClicks("missing", new Date())).toBeNull();
  });

  it("increments clicks atomically and records the last click time", async () => {
    await repository.create({ code: "clickme", url: "https://example.com" });

    await repository.incrementClicks("clickme", new Date("2026-01-01T00:00:00Z"));
    const updated = await repository.incrementClicks(
      "clickme",
      new Date("2026-01-02T00:00:00Z"),
    );

    expect(updated?.clicks).toBe(2);
    expect(updated?.lastClickedAt).toEqual(new Date("2026-01-02T00:00:00Z"));
  });

  it("lists newest first and respects the limit", async () => {
    for (const code of ["oldest1", "middle1", "newest1"]) {
      await repository.create({ code, url: `https://example.com/${code}` });
    }

    const links = await repository.list(2);
    expect(links.map((link) => link.code)).toEqual(["newest1", "middle1"]);
  });
});
