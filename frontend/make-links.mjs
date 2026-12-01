import { readFileSync, writeFileSync } from "node:fs";

const ids = readFileSync("urls.txt", "utf8")
  .match(/PMC(\d+)/g)
  .map((s) => s.slice(3));

const entries = [];
for (let i = 0; i < ids.length; i += 50) {
  const batch = ids.slice(i, i + 50);
  const url =
    "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi" +
    `?db=pmc&retmode=json&id=${batch.join(",")}`;
  const data = await (await fetch(url)).json();
  for (const id of batch) {
    const title = (data.result?.[id]?.title ?? "TITLE HERE")
      .replace(/\s+/g, " ")
      .replace(/\.$/, "");
    entries.push({ label: title, href: `https://pmc.ncbi.nlm.nih.gov/articles/PMC${id}/` });
  }
  await new Promise((r) => setTimeout(r, 400)); // stay under NCBI's rate limit
}

const out =
  "const links = [\n" +
  entries.map((e) => `  ${JSON.stringify(e)},`).join("\n") +
  "\n];\n";
writeFileSync("links-array.txt", out);
console.log(`Wrote ${entries.length} entries to links-array.txt`);