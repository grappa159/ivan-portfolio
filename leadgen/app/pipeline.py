import asyncio
import logging

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.db import get_session, init_db
from app.models import Lead
from app.services.overpass import search_overpass
from app.services.scoring import calculate_score
from app.services.website import analyze_site

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("leadgen")


def normalize_identity(name: str, address: str | None) -> str:
    base = " ".join((name or "").lower().split())
    address_text = " ".join((address or "").lower().split())
    return f"{base}|{address_text}"


async def run_search(
    city: str,
    niche: str,
    region: str = "",
    radius_km: int = 15,
) -> list[Lead]:
    init_db()
    raw_leads = await search_overpass(city, niche, region, radius_km)
    logger.info("Overpass returned %d organizations", len(raw_leads))
    saved: list[Lead] = []

    semaphore = asyncio.Semaphore(3)

    async def analyze(raw: dict) -> dict:
        async with semaphore:
            return await analyze_site(raw)

    analyzed = await asyncio.gather(*(analyze(raw) for raw in raw_leads))
    with get_session() as session:
        identities = {
            normalize_identity(lead.name, lead.address)
            for lead in session.scalars(select(Lead))
        }
        for data in analyzed:
            identity = normalize_identity(data["name"], data.get("address"))
            if identity in identities:
                continue
            existing = session.scalar(
                select(Lead).where(
                    Lead.source == data["source"],
                    Lead.source_id == data["source_id"],
                )
            )
            if existing:
                saved.append(existing)
                continue
            score, problems = calculate_score(data)
            lead = Lead(
                **{key: value for key, value in data.items() if hasattr(Lead, key)},
                score=score,
                problems="\n".join(problems),
                checked_at=data.get("checked_at"),
            )
            try:
                session.add(lead)
                session.commit()
                session.refresh(lead)
                saved.append(lead)
                identities.add(identity)
            except IntegrityError:
                session.rollback()
                logger.info("Duplicate skipped: %s", data["name"])
    return saved
