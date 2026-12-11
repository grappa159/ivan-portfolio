# Russia AI Lead Generation

Локальная модульная система поиска организаций через OpenStreetMap/Overpass,
анализа сайтов и сохранения лидов в SQLite.

## Запуск

Интерфейс администратора:

```powershell
.\\.venv\\Scripts\\python.exe -m streamlit run app/dashboard.py
```

Поиск из командной строки:

```powershell
.\\.venv\\Scripts\\python.exe cli.py --city "Москва" --niche "автосервис" --region "Москва" --radius 20
```

FastAPI:

```powershell
.\\.venv\\Scripts\\python.exe -m uvicorn app.api:app --reload
```

Документация API: `http://127.0.0.1:8000/docs`

## Источники

- OpenStreetMap и публичные сервисы Overpass/Nominatim.
- Анализ только публично доступных сайтов.
- При использовании публичных OSM-сервисов соблюдаются разумная частота запросов
  и ограничение размеров выборок.
