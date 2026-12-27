"""Record a deployable artifact's source commit and public file digests."""
from pathlib import Path
import hashlib
import json
import os
import re
import shutil
import struct
import subprocess

def favicon_sizes(product, data):
    """Validate every PNG in a single- or multi-resolution product ICO."""
    if len(data) < 6:
        raise RuntimeError(f'{product}: invalid favicon ICO directory')
    reserved, kind, count = struct.unpack_from('<HHH', data)
    cursor = 6 + count * 16
    if reserved or kind != 1 or not 1 <= count <= 256 or cursor > len(data):
        raise RuntimeError(f'{product}: invalid favicon ICO directory')
    sizes = set()
    for i in range(count):
        w, h, colors, flag, planes, bits, size, offset = struct.unpack_from('<BBBBHHII', data, 6 + 16*i)
        width, height = w or 256, h or 256
        png = data[offset:offset + size]
        if (colors or flag or planes != 1 or bits != 32 or offset != cursor
                or size < 33 or len(png) != size or width != height or width in sizes
                or png[:16] != b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR'
                or struct.unpack_from('>II', png, 16) != (width, height)
                or not png.endswith(b'\x00\x00\x00\x00IEND\xaeB\x60\x82')):
            raise RuntimeError(f'{product}: invalid favicon PNG payload')
        sizes.add(width)
        cursor += size
    if cursor != len(data) or max(sizes) < 48:
        raise RuntimeError(f'{product}: invalid favicon length or resolution')
    return ' '.join(f'{n}x{n}' for n in sorted(sizes))


def publish_favicon(product, dist):
    """Keep the conventional crawler URL and HTML icon declaration available."""
    source = Path(__file__).resolve().parents[1] / product / 'favicon.ico'
    sizes = favicon_sizes(product, source.read_bytes())
    shutil.copyfile(source, dist / 'favicon.ico')
    link = f'<link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="{sizes}">'
    for page in dist.rglob('*.html'):
        # Separate demo products retain their own branding.
        if page.relative_to(dist).parts[0] in {'refundproof', 'proofrail', 'finalcheck'}:
            continue
        text = page.read_text(encoding='utf-8')
        if re.search(r'<head(?:\s[^>]*)?>', text, flags=re.I):
            # Keep one declaration for the product icon. Random Picker's older
            # SVG uses a different pointer and makes the badge vary by client.
            icon_path = r'/favicon\.(?:ico|svg)' if product == 'random-ppobgi' else r'/favicon\.ico'
            normalized = re.sub(rf'<link\b(?=[^>]*\brel="icon")(?=[^>]*\bhref="{icon_path}")[^>]*>\n?',
                                '', text, flags=re.I)
            normalized = re.sub(r'(<head(?:\s[^>]*)?>)', lambda m: m[1] + '\n' + link,
                                normalized, count=1, flags=re.I)
            page.write_text(normalized, encoding='utf-8', newline='\n')

def write_metadata(product, dist):
    revision = os.environ.get('CF_PAGES_COMMIT_SHA') or os.environ.get('GITHUB_SHA')
    if not revision:
        revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
    if not re.fullmatch(r'[0-9a-f]{40}', revision):
        raise RuntimeError('A full source commit is required')
    publish_favicon(product, dist)
    # Stable bytes across Windows development, GitHub CI, and Cloudflare Linux.
    for path in dist.rglob('*'):
        if path.is_file() and path.suffix in {'.html', '.js', '.css', '.txt', '.xml', '.svg'}:
            path.write_text(path.read_text(encoding='utf-8'), encoding='utf-8', newline='\n')
    (dist / 'build-revision.txt').write_text(revision + '\n', encoding='utf-8', newline='\n')
    files = {p.relative_to(dist).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
             for p in sorted(dist.rglob('*')) if p.is_file() and p.name != 'build-manifest.json'}
    manifest = {'product': product, 'source_revision': revision, 'files': files}
    (dist / 'build-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n', encoding='utf-8', newline='\n')
    print(f'Production artifact: {product}, {revision}, {len(files)} files')

def clean_dist(root):
    import shutil
    dist = root / 'dist'
    if dist.is_symlink() or dist.resolve() != root.resolve() / 'dist':
        raise RuntimeError('Refusing to clean a dist path outside the product')
    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir()
    return dist
