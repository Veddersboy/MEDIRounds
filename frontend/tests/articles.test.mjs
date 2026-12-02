import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const frontendPath = new URL("../lib/articles.json", import.meta.url);
const backendPath = new URL("../../backend/app/data/articles.json", import.meta.url);

const articles = JSON.parse(readFileSync(frontendPath, "utf8"));

test("every article has a PMC ID, title and matching PMC URL", () => {
  assert.ok(articles.length > 0);

  for (const article of articles) {
    assert.match(article.pmcid, /^PMC\d+$/);
    assert.ok(article.title.trim(), `${article.pmcid} has no title`);
    assert.equal(
      article.url,
      `https://pmc.ncbi.nlm.nih.gov/articles/${article.pmcid}/`,
    );
  }
});

test("PMC IDs are unique", () => {
  const ids = articles.map((article) => article.pmcid);
  assert.equal(new Set(ids).size, ids.length);
});

// The backend copy is not inside the frontend container, so this only runs from the repo.
test(
  "backend copy matches the frontend copy",
  { skip: !existsSync(backendPath) && "backend folder not available" },
  () => {
    const backend = JSON.parse(readFileSync(backendPath, "utf8"));
    assert.deepEqual(backend, articles, "Run `node make-links.mjs` to regenerate both copies");
  },
);
