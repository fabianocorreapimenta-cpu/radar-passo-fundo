import copy
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parents[1]))
from validate_snapshot import validate_snapshot

FIXTURE = Path(__file__).parents[1] / "fixtures" / "valid_snapshot.json"


class ValidateSnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.valid = json.loads(FIXTURE.read_text(encoding="utf-8"))

    def test_valid_fixture_passes(self):
        errors, counts = validate_snapshot(copy.deepcopy(self.valid))
        self.assertEqual(errors, [])
        self.assertEqual(counts, {
            "members": 1, "sessions": 1, "items": 1,
            "attendances": 1, "votes": 1,
        })

    def test_duplicate_item_external_id_is_rejected(self):
        data = copy.deepcopy(self.valid)
        data["items"].append(copy.deepcopy(data["items"][0]))
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("external_id duplicado" in error for error in errors))

    def test_unknown_author_reference_is_rejected(self):
        data = copy.deepcopy(self.valid)
        data["items"][0]["author_ids"] = ["not-in-members"]
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("parlamentar inexistente" in error for error in errors))

    def test_attendance_on_non_counting_session_is_rejected(self):
        data = copy.deepcopy(self.valid)
        data["sessions"][0]["counts_attendance"] = False
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("não contabiliza frequência" in error for error in errors))

    def test_untrusted_http_official_link_is_rejected(self):
        data = copy.deepcopy(self.valid)
        data["items"][0]["official_url"] = "http://cmpf.cittatec.com.br/portal-legislativo/"
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("URL HTTPS oficial inválida" in error for error in errors))

    def test_unknown_status_is_not_silently_mapped(self):
        data = copy.deepcopy(self.valid)
        data["items"][0]["status"] = "maybe-approved"
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("classificação canônica desconhecida" in error for error in errors))

    def test_attendance_pair_cannot_be_duplicated(self):
        data = copy.deepcopy(self.valid)
        data["attendances"].append(copy.deepcopy(data["attendances"][0]))
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("parlamentar duplicado" in error for error in errors))

    def test_malformed_author_reference_does_not_crash(self):
        data = copy.deepcopy(self.valid)
        data["items"][0]["author_ids"] = [{"unexpected": "object"}]
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("IDs devem ser textos" in error for error in errors))

    def test_malformed_attendance_reference_does_not_crash(self):
        data = copy.deepcopy(self.valid)
        data["attendances"][0]["session_external_id"] = {"unexpected": "object"}
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("ID inválido" in error for error in errors))

    def test_unhashable_status_values_do_not_crash(self):
        data = copy.deepcopy(self.valid)
        data["items"][0]["status"] = {"unknown": "status"}
        data["attendances"][0]["status"] = ["present"]
        data["votes"][0]["choice"] = {"yes": True}
        errors, _ = validate_snapshot(data)
        self.assertTrue(any("classificação canônica desconhecida" in error for error in errors))
        self.assertTrue(any("estado não reconhecido" in error for error in errors))
        self.assertTrue(any("voto não reconhecido" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
