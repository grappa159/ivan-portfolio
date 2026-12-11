from app.models import Lead
from app.services.export import export_leads


def test_export_creates_csv_and_xlsx():
    lead = Lead(
        name="Тест",
        source="overpass",
        source_id="node/1",
        score=50,
    )
    csv_path, xlsx_path = export_leads([lead], "pytest_export")
    assert csv_path.exists()
    assert xlsx_path.exists()
