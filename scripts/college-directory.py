"""Convert the NCES IPEDS institutional directory into public search records."""
import csv, hashlib, io, json, re, sys, zipfile
from collections import Counter
from urllib.request import urlopen

url = 'https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip'
raw = open(sys.argv[1], 'rb').read() if len(sys.argv) > 1 else urlopen(url,timeout=45).read()
if hashlib.sha256(raw).hexdigest() != 'd98425c123d7c0e872aec6e83960dfb501884818bf17385c340790f3d1f28345':
    sys.exit('Directory changed. Review the new release before importing.')
with zipfile.ZipFile(io.BytesIO(raw)) as archive:
    content = archive.read('HD2024.csv')
try:
    source = content.decode('utf-8-sig')
except UnicodeDecodeError:
    source = content.lstrip(b'\xef\xbb\xbf').decode('cp1252')
rows = list(csv.DictReader(io.StringIO(source)))
names = Counter(r['INSTNM'] for r in rows)
# Accept a campus spelling without a leading system acronym only when the
# directory independently confirms the system and the remaining name is unique.
def campus_name(r):
    system = r['F1SYSNAM'].strip().removesuffix(' System')
    initials = ''.join(re.findall(r'\b[A-Z]', system))
    prefix, _, campus = r['INSTNM'].partition(' ')
    if (len(prefix) >= 3 and prefix == initials
            and re.search(r'\b(?:college|university|institute)\b', campus, re.I)
            and len(campus.split()) >= 3):
        return campus
    return ''

def normalized(name):
    return ''.join(c for c in name.casefold() if c.isalnum())

aliases = [campus_name(r) for r in rows]
used = Counter(normalized(name) for name in [r['INSTNM'] for r in rows] + aliases)
result=[]
for r, campus in zip(rows, aliases):
    name, city, state = r['INSTNM'],r['CITY'],r['STABBR']
    alias = r['IALIAS'].strip()[:120]
    acronym = ''.join(w[0] for w in name.replace('-',' ').split() if w[0].isupper())
    if names[name] > 1:
        name += f' ({city}, {state})'
    result.append(dict(unit=r['UNITID'],name=name,search=f'{name} {acronym} {alias} {city} {state}'))
    if campus and used[normalized(campus)] == 1 and names[name] == 1:
        result[-1]['campusName'] = campus
duplicates=Counter(r['name'] for r in result)
for r in result:
    if duplicates[r['name']]>1:
        r['name']+=' · '+r['unit']
print(json.dumps(result))
