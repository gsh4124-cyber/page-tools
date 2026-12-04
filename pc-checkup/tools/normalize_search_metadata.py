"""Restore machine-readable locale metadata after historical text translation."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from mic_guide import add_mic_guide
from output_guides import add_output_guide

ROOT = Path('dist')
ORIGIN = 'https://pc-checkup.pages.dev'
LOCALES = ['ko', 'en', 'ja', 'es', 'de', 'fr', 'pt', 'it', 'nl', 'id', 'vi', 'zh-CN', 'ru']
LANGUAGE_NAMES = {'ko':'한국어','en':'English','ja':'日本語','es':'Español','de':'Deutsch','fr':'Français',
                  'pt':'Português','it':'Italiano','nl':'Nederlands','id':'Bahasa Indonesia','vi':'Tiếng Việt',
                  'zh-CN':'简体中文','ru':'Русский'}
DIRECTORY_STYLE = '''<style id="language-directory-style">
.language-directory{margin-top:12px;text-align:start}.language-directory summary{width:fit-content;min-height:44px;padding:12px 0;cursor:pointer;font-size:13px}.language-directory nav{display:flex;flex-wrap:wrap;gap:4px}.language-directory a{display:inline-flex;align-items:center;min-height:44px;padding:8px 10px;border-radius:10px;color:inherit;font-size:12px;text-decoration:none}.language-directory a:hover,.language-directory a:focus-visible{background:var(--line)}.language-directory a[aria-current]{font-weight:800;text-decoration:underline}
#device-flow-guide .wrap{max-width:960px;text-align:start}#device-flow-guide p,#device-flow-guide dd{text-align:start;line-height:1.8;max-width:75ch}#device-flow-guide dd{margin:6px 0 20px;color:var(--muted)}#device-flow-guide dt{margin-top:20px;font-weight:750}#device-flow-guide ol,#device-flow-guide ul{padding-inline-start:1.4em;line-height:1.8}#device-flow-guide h2,#device-flow-guide h3{line-height:1.45;scroll-margin-top:100px}
</style>'''
KOREAN_TOOL_TITLES = {
    'keyboard.html': '키보드 입력 테스트 | 키 인식·동시입력 확인',
    'mouse.html': '마우스 더블클릭 테스트 | 버튼·휠·포인터 확인',
    'display.html': '모니터 불량화소 테스트 | 단색 화면으로 픽셀 검사',
    'speaker.html': '스피커·헤드폰 좌우 테스트 | 왼쪽·오른쪽 소리 확인',
    'mic.html': '마이크 테스트 | 실시간 입력 음량·파형 확인',
    'webcam.html': '웹캠·카메라 테스트 | 영상·해상도 확인',
}
PRIVACY_LABELS = {'ko':'개인정보처리방침','en':'Privacy Policy','ja':'プライバシーポリシー',
                  'es':'Privacidad','de':'Datenschutz','fr':'Confidentialité','pt':'Privacidade',
                  'it':'Privacy','nl':'Privacybeleid','id':'Privasi','vi':'Quyền riêng tư',
                  'zh-CN':'隐私政策','ru':'Конфиденциальность'}

def url(lang, page):
    # Pages permanently redirects *.html to the extensionless route. Advertise
    # the final HTTP-200 URL consistently in canonical, alternates and sitemap.
    suffix = '' if page == 'index.html' else page.removesuffix('.html')
    return ORIGIN + '/' + ('' if lang == 'ko' else lang + '/') + suffix

class VisibleSummary(HTMLParser):
    def __init__(self):
        super().__init__()
        self.capture = None
        self.parts = {'title': [], 'p': []}
        self.done = set()
    def handle_starttag(self, tag, attrs):
        if tag in self.parts and tag not in self.done:
            self.capture = tag
    def handle_endtag(self, tag):
        if tag == self.capture:
            self.done.add(tag)
            self.capture = None
    def handle_data(self, data):
        if self.capture:
            self.parts[self.capture].append(data)

pages = sorted(ROOT.rglob('*.html'))
canonical_urls = []
for path in pages:
    rel = path.relative_to(ROOT)
    lang = rel.parts[0] if len(rel.parts) > 1 else 'ko'
    if lang not in LOCALES:
        raise RuntimeError(f'Unexpected core locale: {rel}')
    text = path.read_text(encoding='utf-8')
    if path.name == 'mic.html':
        text = add_mic_guide(text, lang)
    if path.name in {'speaker.html', 'webcam.html'}:
        text = add_output_guide(text, lang, path.name)
    anchor = "ko" if lang == "ko" else "en"
    link_style = 'display:inline-block;min-height:44px;padding:10px 0;color:inherit'
    about_label = '서비스 소개·이용약관·문의' if lang == 'ko' else 'About · Terms · Contact'
    # The about and privacy pages are bilingual (ko/en) and sit outside the translated app pages.
    privacy = (f'<p class="privacy-policy-link"><a href="/about/#{anchor}" style="{link_style}">{about_label}</a>'
               f' · <a href="/privacy/#{anchor}" style="{link_style}">{PRIVACY_LABELS[lang]}</a></p>')
    if text.count('</footer>') != 1:
        raise RuntimeError(f'Missing or duplicated footer: {rel}')
    # Select options are not crawlable links. Keep ordinary same-page locale
    # links in the initial HTML so discovery does not depend on sitemap processing.
    directory = '<details class="language-directory"><summary>🌐 ' + LANGUAGE_NAMES[lang] + '</summary>'
    directory += '<nav aria-label="' + LANGUAGE_NAMES[lang] + '">'
    for other in LOCALES:
        current = ' aria-current="page"' if other == lang else ''
        directory += (f'<a href="{url(other, path.name)}" hreflang="{other}" lang="{other}" dir="auto"{current}>'
                      f'{LANGUAGE_NAMES[other]}</a>')
    directory += '</nav></details>'
    text = text.replace('</footer>', privacy + directory + '</footer>', 1)
    text = text.replace('</head>', DIRECTORY_STYLE + '</head>', 1)
    if lang == 'ko' and path.name == 'index.html':
        text = re.sub(r'<title>[\s\S]*?</title>', '<title>휴대폰 화면 검사·PC 기기 점검 | DEVICE CHECKUP</title>', text, count=1)
        text = re.sub(r'<h1>[\s\S]*?</h1>', '<h1>기기 점검<br>PC·휴대폰 5분 검사</h1>', text, count=1)
        text = re.sub(r'(<section class="hero">[\s\S]*?<p>)[\s\S]*?(</p>)', r'\1휴대폰 화면의 불량화소와 터치, PC 키보드와 마이크를 설치 없이 검사하세요. 기기에 맞는 점검을 선택하면 항목별 확인 방법을 안내해요.\2', text, count=1)
        text = text.replace('<a class="card device-card" href="mobile.html">',
                            '<a class="card device-card" href="/mobile#mobile-tests">', 1)
        symptoms = {
            'touch': '화면 일부가 안 눌려요',
            'display': '화면에 점이 보여요',
            'camera': '카메라 화면이 안 보여요',
            'mic': '목소리가 안 들어가요',
            'speaker': '스피커 소리가 안 나요',
            'motion': '화면이 안 돌아가요',
        }
        links = ''.join(f'<li><a href="/mobile#{test}-test">{label}<span aria-hidden="true">→</span></a></li>'
                        for test, label in symptoms.items())
        symptom_nav = ('<nav class="symptom-checks" aria-labelledby="symptom-checks-title">'
                       '<h2 id="symptom-checks-title">휴대폰 증상별 검사</h2>'
                       f'<ul>{links}</ul></nav>')
        pc_symptoms = {
            'keyboard.html': '키가 안 눌려요',
            'mic.html': '마이크 입력이 없어요',
            'display.html': '모니터 화면에 점이 보여요',
        }
        pc_links = ''.join(f'<li><a href="{url(lang, page).removeprefix(ORIGIN)}">{label}</a></li>'
                           for page, label in pc_symptoms.items())
        pc_symptom_nav = ('<nav class="symptom-checks" aria-labelledby="pc-symptom-checks-title">'
                          '<h2 id="pc-symptom-checks-title">PC 증상별 검사</h2>'
                          f'<ul>{pc_links}</ul></nav>')
        text = text.replace('<div class="quick-rule">', pc_symptom_nav + symptom_nav + '<div class="quick-rule">', 1)
        text = re.sub(r'<div class="ad-slot" data-ad-slot="home-primary"[^>]*>[^<]*<span>[^<]*</span></div>', '', text, count=1)
        guide = Path(__file__).with_name('search_home_ko.html').read_text(encoding='utf-8')
        if 'id="device-guide"' not in text:
            text = text.replace('</main>', guide + '</main>', 1)
    if lang == 'ko' and path.name in {'checkup.html', 'mobile.html'}:
        heading = {'checkup.html': 'PC·노트북 기기 점검', 'mobile.html': '휴대폰 기기 점검'}[path.name]
        page_title = ('중고 노트북 점검 | 키보드·화면·마이크 테스트 - DEVICE CHECKUP'
                      if path.name == 'checkup.html' else '휴대폰 터치·불량화소 검사 | 화면 일부·검은 점 점검 - DEVICE CHECKUP')
        text = re.sub(r'<title>[\s\S]*?</title>', lambda _: f'<title>{page_title}</title>', text, count=1)
        text = re.sub(r'<h1>[\s\S]*?</h1>', f'<h1>{heading}</h1>', text, count=1)
        if path.name == 'checkup.html':
            text = re.sub(r'(<section class="tool-head">[\s\S]*?<p\b[^>]*>)[\s\S]*?(</p>)', r'\1중고 노트북 구매 전 키보드·화면·스피커·마이크·카메라를 직접 확인하고 결과를 기록하세요. 설치·가입 없이 무료로 사용할 수 있으며, 미확인 항목은 정상과 구별합니다.\2', text, count=1)
        else:
            text = re.sub(
                r'(<p class="section-intro">)[\s\S]*?(</p>)',
                r'\g<1>휴대폰 화면 일부가 안 눌리거나 검은 점이 보이나요? 터치·멀티터치와 불량화소를 브라우저에서 바로 검사할 수 있어요. 카메라·마이크·스피커도 항목별로 점검해 보세요.\g<2>',
                text, count=1,
            )
            tests = {
                'touch': '터치·멀티터치', 'display': '화면·불량화소', 'camera': '카메라',
                'mic': '마이크', 'speaker': '스피커', 'motion': '진동·화면 회전',
            }
            for test in tests:
                card_heading = f'data-test-card="{test}"><div><h3>'
                text = text.replace(card_heading, f'data-test-card="{test}"><div><h3 id="{test}-test" tabindex="-1">', 1)
            shortcuts = ''.join(f'<a href="#{test}-test">{label}</a>' for test, label in tests.items())
            shortcut_nav = f'<nav class="mobile-test-shortcuts" id="mobile-tests" aria-label="휴대폰 개별 검사" tabindex="-1">{shortcuts}</nav>'
            progress = '<div class="mobile-progress-card">'
            text = text.replace(progress, shortcut_nav + progress, 1)
        guide = Path(__file__).with_name('search_' + path.stem + '_ko.html').read_text(encoding='utf-8')
        if 'id="device-flow-guide"' not in text:
            text = text.replace('</main>', guide + '</main>', 1)
    if lang == 'ko' and path.name in KOREAN_TOOL_TITLES:
        page_title = KOREAN_TOOL_TITLES[path.name] + ' - DEVICE CHECKUP'
        text = re.sub(r'<title>[\s\S]*?</title>', lambda _: f'<title>{page_title}</title>', text, count=1)
    summary = VisibleSummary()
    summary.feed(text)
    title = ' '.join(''.join(summary.parts['title']).split())
    description = ' '.join(''.join(summary.parts['p']).split())
    if not title or not description:
        raise RuntimeError(f'Missing visible search summary: {rel}')
    canonical = url(lang, path.name)
    canonical_urls.append(canonical)
    text = re.sub(r'<link\b[^>]*\brel=["\'](?:canonical|alternate)["\'][^>]*>', '', text, flags=re.I)
    links = f'<link rel="canonical" href="{canonical}">'
    links += ''.join(f'<link rel="alternate" hreflang="{other}" href="{url(other, path.name)}">' for other in LOCALES)
    links += f'<link rel="alternate" hreflang="x-default" href="{url("en", path.name)}">'
    text = text.replace('</head>', links + '</head>', 1)
    for attr, name, value in [('name', 'description', description), ('property', 'og:title', title),
                              ('property', 'og:description', description), ('property', 'og:url', canonical),
                              ('name', 'twitter:title', title), ('name', 'twitter:description', description)]:
        tag = f'<meta {attr}="{name}" content="{escape(value, quote=True)}">'
        pattern = rf'<meta\b(?=[^>]*\b{attr}=["\']{re.escape(name)}["\'])[^>]*>'
        text, count = re.subn(pattern, lambda _: tag, text, flags=re.I)
        if count == 0:
            text = text.replace('</head>', tag + '</head>', 1)
    def structured(match):
        data = json.loads(match.group(2))
        if data.get('@type') != 'WebApplication':
            raise RuntimeError(f'Unexpected structured-data type: {rel}')
        # Rebuild stable schema keys; broad upstream translation also corrupts keys.
        data = {'@context': 'https://schema.org', '@type': 'WebApplication', 'name': title,
                'url': canonical, 'description': description, 'applicationCategory': 'UtilitiesApplication',
                'operatingSystem': 'Any', 'inLanguage': lang, 'isAccessibleForFree': True}
        body = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
        return match.group(1) + body + match.group(3)
    text = re.sub(r'(<script\b[^>]*type="application/ld\+json"[^>]*>)([\s\S]*?)(</script>)', structured, text)
    path.write_text(text, encoding='utf-8', newline='\n')
# These dates identify the changed Korean documents, not the current build time.
# The home gained static language links and clearer entry content on November 5.
last_modified = {ORIGIN+'/': '2026-11-05', ORIGIN+'/checkup': '2026-11-04', ORIGIN+'/mobile': '2026-11-29'}
last_modified.update({url(lang, 'mic.html'): '2026-11-14' for lang in LOCALES})
last_modified.update({url(lang, page): '2026-11-16' for lang in LOCALES for page in ['speaker.html', 'webcam.html']})
last_modified[ORIGIN+'/checkup'] = '2026-11-19'
last_modified[ORIGIN+'/'] = '2026-12-01'
last_modified[ORIGIN+'/mobile'] = '2026-12-01'
(ROOT / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{escape(address)}</loc>' + (f'<lastmod>{last_modified[address]}</lastmod>' if address in last_modified else '') + '</url>\n' for address in canonical_urls)
    + '</urlset>\n', encoding='utf-8', newline='\n')
print('Normalized canonical, reciprocal hreflang, localized summaries and structured-data keys on 117 core pages')
