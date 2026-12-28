"""Build, validate, and package the production site through one entry point."""
from pathlib import Path
import gzip
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
TOOLS = ROOT / 'tools'
os.chdir(ROOT)
sys.path.insert(0, str(ROOT.parent / 'tools'))
from release_metadata import clean_dist, write_metadata
from asset_cache import fingerprint_assets
from entry_reporting import install_entry_reporting
from share_metadata import add_share_metadata

subprocess.run([sys.executable, 'security_guardrails.py'], check=True)
for name in ['app.js', 'mobile.js', 'device-experience.js']:
    subprocess.run(['node', '--check', name], check=True)
subprocess.run(['node', 'tools/validate-experience.mjs'], check=True)
subprocess.run(['node', 'tools/validate-language-routing.mjs'], check=True)
dist = clean_dist(ROOT)
# The historical generator resolves input paths from its own tools directory.
with tempfile.NamedTemporaryFile(dir=TOOLS, suffix='.py', delete=False) as handle:
    temporary = Path(handle.name)
    handle.write(gzip.decompress((TOOLS / 'build_global.py.gz').read_bytes()))
try:
    subprocess.run([sys.executable, str(temporary)], check=True)
finally:
    temporary.unlink()
for name in ['expand_batch2', 'append_cn_ru', 'normalize_generated_structure',
             'normalize_generated_keyboard', 'normalize_display_colors',
             'inject_language_ux', 'localize_korean_ui', 'finalize_keyboard_help',
             'normalize_navigation_order', 'normalize_search_metadata', 'polish_ui', 'polish_access', 'validate_dist']:
    subprocess.run([sys.executable, str(TOOLS / (name + '.py'))], check=True)

subprocess.run(['node', 'tools/validate-mobile-media.mjs', *[str(p) for p in sorted((ROOT/'dist').rglob('mobile.js'))]], check=True)

revision = os.environ.get('CF_PAGES_COMMIT_SHA') or os.environ.get('GITHUB_SHA')
if not revision:
    revision = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
if not re.fullmatch(r'[0-9a-f]{40}', revision):
    raise RuntimeError('A full source commit is required for the deployment marker')
dist = ROOT / 'dist'
(dist / 'build-revision.txt').write_text(revision + '\n', encoding='utf-8')
# Keep CI's generated locale and navigation coverage in the production build.
nav_order = ['checkup.html', 'keyboard.html', 'mouse.html', 'display.html', 'speaker.html', 'mic.html', 'webcam.html']
for page in dist.rglob('*.html'):
    text = page.read_text(encoding='utf-8')
    for token in ['id="languagePicker"', 'language-ux-v6', 'ui-polish-v5', 'data-locale=']:
        if token not in text:
            raise RuntimeError(f'{page}: missing {token}')
    nav = re.search(r'<nav class="navlinks">([\s\S]*?)</nav>', text)
    if nav:
        bases = [h.split('#', 1)[0].split('?', 1)[0].rstrip('/').split('/')[-1]
                 for h in re.findall(r'href="([^"]+)"', nav.group(1))]
        if all(x in bases for x in nav_order) and [x for x in bases if x in nav_order] != nav_order:
            raise RuntimeError(f'{page}: incorrect navigation order')
# Preserve published competition/demo URLs at their existing host boundaries.
for name in ['refundproof', 'proofrail', 'finalcheck']:
    shutil.copytree(ROOT / name, dist / name, dirs_exist_ok=True)
# Search ownership files are published verbatim, outside the 117-page app count.
for path in ROOT.glob('naver*.html'):
    if re.fullmatch(r'naver[0-9a-f]{32}\.html', path.name):
        shutil.copyfile(path, dist / path.name)
for path in ROOT.glob('*.txt'):
    if re.fullmatch(r'[0-9a-f]{32}\.txt', path.name):
        shutil.copyfile(path, dist / path.name)
# Carry the Daum ownership comment into the generated robots.txt.
daum_verification = [line for line in (ROOT / 'robots.txt').read_text(encoding='utf-8').splitlines()
                     if line.startswith('#DaumWebMasterTool:')]
if daum_verification:
    with (dist / 'robots.txt').open('a', encoding='utf-8', newline='\n') as robots_file:
        robots_file.write('\n' + '\n'.join(daum_verification) + '\n')
# The bilingual privacy document is outside the 117-page translated app contract.
shutil.copytree(ROOT / 'privacy', dist / 'privacy', dirs_exist_ok=True)
shutil.copytree(ROOT / 'about', dist / 'about', dirs_exist_ok=True)
# A top-level error page disables Pages' implicit SPA fallback for unknown URLs.
# Keep it outside the translated 117-page app and sitemap validation contract.
shutil.copyfile(ROOT / '404.html', dist / '404.html')
shutil.copyfile(ROOT / 'og-image.png', dist / 'og-image.png')
shutil.copyfile(ROOT / 'sitemap-core.xml', dist / 'sitemap-core.xml')
add_share_metadata(dist, 'https://pc-checkup.pages.dev', verbatim=('refundproof', 'proofrail', 'finalcheck'),
                   theme=lambda page: '#f5f3ee' if page.parts[0] in {'about', 'privacy'} else '#0b0f14')
# Content-addressed /static/ URLs replace the old per-revision ?v= cache-buster.
# Legacy contest URLs above are kept verbatim (see LEGACY_HOST_BOUNDARY.md).
install_entry_reporting(dist)
fingerprint_assets(dist, verbatim=('refundproof', 'proofrail', 'finalcheck'))
write_metadata('pc-checkup', dist)
print(f'Production package ready: {revision}; core 117 pages and legacy URL assets preserved')
