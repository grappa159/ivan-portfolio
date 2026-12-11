import pandas as pd
import streamlit as st

from app.db import get_session, init_db
from app.models import Lead
from app.services.export import export_leads

init_db()
st.set_page_config(page_title="AI Lead Generation", layout="wide")
st.title("AI Lead Generation — Россия")

with get_session() as session:
    leads = session.query(Lead).order_by(Lead.score.desc()).all()

if not leads:
    st.info("Лиды ещё не собраны. Запустите поиск через CLI или API.")
else:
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
        }
        for lead in leads
    ]
    frame = pd.DataFrame(rows)
    left, center, right = st.columns(3)
    left.metric("Всего лидов", len(frame))
    center.metric("Со сайтами", int(frame["Сайт"].notna().sum()))
    right.metric("Средняя оценка", round(frame["Оценка"].mean(), 1))

    city_filter = st.text_input("Фильтр по городу")
    score_filter = st.slider("Минимальная оценка", 0, 100, 0)
    filtered = frame[
        (frame["Оценка"] >= score_filter)
        & (frame["Город"].fillna("").str.contains(city_filter, case=False, regex=False))
    ]
    st.dataframe(filtered, use_container_width=True)
    if st.button("Экспортировать CSV и Excel"):
        csv_path, xlsx_path = export_leads(
            [lead for lead in leads if lead.score >= score_filter],
            "dashboard_leads",
        )
        st.success(f"Экспорт создан: {csv_path.name}, {xlsx_path.name}")
