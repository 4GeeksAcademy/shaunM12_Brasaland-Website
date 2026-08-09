"""RAG indexing and payload filters for staff vs customer split (context-29 D2)."""

from __future__ import annotations

import pytest

from data.process import rag as process_rag


def test_collection_name_helpers(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("QDRANT_COLLECTION_STAFF", "my_staff")
    monkeypatch.setenv("QDRANT_COLLECTION_CUSTOMER", "my_customer")

    assert process_rag.staff_collection_name() == "my_staff"
    assert process_rag.customer_collection_name() == "my_customer"
    assert process_rag.collection_name_for("staff") == "my_staff"
    assert process_rag.collection_name_for("customer") == "my_customer"


def test_staff_collection_falls_back_to_legacy_env(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("QDRANT_COLLECTION_STAFF", raising=False)
    monkeypatch.setenv("QDRANT_COLLECTION", "brasaland_knowledge")

    assert process_rag.staff_collection_name() == "brasaland_knowledge"


def test_load_corpus_chunks_staff_nested_includes_audience():
    chunks = process_rag.load_corpus_chunks(audience="staff", language="en")
    assert chunks
    assert all(ch["audience"] == "staff" for ch in chunks)
    assert all(ch["language"] == "en" for ch in chunks)
    assert all("source_document" in ch for ch in chunks)


def test_load_corpus_chunks_customer_stub_includes_audience():
    chunks = process_rag.load_corpus_chunks(audience="customer", language="en")
    assert chunks
    assert all(ch["audience"] == "customer" for ch in chunks)
    sources = {ch["source_document"] for ch in chunks}
    assert "about" in sources


EXPECTED_CUSTOMER_EN_DOCS = {
    "about",
    "allergens-and-dietary",
    "beverages",
    "contact",
    "dietary-guide",
    "faq",
    "locations",
    "loyalty",
    "menu-by-category",
    "ordering",
    "policies",
    "wine-and-beer",
}

EXPECTED_CUSTOMER_ES_DOCS = EXPECTED_CUSTOMER_EN_DOCS


def test_customer_en_corpus_has_all_topics_and_min_chunks():
    chunks = process_rag.load_corpus_chunks(audience="customer", language="en")
    sources = {ch["source_document"] for ch in chunks}
    assert sources == EXPECTED_CUSTOMER_EN_DOCS
    assert all(ch["audience"] == "customer" for ch in chunks)
    assert all(ch["language"] == "en" for ch in chunks)
    assert len(chunks) >= len(EXPECTED_CUSTOMER_EN_DOCS) * process_rag.MIN_CHUNKS_PER_DOC


def test_customer_es_corpus_has_all_topics_and_min_chunks():
    chunks = process_rag.load_corpus_chunks(audience="customer", language="es")
    sources = {ch["source_document"] for ch in chunks}
    assert sources == EXPECTED_CUSTOMER_ES_DOCS
    assert all(ch["audience"] == "customer" for ch in chunks)
    assert all(ch["language"] == "es" for ch in chunks)
    assert len(chunks) >= len(EXPECTED_CUSTOMER_ES_DOCS) * process_rag.MIN_CHUNKS_PER_DOC


def test_staff_es_corpus_loads_four_manuals():
    chunks = process_rag.load_corpus_chunks(audience="staff", language="es")
    sources = {ch["source_document"] for ch in chunks}
    assert sources == {
        "loyalty-program",
        "menu-allergens",
        "supplier-ordering",
        "waste-protocol",
    }


def test_setup_dry_run_customer_en(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("QDRANT_COLLECTION_CUSTOMER", "brasaland_knowledge_customer")
    count = process_rag.setup(dry_run=True, audience="customer", language="en")
    assert count >= len(EXPECTED_CUSTOMER_EN_DOCS) * process_rag.MIN_CHUNKS_PER_DOC


def test_setup_dry_run_customer_es(monkeypatch: pytest.MonkeyPatch):
    count = process_rag.setup(dry_run=True, audience="customer", language="es")
    assert count >= len(EXPECTED_CUSTOMER_ES_DOCS) * process_rag.MIN_CHUNKS_PER_DOC
