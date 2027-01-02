"""Validated production entry point for the two unbundled static products."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import sys
from release_metadata import clean_dist, write_metadata
from asset_cache import fingerprint_assets
from entry_reporting import install_entry_reporting
from share_metadata import add_share_metadata

product = sys.argv[1] if len(sys.argv) == 2 else ''
if product not in {'random-ppobgi', 'bible-reader'}:
    raise SystemExit('Usage: python3 tools/build_static.py random-ppobgi|bible-reader')
root = Path(__file__).resolve().parents[1] / product
os.chdir(root)
def run(*args):
    subprocess.run(args, check=True)
def require(path, *tokens):
    text = (root / path).read_text(encoding='utf-8')
    for token in tokens:
        if token not in text:
            raise RuntimeError(f'{path}: missing {token}')

run(sys.executable, 'security_guardrails.py')
for path in sorted(root.rglob('*.js')):
    rel = path.relative_to(root)
    if not any(p.startswith('.') or p in {'dist', 'node_modules', 'qa_evidence'} for p in rel.parts):
        run('node', '--check', str(path))
if product == 'random-ppobgi':
    run('node', '--test', *[str(p) for p in sorted((root / 'tests').glob('*.test.mjs'))])
    for lang in 'en ja es zh fr de pt id hi pl it nl tr vi th ar'.split():
        require('locales.js', f'{lang}:{{')
        require(f'{lang}/index.html', 'rel="canonical"', '/full-app-loader.js', 'content="noindex,follow"')
        if f'<loc>https://random-ppobgi.pages.dev/{lang}/</loc>' in (root / 'sitemap.xml').read_text(encoding='utf-8'):
            raise RuntimeError(f'sitemap.xml: noindex locale /{lang}/ must not be listed')
    if re.findall(r'<loc>([^<]+)</loc>', (root / 'sitemap.xml').read_text(encoding='utf-8')) != (root / 'sitemap.txt').read_text(encoding='utf-8').split():
        raise RuntimeError('sitemap.txt must list the same URLs as sitemap.xml')
    require('locales.js', 'window.RandomPickerLocales=P')
    require('functions/_middleware.js', 'noindex,follow', 'googlesyndication.com', 'canonical')
    require('full-app-loader.js', 'noindex,follow', 'googlesyndication')
else:
    for name in ['validate-i18n', 'validate-navigation', 'validate-search-progress', 'validate-scripture', 'validate-storage', 'validate-backup']:
        run('node', f'tools/{name}.mjs')
    for lang in 'en fr de zh ru la pt ar'.split():
        require(f'{lang}/index.html', f'hreflang="{lang}"',
                f'rel="canonical" href="https://bible-reader-1iz.pages.dev/{lang}/"',
                '<main id="entry-fallback"', '<h1>', '<p class="entry-summary"', 'href="/?translation=')
        require('sitemap.xml', f'<loc>https://bible-reader-1iz.pages.dev/{lang}/</loc>')
origin = 'https://' + ('random-ppobgi' if product == 'random-ppobgi' else 'bible-reader-1iz') + '.pages.dev'
require('sitemap.xml', f'<loc>{origin}/</loc>')
require('robots.txt', f'Sitemap: {origin}/sitemap.xml')
dist = clean_dist(root)
for path in root.rglob('*'):
    rel = path.relative_to(root)
    if any(p.startswith('.') or p in {'dist', 'tests', 'tools', 'functions', 'migrations', 'node_modules', 'qa_evidence'} for p in rel.parts):
        continue
    if path.is_file() and (path.suffix in {'.html', '.js', '.css', '.svg', '.png', '.txt', '.xml'} or
                          (product == 'bible-reader' and rel.parts[0] == 'scripture' and path.suffix == '.json')):
        target = dist / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(path, target)
if product == 'random-ppobgi':
    number_url = f'{origin}/number/'
    number_title = '랜덤 번호 뽑기 | 당첨·예비 순번을 중복 없이 추첨 - 랜덤뽑기'
    number_description = '원하는 번호 범위에서 당첨 번호와 예비 번호를 중복 없이 뽑으세요. 예비 순서를 확인하고 당첨 목록과 남은 후보 수가 담긴 추첨 기록을 복사할 수 있어요.'
    number_page = (dist / 'index.html').read_text(encoding='utf-8')
    home_title = re.search(r'<title>([^<]+)</title>', number_page)[1]
    home_description = re.search(r'<meta name="description" content="([^"]+)"', number_page)[1]
    number_page = number_page.replace(home_title, number_title).replace(home_description, number_description)
    number_page = number_page.replace(f'rel="canonical" href="{origin}/"', f'rel="canonical" href="{number_url}"')
    number_page = number_page.replace(f'property="og:url" content="{origin}/"', f'property="og:url" content="{number_url}"')
    number_page = number_page.replace(f'"url":"{origin}/","description":', f'"url":"{number_url}","description":', 1)
    home_brand = '<h1 class="logo">랜덤뽑기</h1>'
    require('index.html', home_brand, '<nav id="home-tool-links"')
    number_page = number_page.replace(home_brand, '<a class="logo" href="/">랜덤뽑기</a>', 1)
    number_page = re.sub(r'<nav id="home-tool-links"[^>]*>[\s\S]*?</nav>\n', '', number_page, count=1)
    home_intro = '<div class="hero"><p>결과는 랜덤, 방식은 마음대로.</p>'
    require('index.html', home_intro)
    # Share-image descriptions repeat the intro earlier in the file, so replace every copy.
    number_page = number_page.replace('결과는 랜덤, 방식은 마음대로.', '당첨 번호와 예비 순번을 한 번에 정하고 추첨 기록을 복사하세요.')
    picker_end = '</div><!-- /pickerArea -->'
    section_switch = '<nav class="section-switch"'
    example_button = '  <button type="button" data-example="number">예시 · 1~30번에서 3명 뽑기</button>\n'
    picker_copy = '  <div class="service-copy" data-copy="picker">'
    tools_copy = '  <div class="service-copy" data-copy="tools" hidden>'
    require('index.html', picker_end, section_switch, example_button, picker_copy, tools_copy)
    quick_number = (root / 'tools' / 'number-quick.html').read_text(encoding='utf-8')
    number_page = number_page.replace(section_switch, quick_number + section_switch, 1)
    number_page = number_page.replace('</head>', '<link rel="stylesheet" href="/number/quick.css">\n</head>', 1)
    number_guide = (root / 'tools' / 'number-guide.html').read_text(encoding='utf-8')
    number_page = number_page.replace(picker_end, number_guide + picker_end, 1)
    number_page = number_page.replace(example_button, '', 1)
    copy_start = number_page.index(picker_copy)
    copy_end = number_page.index(tools_copy, copy_start)
    number_page = number_page[:copy_start] + number_page[copy_end:]
    number_page = number_page.replace('<a href="/number/">랜덤 번호 뽑기</a>', '')
    number_page = number_page.replace('</body>', '<script src="/language-switch.js"></script><script src="/experience.js"></script><script src="/number/quick.js" defer></script></body>')
    (dist / 'number' / 'index.html').write_text(number_page, encoding='utf-8')
    run('node', 'tools/split-locales.mjs', str(dist))
else:
    ad = (root / 'tools' / 'reader-bottom-ad.html').read_text(encoding='utf-8')
    # Put ads after reading and navigation on the Korean reader and the topic articles.
    for page in [dist / 'index.html', *sorted((dist / 'topics').glob('*/index.html'))]:
        html = page.read_text(encoding='utf-8')
        if html.count('</footer>') != 1:
            raise RuntimeError(f'{page}: expected one footer for the bottom ad')
        html = html.replace('</head>', '<link rel="stylesheet" href="/bottom-ad.css">\n</head>', 1)
        html = html.replace('</footer>', '</footer>\n' + ad, 1)
        page.write_text(html, encoding='utf-8')
# The Bible reader switches themes itself, so only Random Picker declares a bar colour.
add_share_metadata(dist, origin, theme=(lambda page: '#f4f0e8') if product == 'random-ppobgi' else None)
install_entry_reporting(dist)
fingerprint_assets(dist)
write_metadata(product, dist)
