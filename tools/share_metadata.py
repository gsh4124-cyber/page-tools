"""Fill in missing link-preview tags from each page's own title, description and canonical URL.

Existing tags are kept. Pages without a canonical URL (404, ownership files) are skipped.
"""
from html import escape, unescape
from pathlib import Path
import re


def _meta(html, attr, name):
    tag = re.search(rf'<meta\b(?=[^>]*\b{attr}="{re.escape(name)}")[^>]*>', html, re.I)
    value = tag and re.search(r'\bcontent="([^"]*)"', tag[0])
    return unescape(value[1]) if value else ''


def add_share_metadata(dist, origin, verbatim=(), theme=None):
    dist = Path(dist)
    if not (dist / 'og-image.png').is_file():
        raise RuntimeError(f'{dist}: og-image.png is missing')
    image = origin + '/og-image.png'
    updated = 0
    for page in sorted(dist.rglob('*.html')):
        if page.relative_to(dist).parts[0] in verbatim:
            continue
        html = page.read_text(encoding='utf-8')
        canonical = re.search(r'<link\b[^>]*\brel="canonical"[^>]*\bhref="([^"]+)"', html, re.I)
        title = re.search(r'<title>([^<]+)</title>', html, re.I)
        if not canonical or not title or '</head>' not in html:
            continue
        name = ' '.join(unescape(title[1]).split())
        wanted = [('property', 'og:type', 'website'), ('property', 'og:title', name),
                  ('property', 'og:description', _meta(html, 'name', 'description')),
                  ('property', 'og:url', unescape(canonical[1])), ('property', 'og:image', image),
                  ('name', 'twitter:card', 'summary_large_image')]
        if _meta(html, 'property', 'og:image') in ('', image):
            wanted += [('property', 'og:image:width', '1200'), ('property', 'og:image:height', '630')]
        color = theme and theme(page.relative_to(dist))
        if color:
            wanted.append(('name', 'theme-color', color))
        tags = ''.join(f'<meta {attr}="{key}" content="{escape(value, quote=True)}">'
                       for attr, key, value in wanted if value and not _meta(html, attr, key))
        if tags:
            page.write_text(html.replace('</head>', tags + '</head>', 1), encoding='utf-8', newline='\n')
            updated += 1
    print(f'Completed link-preview tags on {updated} pages')
