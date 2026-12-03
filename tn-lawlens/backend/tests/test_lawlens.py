import unittest
from fastapi.testclient import TestClient

from app.main import app, index
from app.models import AnalyzeRequest, FactChangeRequest, MootTurnRequest


class TestTNLawLens(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_corpus_minimums_and_urls(self):
        self.assertGreaterEqual(len(index.statutes), 20, "Must have >= 20 known provisions")
        self.assertGreaterEqual(len(index.cases), 10, "Must have >= 10 known cases")
        self.assertEqual(len(index.demo_patterns), 10, "Must have 10 demo fact patterns")
        for s in index.statutes:
            self.assertTrue(s.source_url.startswith("https://"), f"Missing official URL for {s.id}")
        for c in index.cases:
            self.assertTrue(c.citation, f"Missing citation for {c.id}")
            self.assertTrue(c.source_url.startswith("https://"), f"Missing URL for {c.id}")

    def test_issue_spotter_regulatory_banner_and_six_parts(self):
        resp = self.client.post(
            "/api/analyze",
            json={
                "fact_pattern": "Arun has been living in a rented flat in Adyar, Chennai since 2021 without a written rental agreement and his landlord threatens to cut electricity.",
                "mode": "issue_spotter",
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data["regulatory_banner"], "Legal Information Report — Not Legal Advice")
        self.assertTrue(len(data["restated_facts"]) >= 1)
        self.assertTrue(len(data["ranked_issues"]) >= 1)
        self.assertTrue(len(data["provisions"]) >= 1)
        self.assertEqual(data["provisions"][0]["provision_id"], "tnrrlt_21")
        self.assertTrue(len(data["provisions"][0]["case_evidence"]) >= 1)
        self.assertTrue(len(data["missing_facts_checklist"]) >= 1)
        self.assertEqual(len(data["next_step_map"]), 4)
        self.assertIn("DLSA", data["next_step_map"][-1]["title"])

    def test_zero_hallucination_gate(self):
        resp = self.client.post(
            "/api/analyze",
            json={
                "fact_pattern": "Tenant in Chennai without registered agreement.",
                "mode": "study",
                "include_unverified_test_probe": True,
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        displayed_ids = [p["provision_id"] for p in data["provisions"]]
        failed_ids = [f["provision_id"] for f in data["verification_failed_artifacts"]]
        self.assertNotIn("unverified_probe_999", displayed_ids)
        self.assertIn("unverified_probe_999", failed_ids)

    def test_temporal_validity_repealed_tn_groundwater_act(self):
        resp = self.client.post(
            "/api/analyze",
            json={
                "fact_pattern": "Commercial borewell extracting groundwater in Tiruvallur under the Tamil Nadu Groundwater (Development and Management) Act, 2003.",
                "mode": "study",
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        gw = [p for p in data["provisions"] if p["provision_id"] == "tn_groundwater_repeal"]
        self.assertTrue(len(gw) == 1)
        self.assertFalse(gw[0]["in_force"])
        self.assertIsNotNone(gw[0]["temporal_warning"])
        self.assertIn("NOT in force", gw[0]["temporal_warning"])

    def test_tamil_input_parity(self):
        resp = self.client.post(
            "/api/analyze",
            json={
                "fact_pattern": "மதுரையில் நகை அடகு வைத்து ரூ.8,000 கடன் வாங்கியதற்கு வாரம் 10% கந்துவட்டி கேட்டு மிரட்டுகிறார்கள்.",
                "mode": "issue_spotter",
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("Tamil", data["detected_language"])
        top_ids = [p["provision_id"] for p in data["provisions"][:3]]
        self.assertIn("tn_exorbitant_3", top_ids)

    def test_fact_change_simulator(self):
        resp = self.client.post(
            "/api/simulate-fact-change",
            json={
                "original_fact_pattern": "Woman harassed at Gandhipuram bus stop in Coimbatore.",
                "modified_fact_pattern": "Woman harassed inside a private dwelling house in Coimbatore with WhatsApp voice notes.",
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertTrue(len(data["ranking_shifts"]) >= 1)

    def test_moot_court_and_memorial_drill_gate(self):
        moot_resp = self.client.post(
            "/api/moot/turn",
            json={
                "fact_pattern": "Landlord filed RLTOP under Section 21(2)(a) of TNRRRLT Act 2017.",
                "student_side": "Respondent",
                "student_argument": "The landlord refused to sign the agreement.",
                "cited_provisions": ["S. Srinivasan v. G. Sridhar", "Fake Act Section 999"],
            },
        )
        self.assertEqual(moot_resp.status_code, 200)
        moot_data = moot_resp.json()
        self.assertTrue(moot_data["live_citation_checks"][0]["verified"])
        self.assertFalse(moot_data["live_citation_checks"][1]["verified"])

        # Locked before drill
        locked = self.client.post(
            "/api/export/moot-memorial",
            json={
                "title": "Sample Moot",
                "fact_pattern": "Facts",
                "side": "Petitioner",
                "drill_completed": False,
                "provisions": ["TNRRRLT Act S. 21(2)(a)"],
                "arguments": "Args",
            },
        ).json()
        self.assertFalse(locked["unlocked"])

        # Unlocked after drill
        unlocked = self.client.post(
            "/api/export/moot-memorial",
            json={
                "title": "Sample Moot",
                "fact_pattern": "Facts",
                "side": "Petitioner",
                "drill_completed": True,
                "provisions": ["TNRRRLT Act S. 21(2)(a)"],
                "arguments": "Args",
            },
        ).json()
        self.assertTrue(unlocked["unlocked"])
        self.assertIn("DRAFT FOR REVIEW", unlocked["markdown_content"])


    def test_hot_sync_new_laws_and_reject_unverified(self):
        resp = self.client.post(
            "/api/laws/sync",
            json={
                "feed_version": "2026.12.test",
                "new_statutes": [
                    {
                        "id": "unverified_new_law_test",
                        "act_name": "Fake Unverified Law",
                        "act_year": 2026,
                        "jurisdiction": "TN",
                        "section_number": "Section 1",
                        "marginal_note": "Fake",
                        "plain_en": "Fake",
                        "plain_ta": "போலி",
                        "full_text": "Fake",
                        "source_url": "",
                        "in_force": True,
                        "verified": False
                    }
                ],
                "new_cases": []
            },
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertIn("unverified_new_law_test", data["rejected_unverified"])
        self.assertNotIn("unverified_new_law_test", data["added_statutes"])

        # Now sync from data/law_updates.json (verified TN Clinical Establishments Act 1997)
        resp2 = self.client.post("/api/laws/sync")
        self.assertEqual(resp2.status_code, 200)
        data2 = resp2.json()
        self.assertGreaterEqual(data2["total_statutes"], 29)


if __name__ == "__main__":
    unittest.main()
