#!/usr/bin/env python3
"""Coleta conservadora da composição e de uma lista recente de presentes da Câmara.

O script só grava os arquivos públicos depois de validar integralmente as fontes.
Qualquer falha mantém vereadores.js e presencas.js intactos.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.parse import urljoin
from zoneinfo import ZoneInfo

import requests
from bs4 import BeautifulSoup, Tag

BASE = "https://camarapf.rs.gov.br"
ROSTER_URL = BASE + "/vereador"
MEETINGS_URL = BASE + "/plenaria"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
    "Referer": "https://camarapf.rs.gov.br/"
}
TIMEOUT = 25
MAX_MEETING_PAGES = 20
MAX_ATTENDANCE_AGE_DAYS = 30
MIN_PRESENT = 15
MAX_PRESENT = 22
EXPECTED_TITULARS = 21

PARTIES = {
    "ada cristina munaretto": "NOVO",
    "claudio luiz rufa solda rufa": "Progressistas",
    "diego milani": "PL",
    "douglas pereto": "PSD",
    "edgar gomes mandioca": "PSDB",
    "edson nascimento negao da padaria": "Progressistas",
    "evandro dos santos meireles": "PSDB",
    "eva valeria lorenzato": "PT",
    "felipe manfroi": "PSD",
    "gilberto bellaver": "PSD",
    "gilmar joel fuga junior": "PSB",
    "giordani krug campos ramos gio krug": "PSD",
    "iriel dallacort sachet": "Podemos",
    "joao pedro nunes": "MDB",
    "luis volmar valendorf luizinho": "PSDB",
    "marina bernardes": "PT",
    "nharam vieira de carvalho": "União Brasil",
    "rafael colussi": "União Brasil",
    "regina costa dos santos professora regina": "PDT",
    "renato tiecher tchequinho": "PL",
    "ronaldo rosa": "PSD",
    "rubens astolfi": "PSD",
    "cicero martins": "PSD",
}

SESSION_LINK = re.compile(r"/plenaria/view/\d+")
PROFILE_LINK = re.compile(r"/vereador/view/\d+")

def norm(value: str) -> str:
    value = unicodedata.normalize("NFD", value or "")
    value = "".join(ch for ch in value if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9]+", " ", value.lower())).strip()

def fetch(session: requests.Session, url: str) -> str:
    response = session.get(url, timeout=TIMEOUT)
    response.raise_for_status()
    content_type = response.headers.get("Content-Type", "").lower()
    if "html" not in content_type and "<html" not in response.text[:1000].lower():
        raise RuntimeError(f"Resposta não parece HTML: {url} ({content_type})")
    if len(response.text) < 5000:
        raise RuntimeError(f"Página curta ou incompleta: {url} ({len(response.text)} bytes)")
    return response.text

def heading_state(tag: Tag) -> str | None:
    label = norm(tag.get_text(" ", strip=True))
    if label == "vereadores titulares":
        return "titular"
    if label == "vereadores licenciados":
        return "licenciado"
    return None

def parse_roster(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    members: list[dict] = []
    active_section = None
    for tag in soup.find_all(["h1", "h2", "h3", "h4", "a"]):
        if tag.name in {"h1", "h2", "h3", "h4"}:
            state = heading_state(tag)
            if state:
                active_section = state
            continue
        href = tag.get("href", "")
        if active_section and PROFILE_LINK.search(href):
            name = tag.get_text(" ", strip=True)
            if name:
                members.append({
                    "name": name,
                    "party": PARTIES.get(norm(name), "Partido não identificado"),
                    "status": active_section,
                    "profile": urljoin(BASE, href),
                })
    # Remove duplicatas idênticas de links repetidos sem mascarar homônimos.
    unique = {}
    for member in members:
        key = (norm(member["name"]), member["status"], member["profile"])
        unique[key] = member
    members = list(unique.values())
    titulares = [m for m in members if m["status"] == "titular"]
    licenciados = [m for m in members if m["status"] == "licenciado"]
    if len(titulares) != EXPECTED_TITULARS:
        raise RuntimeError(
            f"Composição inesperada: {len(titulares)} titulares; esperado {EXPECTED_TITULARS}. "
            "Nenhum arquivo será alterado."
        )
    if not licenciados or len(licenciados) > 5:
        raise RuntimeError(f"Quantidade suspeita de licenciados: {len(licenciados)}.")
    if len(members) != len(titulares) + len(licenciados):
        raise RuntimeError("A página de composição não pôde ser separada em titulares e licenciados.")
    names = [norm(m["name"]) for m in members]
    if len(names) != len(set(names)):
        raise RuntimeError("Há nomes duplicados na composição oficial.")
    if any(not m["profile"].startswith(BASE + "/vereador/view/") for m in members):
        raise RuntimeError("Há perfil parlamentar sem URL oficial verificável.")
    return members

def date_in_text(text: str) -> date | None:
    match = re.search(r"Data\s*:\s*(\d{2}/\d{2}/\d{4})", text, re.I)
    if not match:
        match = re.search(r"(\d{2}/\d{2}/\d{4})", text)
    if not match:
        return None
    try:
        return datetime.strptime(match.group(1), "%d/%m/%Y").date()
    except ValueError:
        return None

def parse_meeting_index(html: str) -> list[dict]:
    soup = BeautifulSoup(html, "html.parser")
    meetings = []
    seen = set()
    for anchor in soup.find_all("a", href=True):
        href = anchor["href"]
        if not SESSION_LINK.search(href):
            continue
        url = urljoin(BASE, href)
        if url in seen:
            continue
        title = anchor.get_text(" ", strip=True)
        if not title or len(title) < 8:
            continue
        seen.add(url)
        surrounding = ""
        parent = anchor
        for _ in range(5):
            if not isinstance(parent, Tag) or parent.parent is None:
                break
            surrounding = parent.get_text(" ", strip=True)
            if date_in_text(surrounding):
                break
            parent = parent.parent
        meeting_date = date_in_text(surrounding)
        meetings.append({"title": title, "url": url, "date": meeting_date})
    # Quando o cartão não contém a data, a página individual será consultada.
    if len(meetings) < 5:
        raise RuntimeError(f"Calendário retornou poucos registros: {len(meetings)}.")
    return meetings[:MAX_MEETING_PAGES]

def parse_meeting(html: str, url: str, title_fallback: str) -> dict | None:
    soup = BeautifulSoup(html, "html.parser")
    full_text = soup.get_text(" ", strip=True)
    marker = None
    for text_node in soup.find_all(string=True):
        if norm(str(text_node)) == "vereadores presentes":
            marker = text_node
            break
    if marker is None:
        return None

    names = []
    for anchor in soup.find_all("a", href=True):
        href = anchor["href"]
        if not PROFILE_LINK.search(href):
            continue
        name = anchor.get_text(" ", strip=True)
        if name:
            names.append({"name": name, "profile": urljoin(BASE, href)})
    unique = {}
    for item in names:
        unique[norm(item["name"])] = item
    names = list(unique.values())

    if not (MIN_PRESENT <= len(names) <= MAX_PRESENT):
        raise RuntimeError(
            f"Lista de presentes suspeita em {url}: {len(names)} nomes únicos "
            f"(faixa de validação {MIN_PRESENT}-{MAX_PRESENT})."
        )

    title = title_fallback
    for tag in soup.find_all(["h1", "h2", "h3"]):
        candidate = tag.get_text(" ", strip=True)
        if "reuniao" in norm(candidate) or "sessao" in norm(candidate):
            title = candidate
            break
    meeting_date = date_in_text(full_text)
    if not meeting_date:
        raise RuntimeError(f"Data da reunião não encontrada: {url}")
    return {
        "title": title,
        "date": meeting_date.isoformat(),
        "url": url,
        "presentCount": len(names),
        "present": sorted(names, key=lambda x: norm(x["name"])),
    }

def write_summary(message: str) -> None:
    path = os.environ.get("GITHUB_STEP_SUMMARY")
    if path:
        with open(path, "a", encoding="utf-8") as handle:
            handle.write(message + "\n")

def main() -> int:
    today = datetime.now(ZoneInfo("America/Sao_Paulo")).date()
    session = requests.Session()
    session.headers.update(HEADERS)

    try:
        roster_html = fetch(session, ROSTER_URL)
        members = parse_roster(roster_html)
        titular_count = sum(m["status"] == "titular" for m in members)
        licensed_count = sum(m["status"] == "licenciado" for m in members)

        listing_html = fetch(session, MEETINGS_URL)
        meetings = parse_meeting_index(listing_html)

        candidates = []
        errors = []
        for meeting in meetings:
            try:
                html = fetch(session, meeting["url"])
                parsed = parse_meeting(html, meeting["url"], meeting["title"])
                if parsed:
                    event_date = date.fromisoformat(parsed["date"])
                    # Não considerar a reunião do próprio dia, que pode estar em andamento.
                    if event_date < today:
                        candidates.append(parsed)
                time.sleep(0.2)
            except Exception as exc:
                errors.append(f"{meeting['url']}: {exc}")

        if len(errors) > 3:
            raise RuntimeError(
                f"Falha em {len(errors)} páginas individuais; a coleta está incompleta. "
                + " | ".join(errors[:3])
            )
        if not candidates:
            raise RuntimeError(
                "Nenhuma das reuniões concluídas consultadas publicou uma lista estruturada "
                "de 'vereadores presentes'. A última versão boa será preservada."
            )

        candidates.sort(key=lambda item: item["date"], reverse=True)
        latest = candidates[0]
        latest_date = date.fromisoformat(latest["date"])
        age = (today - latest_date).days
        if age < 0 or age > MAX_ATTENDANCE_AGE_DAYS:
            raise RuntimeError(
                f"A lista oficial mais recente encontrada é de {latest_date:%d/%m/%Y} "
                f"({age} dias). Limite de atualização: {MAX_ATTENDANCE_AGE_DAYS} dias. "
                "A última versão boa será preservada."
            )

        payload = {
            "checkedAt": datetime.now(ZoneInfo("America/Sao_Paulo")).isoformat(timespec="seconds"),
            "sources": {"roster": ROSTER_URL, "meetings": MEETINGS_URL},
            "rosterCounts": {"titulares": titular_count, "licenciados": licensed_count, "total": len(members)},
            "latestMeeting": latest,
            "validatedMeetingsFound": len(candidates),
            "notes": [
                "A lista corresponde aos nomes exibidos pela Câmara na página da reunião.",
                "Não calcula ausência justificada, não justificada ou percentual individual.",
                "A busca percorre os 20 registros mais recentes do calendário oficial.",
            ],
        }

        radar_data = {
            "consultedAt": today.isoformat(),
            "rosterSource": ROSTER_URL,
            "sources": {
                "meetings": MEETINGS_URL,
                "proposals": "https://cmpf.cittatec.com.br/portal-legislativo/"
            },
            "members": members,
        }

        Path("vereadores.js").write_text(
            "window.RADAR_DATA = " + json.dumps(radar_data, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8",
        )
        Path("presencas.js").write_text(
            "window.RADAR_ATTENDANCE = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8",
        )

        summary = (
            "## Coleta da Câmara aprovada ✅\n"
            f"- Verificação: {payload['checkedAt']}\n"
            f"- Composição: {titular_count} titulares e {licensed_count} licenciados.\n"
            f"- Reunião mais recente com lista oficial: {latest['title']} ({datetime.strptime(latest['date'], '%Y-%m-%d').strftime('%d/%m/%Y')}).\n"
            f"- Presentes listados pela Câmara: {latest['presentCount']}.\n"
            f"- Páginas com listas válidas encontradas: {len(candidates)}.\n"
            "- Percentuais individuais não são calculados.\n"
            "- Arquivos liberados para atualização e deploy."
        )
        write_summary(summary)
        print(summary)
        return 0
    except Exception as exc:
        message = f"## Coleta bloqueada 🛑\n- Motivo: {exc}\n- Nenhum arquivo foi alterado; a versão publicada permanece intacta."
        write_summary(message)
        print(message, file=sys.stderr)
        return 2

if __name__ == "__main__":
    raise SystemExit(main())
