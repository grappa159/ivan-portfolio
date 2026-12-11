import asyncio
import json
import subprocess
import tempfile
from datetime import UTC, datetime
from pathlib import Path
from urllib.parse import urlparse

import dns.resolver
import httpx
from bs4 import BeautifulSoup
from playwright.async_api import Error as PlaywrightError
from playwright.async_api import async_playwright

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def normalize_url(raw: str | None) -> str | None:
    if not raw:
        return None
    raw = raw.strip()
    if not raw.startswith(("http://", "https://")):
        raw = "https://" + raw
    parsed = urlparse(raw)
    return parsed.scheme + "://" + parsed.netloc


def dns_exists(host: str) -> bool:
    try:
        dns.resolver.resolve(host, "A")
        return True
    except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.resolver.Timeout):
        try:
            dns.resolver.resolve(host, "AAAA")
            return True
        except (dns.resolver.NXDOMAIN, dns.resolver.NoAnswer, dns.resolver.Timeout):
            return False


async def analyze_site(lead: dict) -> dict:
    result = dict(lead)
    url = normalize_url(result.get("website"))
    result["website"] = url
    if not url:
        result.update(
            checked_at=datetime.now(UTC).replace(tzinfo=None),
            http_status=None,
            has_title=0,
            has_description=0,
            has_h1=0,
            has_mobile_viewport=0,
            https=0,
            mobile_overflow=None,
            lighthouse_seo=None,
            lighthouse_performance=None,
        )
        return result

    parsed = urlparse(url)
    result["https"] = 1 if parsed.scheme == "https" else 0

    try:
        async with httpx.AsyncClient(
            timeout=20,
            follow_redirects=True,
            headers={"User-Agent": "Mozilla/5.0 (compatible; RussiaLeadGenerator/1.0)"},
        ) as client:
            response = await client.get(url)
            result["http_status"] = response.status_code
            soup = BeautifulSoup(response.text, "html.parser")
            title = soup.find("title")
            description = soup.find("meta", attrs={"name": "description"})
            h1 = soup.find("h1")
            viewport = soup.find("meta", attrs={"name": "viewport"})
            result["seo_title"] = title.get_text(" ", strip=True)[:500] if title else None
            result["seo_description"] = (
                description.get("content", "")[:1000] if description else None
            )
            result["has_title"] = int(bool(title and title.get_text(strip=True)))
            result["has_description"] = int(bool(description and description.get("content")))
            result["has_h1"] = int(bool(h1 and h1.get_text(strip=True)))
            result["has_mobile_viewport"] = int(viewport is not None)
    except httpx.HTTPError:
        result.update(
            http_status=None,
            has_title=0,
            has_description=0,
            has_h1=0,
            has_mobile_viewport=0,
        )

    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page(viewport={"width": 390, "height": 844})
            await page.goto(url, wait_until="domcontentloaded", timeout=25000)
            overflow = await page.evaluate(
                "document.documentElement.scrollWidth > document.documentElement.clientWidth"
            )
            result["mobile_overflow"] = int(bool(overflow))
            await browser.close()
    except PlaywrightError:
        result["mobile_overflow"] = None

    result["lighthouse_seo"] = None
    result["lighthouse_performance"] = None
    lighthouse_bin = PROJECT_ROOT / "node_modules" / ".bin" / "lighthouse.cmd"
    if lighthouse_bin.exists():
        report_path = Path(tempfile.gettempdir()) / f"leadgen_lighthouse_{id(result)}.json"
        try:
            completed = await asyncio.to_thread(
                subprocess.run,
                [
                    str(lighthouse_bin),
                    url,
                    "--chrome-flags=--headless --no-sandbox",
                    "--only-categories=performance,seo",
                    "--output=json",
                    f"--output-path={report_path}",
                    "--quiet",
                ],
                capture_output=True,
                check=False,
                text=True,
                timeout=90,
                cwd=str(PROJECT_ROOT),
            )
            if completed.returncode == 0:
                report = json.loads(report_path.read_text(encoding="utf-8"))
                result["lighthouse_performance"] = round(
                    report["categories"]["performance"]["score"] * 100
                )
                result["lighthouse_seo"] = round(
                    report["categories"]["seo"]["score"] * 100
                )
        except (subprocess.SubprocessError, json.JSONDecodeError, KeyError, OSError):
            pass
        finally:
            report_path.unlink(missing_ok=True)

    result["checked_at"] = datetime.now(UTC).replace(tzinfo=None)
    return result
