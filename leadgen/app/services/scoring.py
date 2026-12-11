def calculate_score(lead: dict) -> tuple[int, list[str]]:
    score = 20
    problems: list[str] = []

    if lead.get("website"):
        score += 15
    else:
        problems.append("Собственный сайт не указан")
        score += 25

    if not lead.get("phone"):
        problems.append("Не указан номер телефона")
    else:
        score += 8
    if not lead.get("email"):
        problems.append("Не указан email")
    else:
        score += 5

    if lead.get("http_status") and lead["http_status"] >= 400:
        problems.append("Сайт недоступен или возвращает ошибку")
        score -= 15

    if lead.get("has_mobile_viewport") == 0 and lead.get("website"):
        problems.append("Нет явного viewport для мобильных")
        score -= 5
    if lead.get("mobile_overflow") == 1:
        problems.append("Возможен горизонтальный переполнение на мобильном")
        score -= 8
    if lead.get("has_title") == 0 and lead.get("website"):
        problems.append("Не найден title")
        score -= 5
    if lead.get("has_description") == 0 and lead.get("website"):
        problems.append("Не найден meta description")
        score -= 5
    if lead.get("has_h1") == 0 and lead.get("website"):
        problems.append("Не найден H1")
        score -= 3
    if lead.get("https") == 0 and lead.get("website"):
        problems.append("Сайт не использует HTTPS")
        score -= 5
    if lead.get("lighthouse_seo") is not None:
        seo = lead["lighthouse_seo"]
        if seo < 50:
            problems.append("Низкая оценка Lighthouse SEO")
            score += 8
        elif seo < 80:
            score += 4

    return max(0, min(100, score)), problems
