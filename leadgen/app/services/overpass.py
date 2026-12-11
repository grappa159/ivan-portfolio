import asyncio
import re

import httpx

OVERPASS_ENDPOINTS = (
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
)
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

DEFAULT_TAGS = (
    'shop',
    'amenity',
    'office',
    'craft',
    'healthcare',
)

NICHE_TAGS = {
    "кафе": ("amenity", "cafe"),
    "кофе": ("amenity", "cafe"),
    "ресторан": ("amenity", "restaurant"),
    "автосервис": ("shop", "car_repair"),
    "авторемонт": ("shop", "car_repair"),
    "стоматолог": ("amenity", "dentist"),
    "аптека": ("amenity", "pharmacy"),
    "магазин": ("shop", None),
    "салон красоты": ("shop", "beauty"),
    "парикмахер": ("shop", "hairdresser"),
    "гостиница": ("tourism", "hotel"),
    "отель": ("tourism", "hotel"),
}


def normalize_niche(niche: str) -> str:
    return re.sub(r"\s+", " ", niche.strip())


async def geocode_place(client: httpx.AsyncClient, place: str) -> dict | None:
    response = await client.get(
        NOMINATIM_URL,
        params={"q": place, "format": "json", "limit": 1, "accept-language": "ru"},
        headers={"User-Agent": "RussiaLeadGenerator/1.0 (local research tool)"},
    )
    response.raise_for_status()
    items = response.json()
    return items[0] if items else None


def build_query(niche: str, lat: float, lon: float, radius_m: int) -> str:
    safe_niche = normalize_niche(niche).lower()
    safe_niche = re.escape(safe_niche)
    filters = [
        f'nwr["name"~"{safe_niche}",i](around:{radius_m},{lat},{lon});',
        f'nwr["name:ru"~"{safe_niche}",i](around:{radius_m},{lat},{lon});',
    ]
    for phrase, (tag, value) in NICHE_TAGS.items():
        if phrase in safe_niche:
            if value:
                filters.append(
                    f'nwr["{tag}"="{value}"](around:{radius_m},{lat},{lon});'
                )
            else:
                filters.append(f'nwr["{tag}"](around:{radius_m},{lat},{lon});')
            break
    for tag in DEFAULT_TAGS:
        filters.append(
            f'nwr["{tag}"~"{safe_niche}",i](around:{radius_m},{lat},{lon});'
        )
    return f"""[out:json][timeout:120];
(
  {chr(10).join("  " + item for item in filters)}
);
out center tags;"""


async def search_overpass(
    city: str,
    niche: str,
    region: str = "",
    radius_km: int = 15,
) -> list[dict]:
    place = ", ".join(value for value in (city, region, "Россия") if value)
    async with httpx.AsyncClient(timeout=150, follow_redirects=True) as client:
        await asyncio.sleep(1)
        geocode = await geocode_place(client, place)
        if not geocode:
            raise ValueError(f"Не удалось определить координаты для: {place}")
        lat = float(geocode["lat"])
        lon = float(geocode["lon"])
        query = build_query(niche, lat, lon, radius_km * 1000)

        for endpoint in OVERPASS_ENDPOINTS:
            for attempt in range(3):
                try:
                    await asyncio.sleep(attempt * 2)
                    response = await client.post(endpoint, data={"data": query})
                    response.raise_for_status()
                    payload = response.json()
                    if "elements" not in payload:
                        raise ValueError(payload.get("remark") or payload)
                    return [
                        parse_element(element, city, region)
                        for element in payload.get("elements", [])
                        if element.get("tags", {}).get("name")
                    ]
                except (httpx.HTTPError, ValueError):
                    pass
        await asyncio.sleep(1)
        fallback = await client.get(
            NOMINATIM_URL,
            params={
                "q": ", ".join(value for value in (niche, city, region, "Россия") if value),
                "format": "jsonv2",
                "addressdetails": 1,
                "extratags": 1,
                "namedetails": 1,
                "limit": 50,
                "accept-language": "ru",
            },
            headers={"User-Agent": "RussiaLeadGenerator/1.0 (local research tool)"},
        )
        fallback.raise_for_status()
        items = fallback.json()
        if not items:
            return []
        return [
            parse_nominatim(item, city, region)
            for item in items
            if item.get("display_name")
        ]


def parse_nominatim(item: dict, city: str, region: str) -> dict:
    address = item.get("address") or {}
    extra = item.get("extratags") or {}
    namedetails = item.get("namedetails") or {}
    name = (
        namedetails.get("name:ru")
        or namedetails.get("name")
        or item.get("name")
        or item.get("display_name", "").split(",")[0]
    )
    return {
        "name": name,
        "category": item.get("type"),
        "region": region or address.get("state"),
        "city": city,
        "address": item.get("display_name"),
        "phone": extra.get("phone") or extra.get("contact:phone"),
        "email": extra.get("email") or extra.get("contact:email"),
        "website": extra.get("website") or extra.get("contact:website"),
        "lat": float(item["lat"]) if item.get("lat") else None,
        "lon": float(item["lon"]) if item.get("lon") else None,
        "source": "nominatim",
        "source_id": f"{item.get('osm_type')}/{item.get('osm_id')}",
    }


def parse_element(element: dict, city: str, region: str) -> dict:
    tags = element.get("tags", {})
    lat = element.get("lat")
    lon = element.get("lon")
    center = element.get("center") or {}
    return {
        "name": tags.get("name") or tags.get("name:ru") or "Без названия",
        "category": next(
            (
                tags.get(key)
                for key in ("amenity", "shop", "office", "craft", "healthcare")
                if tags.get(key)
            ),
            None,
        ),
        "region": region or None,
        "city": city,
        "address": ", ".join(
            value
            for value in (
                tags.get("addr:postcode"),
                tags.get("addr:city"),
                tags.get("addr:street"),
                tags.get("addr:housenumber"),
            )
            if value
        ) or None,
        "phone": tags.get("phone") or tags.get("contact:phone"),
        "email": tags.get("email") or tags.get("contact:email"),
        "website": tags.get("website") or tags.get("contact:website"),
        "lat": lat if lat is not None else center.get("lat"),
        "lon": lon if lon is not None else center.get("lon"),
        "source": "overpass",
        "source_id": f"{element['type']}/{element['id']}",
    }
