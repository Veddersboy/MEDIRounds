import json
import logging
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)

ARTICLES_PATH = Path(__file__).parent / "data" / "articles.json"

PMCID_PATTERN = re.compile(r"PMC\d+", re.IGNORECASE)


# References the article list from the knowledge vault to pull article title from filename
@lru_cache(maxsize=1)
def load_articles() -> dict[str, dict[str, str]]:
    with ARTICLES_PATH.open(encoding="utf-8") as file:
        articles = json.load(file)

    return {
        article["pmcid"].upper(): {
            "title": article["title"],
            "url": article["url"],
        }
        for article in articles
    }


def pmcid_from_filename(filename: str) -> str | None:
    """Find a PMC ID in a RAG file name, such as "PMC1752232.json" or our "PMC12690165.txt" uploads."""
    match = PMCID_PATTERN.search(filename)
    return match.group(0).upper() if match else None


def pmc_url(pmcid: str) -> str:
    return f"https://pmc.ncbi.nlm.nih.gov/articles/{pmcid}/"


# Converts the citation given to us by the RAG service into our own form for display
def map_source(raw: dict[str, Any]) -> dict[str, Any]:
    filename = str(raw["filename"])
    pmcid = pmcid_from_filename(filename)
    article = load_articles().get(pmcid) if pmcid else None

    if article:
        title, url = article["title"], article["url"]
    elif pmcid:
        # A PMC article that is not on our list, such as one imported through the PMC modal.
        title, url = pmcid, pmc_url(pmcid)
    else:
        # An uploaded file without a PMC ID, such as a PDF.
        title, url = Path(filename).stem or filename, None

    return {
        "citationId": int(raw["citation_id"]),
        "documentId": str(raw["document_id"]),
        "filename": filename,
        "pmcid": pmcid,
        "title": title,
        "url": url,
        "inLibrary": article is not None,
        "authors": list(raw.get("authors") or []),
        "pageNumber": raw.get("page_number"),
        "passage": raw.get("passage") or "",
    }



def map_sources(raw_sources: Any) -> list[dict[str, Any]]:
    """Map a message's sources, skipping malformed ones so one bad entry can't break the conversation."""
    if not isinstance(raw_sources, list):
        return []

    sources = []

    for raw in raw_sources:
        try:
            sources.append(map_source(raw))
        except (KeyError, TypeError, ValueError):
            logger.warning("Skipping malformed RAG source: %r", raw)

    return sources
