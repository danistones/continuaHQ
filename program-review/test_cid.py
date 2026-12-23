import unittest

from cid import audit


class TestCatalog(unittest.TestCase):
    def setUp(self):
        self.course = {
            "College": "Test college", "C-ID": "BIOL 115 S", "Subject": "Anatomy",
            "Local department": "SCI", "Local course number": "001",
            "Approval applies to": "This course", "Courses in this approval": "",
            "Approval date": "2024-01-01", "COR effective term": "Fall 2023",
        }
        self.totals = {"College": "Test college", "Anatomy": "1", "Total rows": "1"}

    def test_cross_list_does_not_duplicate_a_course_or_imply_a_sequence(self):
        data = audit([self.course, dict(self.course, Subject="Physiology")],
                     [{**self.totals, "Physiology": "1", "Total rows": "2"}])
        group = data["index"]["Test college"]["BIOL 115 S"]
        self.assertEqual(data["overlap"], 1)
        self.assertEqual(len(group), 1)
        self.assertFalse(group[0]["sequence"])
        self.assertEqual(group[0]["codes"], ["SCI 001"])

    def test_sequence_kept_whole_with_partial_or_ambiguous_groups_held(self):
        a = {**self.course, "Approval applies to": "Sequence of courses together",
             "Courses in this approval": "SCI 001; SCI 002"}
        b = {**a, "Local course number": "002"}
        counts = [{**self.totals, "Anatomy": "2", "Total rows": "2"}]
        group = audit([a, b], counts)["index"]["Test college"]["BIOL 115 S"]
        self.assertEqual(len(group), 1)
        self.assertEqual(group[0]["codes"], ["SCI 001", "SCI 002"])
        self.assertFalse(group[0]["hold"])
        self.assertTrue(audit([a], [self.totals])["index"]["Test college"]["BIOL 115 S"][0]["hold"])
        for course in (a, b):
            course["COR effective term"] += " + Fall 2024"
        self.assertTrue(audit([a, b], counts)["index"]["Test college"]["BIOL 115 S"][0]["hold"])

    def test_bad_totals_stop_import(self):
        with self.assertRaises(ValueError):
            audit([self.course], [{**self.totals, "Anatomy": "2"}])


if __name__ == "__main__":
    unittest.main()
