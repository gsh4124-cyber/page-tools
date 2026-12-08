"""Name the camera picker and keep the heading outline in order, without changing the design."""
from pathlib import Path
import re

DIST = Path(__file__).resolve().parents[1] / 'dist'
named = leveled = 0
for page in DIST.rglob('*.html'):
    html = source = page.read_text(encoding='utf-8')
    html, count = re.subn(r'<select id="camSelect" class="select">(<option value="">([^<]+)</option>)',
                          r'<select id="camSelect" class="select" aria-label="\2">\1', html)
    named += count
    # Cards before the first h2 sit directly under the h1.
    start, end = html.find('</h1>'), html.find('<h2')
    if start >= 0:
        end = end if end > start else len(html)
        part, count = re.subn(r'<h3(?=[ >])(?![^>]*aria-level)', '<h3 aria-level="2"', html[start:end])
        html = html[:start] + part + html[end:]
        leveled += count
    if html != source:
        page.write_text(html, encoding='utf-8', newline='\n')
if named != 13:
    raise RuntimeError(f'Expected 13 camera pickers, named {named}')
print(f'Named {named} camera pickers; set the level of {leveled} headings')
