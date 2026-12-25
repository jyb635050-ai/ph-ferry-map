"""Give sw.js a new version when any file it stores has changed. Run before every publish."""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
sw = root / 'sw.js'
s = sw.read_text(encoding='utf8')
files = re.findall(r"'([^']+)'", re.search(r'FILES = \[(.*?)\]', s, re.S).group(1))
h = hashlib.sha256(re.sub(r"V = '[^']*'", '', s).encode())
for f in files:
    h.update(f.encode()); h.update((root / f).read_bytes())
v = h.hexdigest()[:10]
sw.write_text(re.sub(r"V = '[^']*'", f"V = '{v}'", s, count=1), encoding='utf8')
print('version', v, len(files), 'files')
