"""Local LBCC evidence store. No database, sign-in, application or mail access."""
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from urllib.request import Request, build_opener, HTTPRedirectHandler

ROOT = Path(__file__).resolve().parent
STORE = Path(os.getenv("LBCC_REVIEW_DIR", Path.home()/".continua"/"lbcc-review")).resolve()
MAX_BYTES = 12 * 1024 * 1024
SITE = "https://www.lbcc.edu"
PDF = SITE + "/sites/main/files/file-attachments/"
SOURCES = {
    "brn": ("California BRN · NCLEX results", "https://www.rn.ca.gov/education/passrates.shtml"),
    "rn": ("Registered nursing", SITE + "/rn"),
    "adn": ("ADN admissions", SITE + "/pod/adn-application-info"),
    "portal": ("Application portal", "https://app.lbcc.edu/Adn/"),
    "sessions": ("Information sessions", SITE + "/pod/mandatory-information-sessions"),
    "bridge": ("LVN to RN admissions", SITE + "/pod/lvn-rn-application-info"),
    "points": ("Selection worksheet", SITE + "/pod/multicriteria-worksheet"),
    "equivalence": ("Science equivalency form", PDF + "life-science-equivalency-form.pdf"),
    "military": ("Military credit policy", PDF + "policy-award-credit-military-personnel.pdf"),
    "archive": ("2019 application", PDF + "adn-application.pdf"),
}


def normalize(value):
    return " ".join(value.replace("–", "-").replace("—", "-").split())


def digest(data):
    return hashlib.sha256(data).hexdigest()


class Main(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts, self.links = [], set()
        self.active, self.skip = False, False

    def handle_starttag(self, tag, attrs):
        if tag == "main":
            self.active = True
        if self.active and tag in ("script", "style", "noscript", "template"):
            self.skip = True
        if self.active and tag == "a" and not self.skip:
            self.links.add(dict(attrs).get("href") or "")

    def handle_endtag(self, tag):
        if tag == "main":
            self.active = False
        if tag in ("script", "style", "noscript", "template"):
            self.skip = False

    def handle_data(self, text):
        if self.active and not self.skip:
            self.parts.append(text)


def extract(raw, url):
    if url.endswith(".pdf"):
        if not raw.startswith(b"%PDF-"):
            raise ValueError("Wrong file type")
        result = subprocess.run(["pdftotext", "-layout", "-", "-"], input=raw,
                                capture_output=True, timeout=20, check=True)
        text = result.stdout.decode().removesuffix("\f")
        pages, links = [normalize(p) for p in text.split("\f")], []
    else:
        html = Main()
        html.feed(raw.decode("utf-8"))
        html.close()
        pages, links = [normalize(" ".join(html.parts))], html.links
    if any(len(page) < 60 for page in pages):
        raise ValueError("Missing text or OCR required")
    candidates = set()
    for href in links:
        link = urlsplit(urljoin(url, href))
        if (link.scheme == "https" and link.netloc in ("www.lbcc.edu", "lbcc.edu", "app.lbcc.edu")
                and re.search(r"nurs|adn|lvn|(?:^|[-/])rn|\.pdf$|equivalen|transcript", link.path, re.I)):
            candidates.add(link._replace(query="", fragment="").geturl())
    return pages, sorted(candidates)


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request_bytes(req):
    with build_opener(NoRedirect).open(req, timeout=35) as res:
        if res.status != 200:
            raise ValueError("Partial or missing response")
        body = res.read(MAX_BYTES + 1)
        if len(body) > MAX_BYTES:
            raise ValueError("Oversize source")
        return body


def secondary_read(key):
    """Explicit paid cross-check only. Its output cannot replace a pinned capture."""
    _, url = SOURCES[key]
    if key in ("portal", "archive", "brn"):
        raise ValueError("Excluded from secondary reads")
    payload = {"url": url, "formats": ["markdown"], "onlyMainContent": True,
               "maxAge": 0}
    if url.endswith(".pdf"):
        payload["parsers"] = [{"type": "pdf", "pages": True}]
    data = request_bytes(Request("https://api.firecrawl.dev/v2/scrape",
        data=json.dumps(payload).encode(), headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + os.environ["FIRECRAWL_API_KEY"]}))
    result = json.loads(data)
    if not result.get("success") or not result["data"].get("markdown"):
        raise ValueError("No Firecrawl evidence")
    store_blob(data, ".firecrawl.json")
    print(key, "secondary read only", digest(data))


def store_blob(data, extension):
    path = STORE / (digest(data) + extension)
    if not path.exists():
        with path.open("xb") as file:
            file.write(data)
    if digest(path.read_bytes()) != digest(data):
        raise ValueError("Snapshot integrity error")


def read_source(key, title, url):
    metadata = {"key": key, "title": title, "url": url,
                "kind": "pdf" if url.endswith(".pdf") else "html"}
    try:
        raw = request_bytes(Request(url, headers={"User-Agent": "Continua-ProgramReview/1.0"}))
        pages, links = extract(raw, url)
        store_blob(raw, "." + metadata["kind"])
        normalized = "\f".join(pages).encode()
        store_blob(normalized, ".txt")
        return {**metadata, "rawHash": digest(raw), "hash": digest(normalized),
                "capturedAt": datetime.now(timezone.utc).isoformat(),
                "pages": len(pages), "discovered": links}
    except (OSError, ValueError, subprocess.SubprocessError) as exc:
        print(key, type(exc).__name__, file=sys.stderr)
        return {**metadata, "error": "Manual capture needed"}


def main():
    os.umask(0o077)
    if STORE.is_relative_to(ROOT.parent):
        raise ValueError("Keep review files out of the application directory")
    STORE.mkdir(mode=0o700, parents=True, exist_ok=True)
    if len(sys.argv) == 3 and sys.argv[1] == "--firecrawl" and sys.argv[2] in SOURCES:
        secondary_read(sys.argv[2])
        return
    if len(sys.argv) != 1:
        sys.exit("Usage: collect.py [--firecrawl SOURCE_KEY]")
    rows = [read_source(key, *values) for key, values in SOURCES.items()]
    index = json.dumps(rows, indent=2).encode()
    store_blob(index, ".manifest.json")
    with tempfile.NamedTemporaryFile(dir=STORE, delete=False) as tmp:
        tmp.write(index)
    os.replace(tmp.name, STORE / "latest.json")
    print(sum("hash" in r for r in rows), "of", len(rows), "read. Manifest", digest(index))
    if any("error" in r for r in rows):
        sys.exit(1)


if __name__ == "__main__":
    main()
