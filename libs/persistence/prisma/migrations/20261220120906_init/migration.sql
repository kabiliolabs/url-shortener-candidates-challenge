-- CreateTable
CREATE TABLE "ShortUrl" (
    "code" TEXT NOT NULL PRIMARY KEY,
    "url" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "lastClickedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
