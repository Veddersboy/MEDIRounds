// Builds the reference article list from urls.txt, using titles from NCBI.
// Writes identical copies for the Links page (frontend) and for matching RAG sources (backend).
// Run from the frontend folder: node make-links.mjs
import { readFileSync, writeFileSync } from "node:fs";

const OUTPUTS = ["lib/articles.json", "../backend/app/data/articles.json"];

const ids = [...new Set(readFileSync("urls.txt", "utf8").match(/PMC(\d+)/g))].map(
  (s) => s.slice(3),
);

const articles = [];
const missing = [];
for (let i = 0; i < ids.length; i += 50) {
  const batch = ids.slice(i, i + 50);
  const url =
    "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi" +
    `?db=pmc&retmode=json&id=${batch.join(",")}`;
  const data = await (await fetch(url)).json();
  for (const id of batch) {
    const title = data.result?.[id]?.title?.replace(/\s+/g, " ").replace(/\.$/, "");
    if (!title) missing.push(`PMC${id}`);
    articles.push({
      pmcid: `PMC${id}`,
      title: title || `PMC${id}`,
      url: `https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}/`,
    });
  }
  await new Promise((r) => setTimeout(r, 400)); // stay under NCBI's rate limit
}

const out = JSON.stringify(articles, null, 2) + "\n";
for (const path of OUTPUTS) writeFileSync(path, out);

console.log(`Wrote ${articles.length} articles to ${OUTPUTS.join(" and ")}`);
if (missing.length) console.warn(`No title found for: ${missing.join(", ")}`);
