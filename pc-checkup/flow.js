// 사용 동선 보조: 빌드의 polish_ui 단계가 모든 언어 페이지에 넣는다.
// 1) 휴대폰 머리글의 '검사 목록' 버튼: 페이지의 기존 메뉴 링크(언어별로 이미 번역됨)를 펼쳐 보여 준다.
// 2) 전체 점검 페이지에서 진행률 카드가 화면 밖으로 나가면 머리글 아래에 진행률 한 줄을 띄운다.
(() => {
  const LABEL = { ko: '검사 목록', en: 'Tests', ja: 'テスト一覧', es: 'Pruebas', de: 'Tests', fr: 'Tests', pt: 'Testes',
    it: 'Test', nl: 'Tests', id: 'Tes', vi: 'Kiểm tra', 'zh-CN': '检测列表', zh: '检测列表', ru: 'Тесты' };
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();
  ready(() => {
    const header = document.querySelector('header');
    const nav = header && header.querySelector('.navlinks');
    const lang = document.documentElement.lang || 'ko';
    const label = LABEL[lang] || LABEL[lang.split('-')[0]] || LABEL.en;

    if (nav && !header.querySelector('.flow-menu-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'flow-menu-toggle';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'flowMenu');
      toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg><span></span>';
      toggle.querySelector('span').textContent = label;
      const menu = document.createElement('nav');
      menu.id = 'flowMenu';
      menu.className = 'flow-menu';
      menu.hidden = true;
      menu.setAttribute('aria-label', label);
      const here = location.pathname.replace(/index\.html$/, '');
      [...nav.querySelectorAll('a')].forEach(a => {
        const link = a.cloneNode(true);
        link.removeAttribute('id');
        if (new URL(link.href, location.href).pathname.replace(/index\.html$/, '') === here) link.setAttribute('aria-current', 'page');
        menu.append(link);
      });
      const wrap = header.querySelector('.nav') || header;
      const picker = wrap.querySelector('.language-picker');
      (picker || nav).before(toggle);
      header.append(menu);
      // 휴대폰에서는 언어 선택을 메뉴 맨 아래로 옮겨 머리글에 이름과 '검사 목록'만 남긴다.
      if (picker) {
        const home = picker.parentElement, after = picker.nextSibling;
        const phone = matchMedia('(max-width:860px)');
        const place = () => { if (phone.matches) { if (picker.parentElement !== menu) menu.append(picker); } else if (picker.parentElement !== home) home.insertBefore(picker, after); };
        place();
        phone.addEventListener ? phone.addEventListener('change', place) : phone.addListener(place);
      }
      const setOpen = open => { menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); };
      toggle.addEventListener('click', () => setOpen(menu.hidden));
      document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); } });
    }

    const card = document.querySelector('.mobile-progress-card, .progress-card');
    const text = document.getElementById('mobileProgressText') || document.getElementById('checkProgress');
    const fill = document.getElementById('mobileProgressBar') || document.getElementById('checkProgressBar');
    if (!card || !text || !fill || !header) return;
    const strip = document.createElement('div');
    strip.className = 'flow-progress';
    strip.setAttribute('aria-hidden', 'true');
    strip.innerHTML = '<button type="button" class="flow-progress-main" tabindex="-1"><b></b><i><s></s></i></button>';
    const next = document.getElementById('nextCheck');
    let nextCopy = null;
    if (next) {
      nextCopy = document.createElement('button');
      nextCopy.type = 'button';
      nextCopy.className = 'flow-progress-next';
      nextCopy.tabIndex = -1;
      strip.append(nextCopy);
      nextCopy.addEventListener('click', () => next.click());
    }
    document.body.append(strip);
    strip.querySelector('.flow-progress-main').addEventListener('click', () => card.scrollIntoView({ block: 'center' }));
    const sync = () => {
      strip.querySelector('b').textContent = text.textContent.trim();
      strip.querySelector('s').style.width = fill.style.width || getComputedStyle(fill).width;
      if (nextCopy) { nextCopy.textContent = next.textContent.trim(); nextCopy.disabled = next.disabled; }
    };
    sync();
    const watch = new MutationObserver(sync);
    [text, fill, next].filter(Boolean).forEach(el => watch.observe(el, { childList: true, characterData: true, subtree: true, attributes: true }));
    let raf = 0;
    const place = () => {
      raf = 0;
      const top = header.getBoundingClientRect().bottom;
      strip.style.top = Math.max(0, top) + 'px';
      const gone = card.getBoundingClientRect().bottom < top;
      const layerOpen = [...document.querySelectorAll('[id$="Layer"], dialog[open]')].some(el => el.getClientRects().length && getComputedStyle(el).display !== 'none' && !el.hidden);
      strip.classList.toggle('on', gone && !layerOpen);
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(place); }, { passive: true });
    addEventListener('resize', place);
    place();
  });
})();
