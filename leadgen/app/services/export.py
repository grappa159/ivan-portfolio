from pathlib import Path

import pandas as pd

from app.models import Lead

EXPORT_DIR = Path(__file__).resolve().parent.parent.parent / "exports"
EXPORT_DIR.mkdir(parents=True, exist_ok=True)


def export_leads(leads: list[Lead], base_name: str = "leads") -> tuple[Path, Path]:
    rows = [
        {
            "Название": lead.name,
            "Категория": lead.category,
            "Регион": lead.region,
            "Город": lead.city,
            "Адрес": lead.address,
            "Телефон": lead.phone,
            "Email": lead.email,
            "Сайт": lead.website,
            "Оценка": lead.score,
            "Проблемы": lead.problems,
            "HTTP": lead.http_status,
            "HTTPS": bool(lead.https),
            "Мобильный viewport": bool(lead.has_mobile_viewport),
            "Переполнение на мобильном": lead.mobile_overflow,
            "Title": lead.seo_title,
            "Description": lead.seo_description,
            "Lighthouse SEO": lead.lighthouse_seo,
            "Lighthouse Performance": lead.lighthouse_performance,
            "Источник": lead.source,
            "Source ID": lead.source_id,
        }
        for lead in leads
    ]
    frame = pd.DataFrame(rows)
    csv_path = EXPORT_DIR / f"{base_name}.csv"
    xlsx_path = EXPORT_DIR / f"{base_name}.xlsx"
    frame.to_csv(csv_path, index=False, encoding="utf-8-sig")
    frame.to_excel(xlsx_path, index=False)
    return csv_path, xlsx_path
