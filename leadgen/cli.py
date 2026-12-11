import argparse
import asyncio

from app.pipeline import run_search
from app.services.export import export_leads


def main() -> None:
    parser = argparse.ArgumentParser(description="Поиск реальных организаций через OSM/Overpass")
    parser.add_argument("--city", required=True)
    parser.add_argument("--niche", required=True)
    parser.add_argument("--region", default="")
    parser.add_argument("--radius", type=int, default=15)
    args = parser.parse_args()

    leads = asyncio.run(run_search(args.city, args.niche, args.region, args.radius))
    csv_path, xlsx_path = export_leads(
        leads,
        f"{args.city}_{args.niche}".replace(" ", "_"),
    )
    print(f"Найдено лидов: {len(leads)}")
    print(f"CSV: {csv_path}")
    print(f"Excel: {xlsx_path}")


if __name__ == "__main__":
    main()
