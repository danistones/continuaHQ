import json
import unittest
from unittest.mock import patch

import collect


class TestReview(unittest.TestCase):
    def test_limit_discovery_to_official_public_links(self):
        markup = b"""<html><body><nav>unrelated</nav><main>
        This is a public summary of nursing application instructions and dates.
        <script>never display</script>
        <a href="/nursing/form.pdf?old=2026#page=3">instructions</a>
        <a href="https://external.invalid/other.pdf">other</a></main></body></html>"""
        pages, links = collect.extract(markup, collect.SITE + "/rn")
        self.assertEqual(links, ["https://www.lbcc.edu/nursing/form.pdf"])
        self.assertNotIn("unrelated", pages[0])
        self.assertNotIn("never display", pages[0])

    def test_missing_text_is_held(self):
        for file, data in [("/rn", b"<main></main>"), ("/example.pdf", b"missing")]:
            with self.assertRaises(ValueError):
                collect.extract(data, collect.SITE + file)

    @patch.dict("os.environ", FIRECRAWL_API_KEY="mock-only")
    @patch("collect.store_blob")
    @patch("collect.request_bytes")
    def test_secondary_reader_uses_pages_and_keeps_its_own_artifact(self, request, store):
        content = b'{"success":true,"data":{"markdown":"example","pages":[]}}'
        request.return_value = content
        collect.secondary_read("equivalence")
        req = request.call_args.args[0]
        self.assertEqual(req.full_url, "https://api.firecrawl.dev/v2/scrape")
        payload = json.loads(req.data)
        self.assertEqual(payload["parsers"], [{"type": "pdf", "pages": True}])
        self.assertEqual(payload["url"], collect.SOURCES["equivalence"][1])
        store.assert_called_once_with(content, ".firecrawl.json")
        for forbidden in ("portal", "archive"):
            with self.assertRaises(ValueError):
                collect.secondary_read(forbidden)
        request.assert_called_once()


if __name__ == "__main__":
    unittest.main()
