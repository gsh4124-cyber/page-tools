"""Restore machine-readable locale metadata after historical text translation."""
from html import escape
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from locale_text import RUNTIME_LOCALES, localize_runtime, localize_text
from mic_guide import add_mic_guide
from output_guides import add_output_guide

ROOT = Path('dist')
ORIGIN = 'https://pc-checkup.pages.dev'
LOCALES = ['ko', 'en', 'ja', 'es', 'de', 'fr', 'pt', 'it', 'nl', 'id', 'vi', 'zh-CN', 'ru']
LANGUAGE_NAMES = {'ko':'한국어','en':'English','ja':'日本語','es':'Español','de':'Deutsch','fr':'Français',
                  'pt':'Português','it':'Italiano','nl':'Nederlands','id':'Bahasa Indonesia','vi':'Tiếng Việt',
                  'zh-CN':'简体中文','ru':'Русский'}
DIRECTORY_STYLE = '''<style id="language-directory-style">
footer>p,footer>details{width:min(1120px,calc(100% - 28px));margin-inline:auto}footer>.sister-links{margin-top:-12px}
.language-directory{margin-top:12px;text-align:start}.language-directory summary{width:fit-content;min-height:44px;padding:12px 0;cursor:pointer;font-size:13px}.language-directory nav{display:flex;flex-wrap:wrap;gap:4px}.language-directory a{display:inline-flex;align-items:center;min-height:44px;padding:8px 10px;border-radius:10px;color:inherit;font-size:12px;text-decoration:none}.language-directory a:hover,.language-directory a:focus-visible{background:var(--line)}.language-directory a[aria-current]{font-weight:800;text-decoration:underline}
#device-flow-guide .wrap{max-width:960px;text-align:start}#device-flow-guide p,#device-flow-guide dd{text-align:start;line-height:1.8;max-width:75ch}#device-flow-guide dd{margin:6px 0 20px;color:var(--muted)}#device-flow-guide dt{margin-top:20px;font-weight:750}#device-flow-guide ol,#device-flow-guide ul{padding-inline-start:1.4em;line-height:1.8}#device-flow-guide h2,#device-flow-guide h3{line-height:1.45;scroll-margin-top:100px}
.check-next{margin-top:16px;padding:4px 14px 10px;border:1px solid var(--line);border-radius:12px}.check-next summary{min-height:44px;padding:11px 0;cursor:pointer;font-weight:700}.check-next ol{margin:0 0 10px;padding-inline-start:1.4em;line-height:1.6}.check-next li+li{margin-top:6px}.check-next a{display:inline-flex;align-items:center;min-height:44px;color:var(--accent);text-decoration:underline;text-underline-offset:3px}
</style>'''
KOREAN_TOOL_TITLES = {
    'keyboard.html': '키보드 테스트 | 키 인식·동시입력 확인',
    'mouse.html': '마우스 더블클릭 테스트 | 버튼·휠·포인터 확인',
    'display.html': '모니터 불량화소 테스트 | 검은 점과 밝은 픽셀 확인',
    'speaker.html': '스피커 테스트 | 좌우 소리·헤드폰 확인',
    'mic.html': '마이크 테스트 | 실시간 입력 음량·파형 확인',
    'webcam.html': '웹캠 테스트 | 노트북 카메라 영상·해상도 확인',
}
KOREAN_NEXT_CHECKS = {
    'keyboard.html': ('키가 안 눌리거나 두 번 입력되나요?', (
        '검사 영역을 누른 뒤, 문제가 생긴 키를 짧게 한 번씩 눌렀다 떼세요. 한 번 누를 때 입력 건수가 몇 번 올라가는지 확인하세요.',
        '키를 길게 누르면 정상 상태에서도 반복 입력이 생길 수 있어요. 짧게 눌러도 두 번씩 들어올 때는 메모장에서도 같은 증상이 나타나는지 비교하세요.',
        '외장 키보드라면 다시 연결한 뒤 같은 키를 눌러 보세요. 가능하면 다른 USB 포트 또는 다른 키보드로 비교하세요.')),
    'mouse.html': ('한 번 눌렀는데 입력이 두 번 잡히나요?', (
        '검사 영역에서 왼쪽 버튼을 한 번씩 간격을 두고 눌러 숫자가 1씩 올라가는지 확인하세요.',
        '같은 증상이 반복되면 무선 마우스의 배터리나 수신기 연결을 확인하고, 다른 포트에서 다시 검사하세요.')),
    'display.html': ('화면에 점이나 얼룩이 보이나요?', (
        '검정·흰색·빨강·초록·파랑 화면을 차례로 띄워 같은 위치에서 계속 보이는지 확인하세요.',
        '화면 표면의 먼지를 확인한 뒤, 가능하면 다른 입력이나 케이블에서도 같은 위치에 나타나는지 비교하세요.')),
    'speaker.html': ('소리가 없거나 한쪽만 들리나요?', (
        '기기의 소리 설정에서 테스트하려는 스피커나 헤드폰을 출력 장치로 선택하고 음소거를 확인하세요.',
        '좌우 밸런스를 가운데로 맞춘 뒤 왼쪽·오른쪽을 각각 다시 재생하세요.')),
    'mic.html': ('마이크 입력이 잡히지 않나요?', (
        '기기의 소리 설정에서 테스트할 마이크를 입력 장치로 선택하고 마이크의 음소거를 확인하세요.',
        '브라우저의 마이크 권한을 확인한 뒤 검사를 다시 시작하세요. 표시된 장치 이름과 말할 때 파형을 함께 확인하세요.',
        '기기의 소리 설정에서도 입력 표시가 움직이지 않으면 연결과 음소거를 다시 확인하세요. 기기 설정에서는 반응한다면 다른 탭에서 마이크를 쓰고 있지는 않은지 확인하고 이 페이지에서 다시 검사하세요.')),
    'webcam.html': ('카메라 화면이 검게 나오나요?', (
        '카메라 가림막을 열고 영상 통화 앱처럼 카메라를 사용하는 다른 프로그램을 닫으세요.',
        '브라우저의 카메라 권한을 확인한 뒤 다시 시작하세요. 카메라가 여러 개면 목록에서 테스트할 장치를 선택하세요.')),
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

for lang in RUNTIME_LOCALES:
    for name in ['app.js', 'mobile.js']:
        script = ROOT / lang / name
        script.write_text(localize_runtime(script.read_text(encoding='utf-8'), lang), encoding='utf-8', newline='\n')

pages = sorted(ROOT.rglob('*.html'))
canonical_urls = []
translated_urls = []
for path in pages:
    rel = path.relative_to(ROOT)
    lang = rel.parts[0] if len(rel.parts) > 1 else 'ko'
    if lang not in LOCALES:
        raise RuntimeError(f'Unexpected core locale: {rel}')
    text = path.read_text(encoding='utf-8')
    if lang not in {'ko', 'en'}:
        localized = localize_text(text, lang)
        if path.name == 'keyboard.html':
            localized = localize_runtime(localized, lang)
        if localized != text:
            translated_urls.append(url(lang, path.name))
        text = localized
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
    if lang == 'ko':
        privacy += (f'<p class="sister-links"><a href="https://gsh4124-cyber.github.io/" style="{link_style}">생활 계산기</a>'
                    f' · <a href="https://random-ppobgi.pages.dev/" style="{link_style}">랜덤뽑기</a></p>')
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
        text = re.sub(r'<title>[\s\S]*?</title>', '<title>휴대폰 터치 테스트·PC 점검과 모니터 검사 | DEVICE CHECKUP</title>', text, count=1)
        text = re.sub(r'<h1>[\s\S]*?</h1>', '<h1>기기 점검<br>PC·휴대폰 5분 검사</h1>', text, count=1)
        text = re.sub(r'(<section class="hero">[\s\S]*?<p>)[\s\S]*?(</p>)', r'\1휴대폰 터치 테스트와 모니터 불량화소 검사, PC 키보드와 마이크 점검을 설치 없이 시작하세요. 기기에 맞는 점검을 선택하면 항목별 확인 방법을 안내해요.\2', text, count=1)
        text = text.replace('<a class="card device-card" href="mobile.html">',
                            '<a class="card device-card" href="/mobile#mobile-tests">', 1)
        symptoms = {
            'touch': '터치 테스트 · 안 눌리는 곳 찾기',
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
            'keyboard.html': '키 입력이 빠지거나 두 번 잡혀요',
            'mic.html': '마이크가 안 잡혀요',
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
        heading = {'checkup.html': 'PC·노트북 기기 점검', 'mobile.html': '휴대폰 터치 테스트와 기기 점검'}[path.name]
        page_title = ('중고 노트북 점검 | 키보드·화면·마이크 테스트 - DEVICE CHECKUP'
                      if path.name == 'checkup.html' else '터치 테스트 | 휴대폰 터치 안 되는 곳·멀티터치 확인 - DEVICE CHECKUP')
        text = re.sub(r'<title>[\s\S]*?</title>', lambda _: f'<title>{page_title}</title>', text, count=1)
        text = re.sub(r'<h1>[\s\S]*?</h1>', f'<h1>{heading}</h1>', text, count=1)
        if path.name == 'checkup.html':
            text = re.sub(r'(<section class="tool-head">[\s\S]*?<p\b[^>]*>)[\s\S]*?(</p>)', r'\1중고 노트북 구매 전 키보드·화면·스피커·마이크·카메라를 직접 확인하고 결과를 기록하세요. 설치·가입 없이 무료로 사용할 수 있으며, 미확인 항목은 정상과 구별합니다.\2', text, count=1)
        else:
            text = re.sub(
                r'(<p class="section-intro">)[\s\S]*?(</p>)',
                r'\g<1>아이폰·갤럭시에서 터치 테스트를 열고 화면을 손가락으로 훑어 보세요. 검사 후 104칸 중 터치가 빠진 위치와 동시에 인식된 최대 손가락 수를 확인할 수 있어요.\g<2>',
                text, count=1,
            )
            tests = {
                'touch': '터치 테스트', 'display': '화면·불량화소', 'camera': '카메라',
                'mic': '마이크', 'speaker': '스피커', 'motion': '진동·화면 회전',
            }
            for test in tests:
                card_heading = f'data-test-card="{test}"><div><h3>'
                text = text.replace(card_heading, f'data-test-card="{test}"><div><h3 id="{test}-test" tabindex="-1">', 1)
            shortcuts = ''.join(f'<a href="#{test}-test">{label}</a>' for test, label in tests.items())
            shortcut_nav = f'<nav class="mobile-test-shortcuts" id="mobile-tests" aria-label="휴대폰 개별 검사" tabindex="-1">{shortcuts}</nav>'
            progress = '<div class="mobile-progress-card">'
            text = text.replace(progress, shortcut_nav + progress, 1)
            result_actions = '</div><div class="mobile-result-actions" data-test="touch">'
            touch_review = Path(__file__).with_name('touch_review_ko.html').read_text(encoding='utf-8')
            if text.count(result_actions) != 1:
                raise RuntimeError('Missing mobile touch result area')
            text = text.replace(result_actions, touch_review + result_actions, 1)
        guide = Path(__file__).with_name('search_' + path.stem + '_ko.html').read_text(encoding='utf-8')
        if 'id="device-flow-guide"' not in text:
            text = text.replace('</main>', guide + '</main>', 1)
    if lang == 'ko' and path.name in KOREAN_TOOL_TITLES:
        page_title = KOREAN_TOOL_TITLES[path.name] + ' - DEVICE CHECKUP'
        text = re.sub(r'<title>[\s\S]*?</title>', lambda _: f'<title>{page_title}</title>', text, count=1)
        title, steps = KOREAN_NEXT_CHECKS[path.name]
        items = ''.join(f'<li>{escape(step)}</li>' for step in steps)
        next_check = (f'<details class="check-next"><summary>{escape(title)}</summary><ol>{items}</ol>'
                      '<a href="/checkup#checklist">PC 전체 점검에 결과 기록</a></details>')
        text, inserted = re.subn(
            r'(<section\b[^>]*\bclass="toolbox"[^>]*>[\s\S]*?)(</section>)',
            lambda match: match[1] + next_check + match[2], text, count=1,
        )
        if inserted != 1:
            raise RuntimeError(f'Missing tool result area for {rel}')
    if lang == 'ko' and path.name == 'display.html':
        comparison = Path(__file__).with_name('search_display_ko.html').read_text(encoding='utf-8')
        text = text.replace('</main>', comparison + '</main>', 1)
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
last_modified[ORIGIN+'/mobile'] = '2026-12-13'
last_modified.update({url('ko', page): '2026-12-08' for page in KOREAN_NEXT_CHECKS})
last_modified.update({address: '2026-12-08' for address in translated_urls})
last_modified[ORIGIN+'/'] = '2026-12-13'
last_modified.update({url('ko', page): '2026-12-09' for page in ('keyboard.html', 'mic.html')})
last_modified[ORIGIN+'/'] = '2026-12-28'
last_modified.update({url('ko', page): '2026-12-28' for page in ('checkup.html', 'mobile.html', 'display.html')})
(ROOT / 'sitemap.xml').write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + ''.join(f'  <url><loc>{escape(address)}</loc>' + (f'<lastmod>{last_modified[address]}</lastmod>' if address in last_modified else '') + '</url>\n' for address in canonical_urls)
    + '</urlset>\n', encoding='utf-8', newline='\n')
print('Normalized canonical, reciprocal hreflang, localized summaries and structured-data keys on 117 core pages')
