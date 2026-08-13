"""Customer RAG retrieval targets the guest collection only (context-29 D2, D13)."""

from __future__ import annotations

from unittest.mock import MagicMock

import pytest

from customer_chat import rag as customer_rag_mod
from customer_chat.rag import retrieve_customer_chunks
from data.pipelines import rag as rag_mod


@pytest.fixture(autouse=True)
def _rag_env(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setenv("QDRANT_URL", "http://localhost:6333")
    monkeypatch.setenv("EMBEDDING_BASE_URL", "http://embed.test/v1")
    monkeypatch.setenv("EMBEDDING_API_KEY", "test-embed-key")
    monkeypatch.setenv("EMBEDDING_MODEL_ID", "test/embed-model")
    monkeypatch.setenv("QDRANT_COLLECTION_CUSTOMER", "brasaland_knowledge_customer")


def test_retrieve_customer_chunks_uses_customer_collection_and_filters(
    monkeypatch: pytest.MonkeyPatch,
):
    captured: dict[str, object] = {}

    def _fake_retrieve(question: str, **kwargs):
        captured["question"] = question
        captured.update(kwargs)
        return []

    monkeypatch.setattr(customer_rag_mod, "retrieve", _fake_retrieve)

    retrieve_customer_chunks("hours at Miami Beach", language="en", k=3, min_score=0.35)

    assert captured["question"] == "hours at Miami Beach"
    assert captured["collection_name"] == "brasaland_knowledge_customer"
    assert captured["language"] == "en"
    assert captured["audience"] == "customer"
    assert captured["k"] == 3
    assert captured["min_score"] == pytest.approx(0.35)


def test_retrieve_passes_audience_filter_to_qdrant(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.setattr(rag_mod, "embed", lambda q: [0.1, 0.2])
    client = MagicMock()
    response = MagicMock()
    response.points = []
    client.query_points.return_value = response
    monkeypatch.setattr(rag_mod, "get_qdrant_client", lambda _url: client)

    rag_mod.retrieve(
        "loyalty points",
        collection_name="brasaland_knowledge_customer",
        language="es",
        audience="customer",
    )

    call_kwargs = client.query_points.call_args.kwargs
    assert call_kwargs["collection_name"] == "brasaland_knowledge_customer"
    query_filter = call_kwargs["query_filter"]
    assert query_filter is not None
    must_keys = {cond.key for cond in query_filter.must}
    assert must_keys == {"language", "audience"}


def test_resolve_collection_name_defaults_to_staff(monkeypatch: pytest.MonkeyPatch):
    monkeypatch.delenv("QDRANT_COLLECTION_STAFF", raising=False)
    monkeypatch.setenv("QDRANT_COLLECTION", "legacy_staff_collection")

    assert rag_mod.resolve_collection_name(audience="staff") == "legacy_staff_collection"
    assert (
        rag_mod.resolve_collection_name(audience="customer")
        == "brasaland_knowledge_customer"
    )
