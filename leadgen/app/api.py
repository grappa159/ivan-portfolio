from fastapi import FastAPI, HTTPException, Query
from sqlalchemy import select

from app.db import get_session, init_db
from app.models import Lead
from app.pipeline import run_search
from app.services.export import export_leads

app = FastAPI(title="Russia AI Lead Generation", version="1.0")


@app.on_event("startup")
def startup() -> None:
    init_db()


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/search")
async def search(
    city: str,
    niche: str,
    region: str = "",
    radius_km: int = Query(default=15, ge=1, le=100),
) -> dict:
    try:
        leads = await run_search(city, niche, region, radius_km)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    csv_path, xlsx_path = export_leads(leads, f"{city}_{niche}".replace(" ", "_"))
    return {
        "count": len(leads),
        "csv": str(csv_path),
        "xlsx": str(xlsx_path),
    }


@app.get("/leads")
def list_leads(
    city: str | None = None,
    niche: str | None = None,
    min_score: int = Query(default=0, ge=0, le=100),
    limit: int = Query(default=100, ge=1, le=1000),
) -> list[dict]:
    with get_session() as session:
        statement = select(Lead).where(Lead.score >= min_score).limit(limit)
        if city:
            statement = statement.where(Lead.city.ilike(f"%{city}%"))
        if niche:
            statement = statement.where(Lead.category.ilike(f"%{niche}%"))
        return [
            {column.name: getattr(lead, column.name) for column in Lead.__table__.columns}
            for lead in session.scalars(statement)
        ]
