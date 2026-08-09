"""Layer D — public customer chat API tests (context-29 P29-7)."""

from __future__ import annotations

import importlib
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from customer_chat.rate_limit import reset_customer_chat_rate_limits_for_tests


def _build_customer_app(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setenv("SUPPLIERS_DB_PATH", str(tmp_path / "suppliers.json"))
    monkeypatch.setenv("USERS_DB_PATH", str(tmp_path / "users.json"))
    monkeypatch.setenv("AUTH_DB_PATH", str(tmp_path / "auth.json"))

    import config

    monkeypatch.setattr(config, "DATABASE_URL", None)

    import database

    importlib.reload(database)
    database._db = None
    database._users_db = None
    database._auth_db = None

    import suppliers.repository

    importlib.reload(suppliers.repository)

    import main

    importlib.reload(main)
    return main


@pytest.fixture()
def customer_client(monkeypatch: pytest.MonkeyPatch, tmp_path: Path):
    reset_customer_chat_rate_limits_for_tests()
    monkeypatch.setenv("CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN", "20")
    monkeypatch.setenv("CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN", "40")
    main = _build_customer_app(monkeypatch, tmp_path)

    import config

    monkeypatch.setattr(config, "CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN", 20)
    monkeypatch.setattr(config, "CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN", 40)

    with TestClient(main.app) as test_client:
        yield test_client
    reset_customer_chat_rate_limits_for_tests()


@pytest.fixture(autouse=True)
def _clear_rate_limits():
    reset_customer_chat_rate_limits_for_tests()
    yield
    reset_customer_chat_rate_limits_for_tests()


def test_customer_chat_query_happy_path_without_auth(
    customer_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr("customer_chat.routes.ensure_repo_root_on_path", lambda: None)

    def _invoke(question: str, *, language: str = "en"):
        return {
            "question": question,
            "language": language,
            "answer": "We are open Mon-Sun 11:00 AM - 10:00 PM.",
            "route": "generate",
            "trace_events": [],
        }

    monkeypatch.setattr("customer_chat.routes.invoke_customer_agent", _invoke)

    response = customer_client.post(
        "/customer/chat/query",
        json={"question": "What are your hours?", "language": "en"},
    )

    assert response.status_code == 200
    body = response.json()
    assert set(body.keys()) == {"answer"}
    assert "11:00 AM" in body["answer"]


def test_customer_chat_query_rejects_empty_question(customer_client: TestClient):
    for payload in ({"question": "", "language": "en"}, {"question": "   ", "language": "en"}):
        response = customer_client.post("/customer/chat/query", json=payload)
        assert response.status_code == 400
        assert "empty" in response.json()["detail"].lower()


def test_customer_chat_query_rejects_invalid_language(customer_client: TestClient):
    response = customer_client.post(
        "/customer/chat/query",
        json={"question": "Menu prices?", "language": "fr"},
    )
    assert response.status_code == 400
    assert "language" in response.json()["detail"].lower()


def test_customer_chat_query_rejects_invalid_session_id(customer_client: TestClient):
    response = customer_client.post(
        "/customer/chat/query",
        json={
            "question": "Hello",
            "language": "en",
            "session_id": "not-a-uuid",
        },
    )
    assert response.status_code == 400
    assert "session_id" in response.json()["detail"].lower()


def test_customer_chat_rate_limit_by_ip(
    customer_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr("customer_chat.routes.ensure_repo_root_on_path", lambda: None)
    monkeypatch.setattr(
        "customer_chat.routes.invoke_customer_agent",
        lambda *_a, **_k: {"answer": "ok", "route": "casual", "trace_events": []},
    )

    import config

    monkeypatch.setattr(config, "CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN", 2)
    reset_customer_chat_rate_limits_for_tests()

    for _ in range(2):
        assert (
            customer_client.post(
                "/customer/chat/query",
                json={"question": "Hi", "language": "en"},
            ).status_code
            == 200
        )

    blocked = customer_client.post(
        "/customer/chat/query",
        json={"question": "Hi again", "language": "en"},
    )
    assert blocked.status_code == 429


def test_customer_chat_rate_limit_by_session(
    customer_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr("customer_chat.routes.ensure_repo_root_on_path", lambda: None)
    monkeypatch.setattr(
        "customer_chat.routes.invoke_customer_agent",
        lambda *_a, **_k: {"answer": "ok", "route": "casual", "trace_events": []},
    )

    import config

    monkeypatch.setattr(config, "CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN", 100)
    monkeypatch.setattr(config, "CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN", 2)
    reset_customer_chat_rate_limits_for_tests()

    session_id = str(uuid.uuid4())
    payload = {"question": "Hi", "language": "en", "session_id": session_id}

    for _ in range(2):
        assert customer_client.post("/customer/chat/query", json=payload).status_code == 200

    assert customer_client.post("/customer/chat/query", json=payload).status_code == 429


def test_customer_chat_guardrail_block_returns_200(
    customer_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    from customer_chat.guardrails.messages import STAFF_TOPIC_REFUSAL

    monkeypatch.setattr("customer_chat.routes.ensure_repo_root_on_path", lambda: None)
    monkeypatch.setattr(
        "customer_chat.routes.invoke_customer_agent",
        lambda *_a, **_k: {
            "answer": STAFF_TOPIC_REFUSAL["en"],
            "route": "guard_block",
            "trace_events": [{"node": "guard_block"}],
        },
    )

    response = customer_client.post(
        "/customer/chat/query",
        json={"question": "What is the waste protocol?", "language": "en"},
    )
    assert response.status_code == 200
    assert "website assistant" in response.json()["answer"].lower()


def test_customer_chat_query_returns_502_when_graph_fails(
    customer_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr("customer_chat.routes.ensure_repo_root_on_path", lambda: None)

    def _boom(*_a, **_k):
        raise RuntimeError("qdrant down")

    monkeypatch.setattr("customer_chat.routes.invoke_customer_agent", _boom)

    response = customer_client.post(
        "/customer/chat/query",
        json={"question": "Hours?", "language": "en"},
    )
    assert response.status_code == 502
