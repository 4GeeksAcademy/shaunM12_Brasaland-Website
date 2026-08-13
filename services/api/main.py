from __future__ import annotations

import io
from contextlib import asynccontextmanager

import pandas as pd
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from auth.dependencies import get_current_user, require_admin
from auth.routes import router as auth_router
import config
from database import get_db, get_engine, get_suppliers_table
from incident_analyzer import analyze_from_bytes_with_records, build_results_rows
from incident_analyzer.store import get_result, get_valid_records, save_result
from incidents.import_analysis import import_valid_records
from incidents.routes import router as incidents_router
from inventory.routes import router as inventory_router
from seeds.inventory import ensure_inventory_schema, seed_inventory_if_empty
from suppliers.routes import router as suppliers_router
from suppliers.repository import seed_suppliers
from telemetry.routes import router as telemetry_router
from telemetry.models import ensure_telemetry_schema
from reporting.routes import router as reporting_router
from reporting.models import ensure_reporting_schema
from job_runner.models import ensure_job_runs_schema
from task_dead_letters.models import ensure_task_dead_letters_schema
from users.routes import router as users_router
from tasks.routes import router as tasks_router
from knowledge.routes import router as knowledge_router
from agent.routes import router as agent_router
from agent.chat_routes import router as agent_chat_router
from customer_chat.routes import router as customer_chat_router
from customer_chat.guardrails_routes import router as customer_guardrails_router
from rfp.routes import router as rfp_router
from rfp.models import ensure_rfp_schema
from agent.chat_models import ensure_agent_chat_schema
from registrations.routes import router as registrations_router
from registrations.models import ensure_registrations_schema
from sqlmodel import SQLModel, Session

import inventory.models  # noqa: F401 — register ORM tables with SQLModel metadata
import incidents.models  # noqa: F401 — register ORM tables with SQLModel metadata
import rfp.models  # noqa: F401 — register RFP ORM tables (context-27)
import agent.chat_models  # noqa: F401 — register agent chat ORM tables (M10-P2)
import telemetry.models  # noqa: F401 — register telemetry ORM tables
import reporting.models  # noqa: F401 — register reporting ORM tables
import job_runner.models  # noqa: F401 — register job_runs ORM table
import task_dead_letters.models  # noqa: F401 — register task_dead_letters ORM table
import registrations.models  # noqa: F401 — register Brasa Points registration ORM table


@asynccontextmanager
async def lifespan(_: FastAPI):
    if not get_suppliers_table().all():
        seed_suppliers()
    if config.DATABASE_URL:
        with Session(get_engine()) as session:
            ensure_reporting_schema(session)
            ensure_job_runs_schema(session)
            ensure_task_dead_letters_schema(session)
            ensure_rfp_schema(session)
            ensure_agent_chat_schema(session)
            ensure_registrations_schema(session)
        SQLModel.metadata.create_all(get_engine())
        with Session(get_engine()) as session:
            ensure_telemetry_schema(session)
            ensure_inventory_schema(session)
            ensure_reporting_schema(session)
            ensure_job_runs_schema(session)
            ensure_task_dead_letters_schema(session)
            ensure_rfp_schema(session)
            ensure_agent_chat_schema(session)
            ensure_registrations_schema(session)
        seed_inventory_if_empty()
    yield


app = FastAPI(
    title="Brasaland API",
    version="1.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_protected = [Depends(get_current_user)]

# Domain routers use bare FastAPI prefixes. The backoffice exposes browser-facing
# `/api/*` paths through Next.js rewrites so UI and API routes never collide.
app.include_router(auth_router, prefix="/auth")
app.include_router(users_router, prefix="/users")
app.include_router(suppliers_router, prefix="/suppliers", dependencies=_protected)
app.include_router(inventory_router, prefix="/inventory")
app.include_router(incidents_router, prefix="/incidents", dependencies=_protected)
app.include_router(telemetry_router, prefix="/telemetry")
app.include_router(reporting_router, prefix="/reporting", dependencies=_protected)
app.include_router(tasks_router, prefix="/tasks", dependencies=_protected)
app.include_router(knowledge_router, prefix="/knowledge", dependencies=_protected)
app.include_router(agent_router, prefix="/agent", dependencies=_protected)
# WebSocket chat (M10-P2-T11): query-token auth in chat_routes — not OAuth2 bearer _protected.
app.include_router(agent_chat_router, prefix="/agent")
app.include_router(customer_chat_router, prefix="/customer/chat")
app.include_router(
    customer_guardrails_router,
    prefix="/customer/guardrails",
    dependencies=[Depends(require_admin)],
)
app.include_router(rfp_router, prefix="/rfp", dependencies=_protected)
# POST is public; GET uses route-level JWT (context-31 D20).
app.include_router(registrations_router, prefix="/registrations")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/incidents/analyze", dependencies=_protected)
async def analyze_incidents(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Incorrect format: upload must be a .csv file",
        )

    payload = await file.read()
    if not payload.strip():
        raise HTTPException(
            status_code=400, detail="Empty file: the CSV has no content."
        )

    try:
        result, valid_records = analyze_from_bytes_with_records(
            payload, source_path=file.filename
        )
    except ValueError as exc:
        # `analyze_from_bytes` raises only curated, user-safe messages (the raw
        # parser error is logged inside the analyzer, never surfaced here).
        if "empty" in str(exc).lower():
            raise HTTPException(
                status_code=400, detail="Empty file: the CSV has no content."
            ) from exc
        raise HTTPException(
            status_code=400,
            detail="Incorrect format: the file could not be read as a valid CSV.",
        ) from exc

    save_result(result, valid_records)
    return result


@app.post("/incidents/analyze/import", dependencies=_protected)
def import_analyzed_incidents(
    session: Session = Depends(get_db),
) -> dict[str, int | str]:
    """Promote the last analysis valid rows into Incident Command (idempotent)."""
    result = get_result()
    records = get_valid_records()
    if result is None:
        raise HTTPException(
            status_code=404,
            detail="No analysis available. Upload and analyze a CSV file first.",
        )
    if result.get("schemaError"):
        raise HTTPException(
            status_code=400,
            detail="Cannot import: the last upload failed schema validation.",
        )
    if not records:
        raise HTTPException(
            status_code=400,
            detail="No valid rows to import from the last analysis.",
        )

    try:
        stats = import_valid_records(session, records)
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Unexpected server error while importing incidents.",
        ) from None

    return {
        "inserted": stats.inserted,
        "skipped_duplicates": stats.skipped_duplicates,
        "failed": stats.failed,
        "sourcePath": result.get("sourcePath") or "",
    }


@app.get("/incidents/results/export", dependencies=_protected)
def export_results() -> StreamingResponse:
    result = get_result()
    if result is None:
        raise HTTPException(
            status_code=404,
            detail="No analysis available. Upload a CSV file first.",
        )

    rows = build_results_rows(result)
    csv_buffer = io.StringIO()
    pd.DataFrame(rows).to_csv(csv_buffer, index=False)
    csv_buffer.seek(0)

    return StreamingResponse(
        iter([csv_buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="results.csv"'},
    )
