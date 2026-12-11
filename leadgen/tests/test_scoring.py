from app.services.scoring import calculate_score


def test_no_site_scores_as_potential_lead_and_has_problem():
    lead = {"phone": "123", "email": None}
    score, problems = calculate_score(lead)
    assert score >= 0
    assert "Собственный сайт не указан" in problems


def test_score_is_bounded():
    lead = {
        "website": "https://example.com",
        "phone": "123",
        "email": "mail@example.com",
        "http_status": 200,
        "has_mobile_viewport": 1,
        "mobile_overflow": 0,
        "has_title": 1,
        "has_description": 1,
        "has_h1": 1,
        "https": 1,
    }
    score, _ = calculate_score(lead)
    assert 0 <= score <= 100
