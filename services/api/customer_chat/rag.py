"""Customer RAG retrieval helpers (context-29 D2, D13)."""

from __future__ import annotations

from typing import Any, Literal

from data.pipelines.rag import assemble_context, retrieve
from data.process.rag import customer_collection_name

SupportedLanguage = Literal["en", "es"]


def retrieve_customer_chunks(
    question: str,
    *,
    language: SupportedLanguage,
    k: int | None = None,
    min_score: float | None = None,
) -> list[dict[str, Any]]:
    """Retrieve guest KB chunks from the customer collection with language filter."""
    kwargs: dict[str, Any] = {
        "collection_name": customer_collection_name(),
        "language": language,
        "audience": "customer",
    }
    if k is not None:
        kwargs["k"] = k
    if min_score is not None:
        kwargs["min_score"] = min_score
    return retrieve(question, **kwargs)


def assemble_customer_context(chunks: list[dict[str, Any]]) -> str:
    """Format retrieved chunks for the customer generation prompt."""
    return assemble_context(chunks)
