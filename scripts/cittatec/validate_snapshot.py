#!/usr/bin/env python3
"""Validate a normalized Cittatec snapshot without accessing the network or database.

The adapter that maps the real Cittatec OpenAPI response to this contract must
be written only after the Chamber confirms the authorized endpoint/auth schema.
This validator never writes to Supabase and never publishes records.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import date, datetime
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

ITEM_STATUSES = {
    "unknown", "in_progress", "approved", "rejected", "withdrawn",
    "on_agenda", "suspended", "returned_for_review",
}
ATTENDANCE_STATUSES = {
    "present", "absent", "justified_absence", "not_applicable", "unknown",
}
VOTE_CHOICES = {
    "yes", "no", "abstain", "absent", "obstruction", "not_recorded",
}
OFFICIAL_HOSTS = {
    "cmpf.cittatec.com.br",
    "camarapf.rs.gov.br",
    "www.camarapf.rs.gov.br",
}


def _is_nonempty_string(value: Any) -> bool:
    return isinstance(value, str) and bool(value.strip())


def _valid_date(value: Any) -> bool:
    if not _is_nonempty_string(value):
        return False
    try:
        date.fromisoformat(value)
        return True
    except ValueError:
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
            return parsed.tzinfo is not None
        except ValueError:
            return False


def _valid_official_url(value: Any) -> bool:
    if not _is_nonempty_string(value):
        return False
    parsed = urlparse(value)
    return (
        parsed.scheme == "https"
        and parsed.hostname in OFFICIAL_HOSTS
        and parsed.username is None
        and parsed.password is None
    )


def _records(payload: dict[str, Any], key: str, errors: list[str]) -> list[dict[str, Any]]:
    value = payload.get(key)
    if not isinstance(value, list):
        errors.append(f"{key}: deve ser uma lista.")
        return []
    for index, record in enumerate(value):
        if not isinstance(record, dict):
            errors.append(f"{key}[{index}]: deve ser um objeto.")
    return [record for record in value if isinstance(record, dict)]


def _unique_index(records: list[dict[str, Any]], collection: str, errors: list[str]) -> dict[str, dict[str, Any]]:
    index: dict[str, dict[str, Any]] = {}
    for position, record in enumerate(records):
        external_id = record.get("external_id")
        if not _is_nonempty_string(external_id):
            errors.append(f"{collection}[{position}]: external_id ausente.")
            continue
        external_id = external_id.strip()
        if external_id in index:
            errors.append(f"{collection}: external_id duplicado ({external_id}).")
        else:
            index[external_id] = record
    return index


def validate_snapshot(payload: Any) -> tuple[list[str], dict[str, int]]:
    errors: list[str] = []
    if not isinstance(payload, dict):
        return ["raiz: esperado um objeto JSON."], {}

    metadata = payload.get("metadata")
    if not isinstance(metadata, dict):
        errors.append("metadata: objeto obrigatório.")
        metadata = {}
    if metadata.get("provider") != "Cittatec":
        errors.append("metadata.provider: deve ser 'Cittatec'.")
    if not _valid_date(metadata.get("collected_at")):
        errors.append("metadata.collected_at: data/hora ISO 8601 inválida ou sem fuso.")

    members = _records(payload, "members", errors)
    sessions = _records(payload, "sessions", errors)
    items = _records(payload, "items", errors)
    attendances = _records(payload, "attendances", errors)
    votes = _records(payload, "votes", errors)

    member_index = _unique_index(members, "members", errors)
    session_index = _unique_index(sessions, "sessions", errors)
    item_index = _unique_index(items, "items", errors)
    _unique_index(votes, "votes", errors)

    for i, member in enumerate(members):
        if not _is_nonempty_string(member.get("name")):
            errors.append(f"members[{i}].name: obrigatório.")

    for i, session in enumerate(sessions):
        if not _is_nonempty_string(session.get("session_type")):
            errors.append(f"sessions[{i}].session_type: obrigatório.")
        if not _valid_date(session.get("held_at")):
            errors.append(f"sessions[{i}].held_at: data inválida.")
        if not isinstance(session.get("counts_attendance"), bool):
            errors.append(f"sessions[{i}].counts_attendance: deve ser booleano.")
        if not _valid_official_url(session.get("official_url")):
            errors.append(f"sessions[{i}].official_url: URL HTTPS oficial inválida.")

    for i, item in enumerate(items):
        for field in ("official_number", "item_type", "title"):
            if not _is_nonempty_string(item.get(field)):
                errors.append(f"items[{i}].{field}: obrigatório.")
        if item.get("protocol_date") is not None and not _valid_date(item["protocol_date"]):
            errors.append(f"items[{i}].protocol_date: data inválida.")
        status = item.get("status")
        if status is not None and (not isinstance(status, str) or status not in ITEM_STATUSES):
            errors.append(f"items[{i}].status: classificação canônica desconhecida ({status}).")
        if not _valid_official_url(item.get("official_url")):
            errors.append(f"items[{i}].official_url: URL HTTPS oficial inválida.")
        authors = item.get("author_ids")
        if not isinstance(authors, list):
            errors.append(f"items[{i}].author_ids: deve ser uma lista.")
        else:
            valid_authors = [value.strip() for value in authors if _is_nonempty_string(value)]
            if len(valid_authors) != len(authors):
                errors.append(f"items[{i}].author_ids: todos os IDs devem ser textos não vazios.")
            if len(valid_authors) != len(set(valid_authors)):
                errors.append(f"items[{i}].author_ids: autores repetidos.")
            for author_id in valid_authors:
                if author_id not in member_index:
                    errors.append(f"items[{i}].author_ids: parlamentar inexistente ({author_id}).")

    attendance_pairs: set[tuple[str, str]] = set()
    for i, attendance in enumerate(attendances):
        session_id = attendance.get("session_external_id")
        member_id = attendance.get("member_external_id")
        session_exists = _is_nonempty_string(session_id) and session_id in session_index
        member_exists = _is_nonempty_string(member_id) and member_id in member_index
        if not session_exists:
            errors.append(f"attendances[{i}]: sessão inexistente ou ID inválido ({session_id}).")
        elif session_index[session_id].get("counts_attendance") is not True:
            errors.append(f"attendances[{i}]: sessão não contabiliza frequência.")
        if not member_exists:
            errors.append(f"attendances[{i}]: parlamentar inexistente ou ID inválido ({member_id}).")
        status = attendance.get("status")
        if not isinstance(status, str) or status not in ATTENDANCE_STATUSES:
            errors.append(f"attendances[{i}].status: estado não reconhecido ({status}).")
        pair = (str(session_id), str(member_id))
        if pair in attendance_pairs:
            errors.append(f"attendances: par sessão/parlamentar duplicado ({pair[0]}, {pair[1]}).")
        attendance_pairs.add(pair)

    for i, vote in enumerate(votes):
        session_id = vote.get("session_external_id")
        item_id = vote.get("item_external_id")
        member_id = vote.get("member_external_id")
        if not (_is_nonempty_string(session_id) and session_id in session_index):
            errors.append(f"votes[{i}]: sessão inexistente ou ID inválido ({session_id}).")
        if not (_is_nonempty_string(item_id) and item_id in item_index):
            errors.append(f"votes[{i}]: matéria inexistente ou ID inválido ({item_id}).")
        if not (_is_nonempty_string(member_id) and member_id in member_index):
            errors.append(f"votes[{i}]: parlamentar inexistente ou ID inválido ({member_id}).")
        choice = vote.get("choice")
        if not isinstance(choice, str) or choice not in VOTE_CHOICES:
            errors.append(f"votes[{i}].choice: voto não reconhecido ({choice}).")
        if vote.get("voted_at") is not None and not _valid_date(vote["voted_at"]):
            errors.append(f"votes[{i}].voted_at: data inválida.")

    counts = {
        "members": len(members),
        "sessions": len(sessions),
        "items": len(items),
        "attendances": len(attendances),
        "votes": len(votes),
    }
    return errors, counts


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path, help="Arquivo JSON no contrato normalizado do Radar.")
    args = parser.parse_args()

    try:
        payload = json.loads(args.snapshot.read_text(encoding="utf-8"))
    except OSError as exc:
        print(f"Não foi possível ler o arquivo: {exc}", file=sys.stderr)
        return 2
    except json.JSONDecodeError as exc:
        print(f"JSON inválido na linha {exc.lineno}, coluna {exc.colno}.", file=sys.stderr)
        return 2

    errors, counts = validate_snapshot(payload)
    if errors:
        print("VALIDAÇÃO REPROVADA")
        for error in errors:
            print(f"- {error}")
        return 1

    print("VALIDAÇÃO APROVADA (somente contrato local; nenhum dado foi publicado)")
    for key, count in counts.items():
        print(f"- {key}: {count}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
