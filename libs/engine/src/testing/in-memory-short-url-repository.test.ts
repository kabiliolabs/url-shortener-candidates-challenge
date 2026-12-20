// Runs the repository contract against the in-memory implementation used by the use-case tests.

import { InMemoryShortUrlRepository } from "./in-memory-short-url-repository";
import { shortUrlRepositoryContract } from "./short-url-repository.contract";

shortUrlRepositoryContract("InMemoryShortUrlRepository", () => new InMemoryShortUrlRepository());
