"""Read-only C-ID audit. Files are supplied locally, never deployed with the app."""
from collections import Counter, defaultdict
from pathlib import Path
import csv
import json
import sys

def rows(path):
    with Path(path).open(encoding="utf-8-sig", newline="") as handle:
        return list(csv.DictReader(handle))


def audit(courses, counts):
    # Reconcile raw cells before eliminating overlaps between subject filters.
    expected = {x["College"]: x for x in counts}
    if not counts or len(expected) != len(counts):
        raise ValueError("Missing or duplicate college totals")
    totals = Counter((r["College"], r["Subject"]) for r in courses)
    subjects = set(counts[0]).difference({"College", "Total rows"})
    if set(expected) != {r["College"] for r in courses} or not all(
        r["Subject"] in subjects for r in courses
    ):
        raise ValueError("Coverage mismatch")
    for name, row in expected.items():
        if any(totals[name, s] != int(row[s]) for s in subjects) or sum(
            totals[name, s] for s in subjects
        ) != int(row["Total rows"]):
            raise ValueError("Counts do not reconcile")
    groups = defaultdict(set)
    titles = defaultdict(dict)
    for row in courses:
        local = row["Local department"].strip() + " " + row["Local course number"].strip()
        sequence = row["Approval applies to"] == "Sequence of courses together"
        if (not sequence and row["Approval applies to"] != "This course") or (
            sequence != bool(row["Courses in this approval"])
        ):
            raise ValueError("Unknown approval shape")
        members = row["Courses in this approval"] if sequence else local
        # The source lacks stable approval IDs. Preserve the raw sequence
        # string and the entire multi-term field. Never zip terms to courses.
        key = (row["College"], row["C-ID"], row["Approval date"],
               row["COR effective term"], sequence, members)
        groups[key].add(local)
        title = row.get("Local course title", "").strip()
        if title:
            titles[key][local] = title
    index = {c: defaultdict(list) for c in sorted(expected)}
    for (college, descriptor, date, term, sequence, members), observed in groups.items():
        listed = [s.strip() for s in members.split(";")] if sequence else [members]
        codes = sorted(observed)
        hold = ("+" in term or set(listed) != observed or len(listed) != len(observed)
                or sequence and len(observed) < 2 or any(";" in c for c in observed))
        key = (college, descriptor, date, term, sequence, members)
        index[college][descriptor].append(dict(codes=codes, titles=[titles[key].get(c, "") for c in codes], date=date, term=term,
                                                sequence=sequence, hold=hold))
    return dict(index=index, rows=len(courses), descriptors=len({x["C-ID"] for x in courses}),
                overlap=len(courses)-len({tuple(v for k,v in r.items() if k!="Subject") for r in courses}),
                sequences=sum(r["Approval applies to"] != "This course" for r in courses),
                multi=sum("+" in r["COR effective term"] for r in courses),
                microbiology=any("microbiolog" in " ".join(r.values()).lower() for r in courses))


if __name__ == "__main__":
    print(json.dumps(audit(rows(sys.argv[1]), rows(sys.argv[2])), separators=(",", ":")))
