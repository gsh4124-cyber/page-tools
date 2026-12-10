// 읽는 중 위로 살짝 올리면 나타나는 장 이동 막대.
// 장 중간에서도 이전·다음 장, 책·장 선택, 검색을 맨 위로 돌아가지 않고 쓸 수 있게 한다.
// 기존 버튼(#prevChapterTitle, #nextChapterTitle, #chapterTitle, #searchToggle)을 그대로 눌러 주므로
// 이동·기록·번역 규칙은 기존 코드가 그대로 처리한다.
(() => {
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();
  ready(() => {
    const title = document.getElementById('chapterTitle');
    const prev = document.getElementById('prevChapterTitle');
    const next = document.getElementById('nextChapterTitle');
    const heading = document.querySelector('.chapter-heading');
    const topbar = document.querySelector('.topbar');
    if (!title || !prev || !next || !heading || !topbar) return;

    // 넓은 화면 왼쪽의 서비스 이름. 화면 언어의 제목(h1)을 그대로 쓴다.
    const name = document.getElementById('reader-service-title')?.textContent.trim();
    if (name && !topbar.querySelector('.rb-brand')) {
      const lang = document.documentElement.lang;
      const brand = document.createElement('a');
      brand.className = 'rb-brand';
      brand.href = ['en','fr','de','zh','ru','la','pt','ar'].includes(lang) ? `/${lang}/` : '/';
      brand.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M16 4v7l1.5-1.2L19 11V4" fill="#b8913f"/></svg>';
      brand.append(name);
      topbar.append(brand);
    }

    const bar = document.createElement('nav');
    bar.className = 'reading-bar';
    bar.setAttribute('aria-label', document.documentElement.lang === 'ko' ? '장 이동' : 'Chapter');
    bar.innerHTML = '<button type="button" class="rb-prev" tabindex="-1"><span aria-hidden="true">←</span></button>'
      + '<button type="button" class="rb-title" tabindex="-1"><span></span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'
      + '<button type="button" class="rb-next" tabindex="-1"><span aria-hidden="true">→</span></button>'
      + '<button type="button" class="rb-search" tabindex="-1"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>';
    document.body.append(bar);
    const [bPrev, bTitle, bNext, bSearch] = bar.querySelectorAll('button');
    const label = el => (el.getAttribute('aria-label') || el.textContent || '').replace(/[←→]/g, '').trim();

    const sync = () => {
      bTitle.firstChild.textContent = title.textContent.trim();
      bTitle.setAttribute('aria-label', title.textContent.trim());
      bPrev.setAttribute('aria-label', label(prev));
      bNext.setAttribute('aria-label', label(next));
      bSearch.setAttribute('aria-label', label(document.getElementById('searchToggle') || bSearch) || 'Search');
      bPrev.disabled = prev.disabled; bNext.disabled = next.disabled;
    };
    sync();
    const watch = new MutationObserver(sync);
    [title, prev, next].forEach(el => watch.observe(el, { childList: true, characterData: true, subtree: true, attributes: true }));

    const instantTop = () => window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
    let shown = false;
    const show = on => {
      if (on === shown) return;
      shown = on;
      bar.classList.toggle('on', on);
      bar.querySelectorAll('button').forEach(b => b.tabIndex = on ? 0 : -1);
    };
    bPrev.addEventListener('click', () => { show(false); prev.click(); });
    bNext.addEventListener('click', () => { show(false); next.click(); });
    bTitle.addEventListener('click', () => { show(false); instantTop(); requestAnimationFrame(() => title.click()); });
    bSearch.addEventListener('click', () => {
      show(false); instantTop();
      const toggle = document.getElementById('searchToggle'), input = document.getElementById('searchInput');
      requestAnimationFrame(() => { if (!topbar.classList.contains('search-open') && toggle) toggle.click(); input?.focus(); });
    });

    // 다른 창이 열려 있거나 집중 읽기 중이면 막대를 띄우지 않는다.
    // 책·장 선택 창처럼 닫혀 있어도 문서에 남는 창이 있어, 실제로 화면에 보이는 것만 센다.
    const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const blocked = () => document.querySelector('.reader-focus')
      || [...document.querySelectorAll('dialog[open], .selection-note-backdrop, [role="dialog"]')].some(visible)
      || topbar.classList.contains('search-open');
    let lastY = scrollY, raf = 0;
    const update = () => {
      raf = 0;
      const y = scrollY, dy = y - lastY;
      if (Math.abs(dy) < 6) return;
      lastY = y;
      const stickyTop = getComputedStyle(topbar).position === 'sticky' ? Math.max(0, topbar.getBoundingClientRect().bottom) : 0;
      bar.style.setProperty('--rb-top', stickyTop + 'px');
      const headingGone = heading.getBoundingClientRect().bottom < stickyTop + 8;
      const end = document.querySelector('.chapter-nav');
      const nearEnd = end && end.getBoundingClientRect().top < innerHeight;
      show(dy < 0 && headingGone && !nearEnd && !blocked());
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });
  });
})();
