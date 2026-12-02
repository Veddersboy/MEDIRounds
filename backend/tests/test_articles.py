"""Tests for matching RAG sources to our reference article list (app/articles.py)."""

import json
import logging

import pytest

from app.articles import (
    ARTICLES_PATH,
    load_articles,
    map_source,
    map_sources,
    pmc_url,
    pmcid_from_filename,
)
from app.routers.chats import map_message

ON_LIST_PMCID = "PMC1752232"
ON_LIST_TITLE = (
    "Strength training improves muscle quality and insulin sensitivity "
    "in Hispanic older adults with type 2 diabetes"
)
OFF_LIST_PMCID = "PMC12690165"

# Trimmed copies of sources the RAG service returned on 2026-12-01.
PDF_SOURCE = {
    "citation_id": 1,
    "document_id": "e8970855-2966-4e51-a511-bb62f66bc2c3",
    "filename": "bmjmed-2022-000372.pdf",
    "authors": [],
    "page_number": 4,
    "passage": "Galindo RJ, et al. BMJMED 2023;2:e000372.\nDrug treatment of type 2 diabetes",
}

PMC_SOURCE = {
    "citation_id": 2,
    "document_id": "2a1b78d6-c3d0-422b-811d-f3f543221d25",
    "filename": "PMC1752232.json",
    "authors": [],
    "page_number": None,
    "passage": "Strength training improves muscle quality and insulin sensitivity.",
}

# A stored assistant message as GET /conversations/{id}/messages returns it.
ASSISTANT_RECORD = {
    "id": "522629da-07e6-43f3-acd2-bef53ad3a686:assistant",
    "turn_id": "522629da-07e6-43f3-acd2-bef53ad3a686",
    "role": "assistant",
    "content": "Drug decisions are guided by cardiovascular and kidney outcomes [1, 2].",
    "status": "completed",
    "created_at": "2026-12-01T18:43:03.704330Z",
    "sources": [PDF_SOURCE, PMC_SOURCE],
}


def test_article_list_loads_every_article_keyed_by_pmcid():
    with ARTICLES_PATH.open(encoding="utf-8") as file:
        raw = json.load(file)

    articles = load_articles()

    assert len(articles) == len(raw) > 0
    for pmcid, article in articles.items():
        assert pmcid == pmcid.upper()
        assert article["title"].strip()
        assert article["url"] == pmc_url(pmcid)


@pytest.mark.parametrize(
    ("filename", "expected"),
    [
        ("PMC1752232.json", "PMC1752232"),  # seeded RAG corpus
        ("PMC12690165.txt", "PMC12690165"),  # our PMC import upload
        ("pmc12690165.txt", "PMC12690165"),  # case does not matter
        ("bmjmed-2022-000372.pdf", None),  # uploaded PDF
        ("Securing Aid from Abroad.json", None),
        ("", None),
    ],
)
def test_pmcid_from_filename(filename, expected):
    assert pmcid_from_filename(filename) == expected


def test_source_on_our_list_gets_our_title_and_link():
    source = map_source(PMC_SOURCE)

    assert source == {
        "citationId": 2,
        "documentId": "2a1b78d6-c3d0-422b-811d-f3f543221d25",
        "filename": "PMC1752232.json",
        "pmcid": ON_LIST_PMCID,
        "title": ON_LIST_TITLE,
        "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC1752232/",
        "inLibrary": True,
        "authors": [],
        "pageNumber": None,
        "passage": "Strength training improves muscle quality and insulin sensitivity.",
    }


def test_pmc_source_not_on_our_list_still_gets_a_pmc_link():
    assert OFF_LIST_PMCID not in load_articles()

    source = map_source({**PMC_SOURCE, "filename": "PMC12690165.txt"})

    assert source["pmcid"] == OFF_LIST_PMCID
    assert source["title"] == OFF_LIST_PMCID
    assert source["url"] == "https://pmc.ncbi.nlm.nih.gov/articles/PMC12690165/"
    assert source["inLibrary"] is False


def test_uploaded_pdf_uses_its_file_name_and_has_no_link():
    source = map_source(PDF_SOURCE)

    assert source["pmcid"] is None
    assert source["title"] == "bmjmed-2022-000372"
    assert source["url"] is None
    assert source["inLibrary"] is False
    assert source["pageNumber"] == 4
    assert source["passage"] == PDF_SOURCE["passage"]


def test_missing_optional_fields_get_defaults():
    source = map_source(
        {
            "citation_id": 1,
            "document_id": "doc-1",
            "filename": "PMC1752232.json",
            "authors": None,
        }
    )

    assert source["authors"] == []
    assert source["pageNumber"] is None
    assert source["passage"] == ""


def test_malformed_sources_are_skipped_and_logged(caplog):
    raw_sources = [
        PDF_SOURCE,
        {"document_id": "doc-2", "filename": "a.pdf"},  # no citation_id
        None,
        {**PMC_SOURCE, "citation_id": "not a number"},
        PMC_SOURCE,
    ]

    with caplog.at_level(logging.WARNING, logger="app.articles"):
        sources = map_sources(raw_sources)

    assert [source["citationId"] for source in sources] == [1, 2]
    assert caplog.text.count("Skipping malformed RAG source") == 3


@pytest.mark.parametrize("raw_sources", [None, {}, "PMC1752232.json", []])
def test_missing_or_non_list_sources_give_an_empty_list(raw_sources):
    assert map_sources(raw_sources) == []


def test_citation_numbers_and_order_are_kept():
    # A real answer cited only [2], so numbers are not always 1..n.
    sources = map_sources([PMC_SOURCE, PDF_SOURCE])

    assert [source["citationId"] for source in sources] == [2, 1]


def test_map_message_includes_mapped_sources():
    message = map_message(ASSISTANT_RECORD)

    assert message["id"] == ASSISTANT_RECORD["id"]
    assert message["content"] == ASSISTANT_RECORD["content"]
    assert [source["title"] for source in message["sources"]] == [
        "bmjmed-2022-000372",
        ON_LIST_TITLE,
    ]


def test_map_message_without_sources_gives_an_empty_list():
    record = {key: value for key, value in ASSISTANT_RECORD.items() if key != "sources"}

    assert map_message({**record, "role": "user"})["sources"] == []
