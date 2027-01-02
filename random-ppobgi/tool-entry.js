(() => {
  'use strict';
  // Keyword landing pages (/ladder/, /roulette/ ...) link here with a hash
  // so the visitor lands on the matching game or tool, ready to start.
  const TOOLS = { '#teams': 'team', '#team': 'team', '#order': 'order', '#dice': 'dice', '#coin': 'coin', '#yut': 'yut' };
  const METHODS = ['ladder', 'wheel', 'lot', 'pinball', 'race', 'capsule', 'slot', 'bomb'];
  const korean = document.documentElement.lang === 'ko';
  function openTool(tool) {
    const trigger = document.getElementById('showTools');
    const tab = document.querySelector(`#gameTools [data-tool="${tool}"]`);
    if (!trigger || !tab) return null;
    if (trigger.getAttribute('aria-pressed') !== 'true') trigger.click();
    tab.click();
    return tab;
  }

  function focusAndScroll(control, section = control, block = 'start') {
    requestAnimationFrame(() => {
      control?.focus({preventScroll: true});
      section?.scrollIntoView({block});
    });
  }

  function fillNumberExample() {
    const settings = window.RandomPickerSettings;
    const applied = settings?.apply({
      ...settings.capture(), method: 'lot', inputMode: 'number',
      totalPeople: 30, pickCount: 3, resultMode: 'winner'
    });
    if (applied) {
      document.getElementById('showPicker')?.click();
      focusAndScroll(document.getElementById('pickBtn'), undefined, 'nearest');
    }
  }

  function fillOrderExample() {
    if (!openTool('order')) return;
    const names = document.getElementById('orderNames');
    if (names && !names.value.trim()) names.value = '가람\n나래\n다온';
    focusAndScroll(document.getElementById('makeOrder'), undefined, 'nearest');
  }
  function openLinkedTool() {
    const method = location.hash.slice(1);
    if (korean && method === 'example-order') {
      fillOrderExample();
      return;
    }
    if (method === 'number' || (!method && /^\/number\/?$/.test(location.pathname))) {
      const total = document.getElementById('totalPeople');
      if (!total) return;
      document.getElementById('numberTab')?.click();
      document.querySelector('.methods [data-method="wheel"]')?.click();
      if (method === 'number') focusAndScroll(total, total.closest('#totalField'));
      return;
    }
    if (METHODS.includes(method)) {
      const button = document.querySelector(`.methods [data-method="${method}"]`);
      if (!button) return;
      button.click();
      focusAndScroll(button, document.querySelector('.method-top') || button);
      return;
    }
    const tool = TOOLS[location.hash];
    if (!tool) return;
    const tab = openTool(tool);
    if (tab) focusAndScroll(tab, document.getElementById('gameTools'));
  }
  // The quick-link row shares this class, so match the example group by its role.
  const examples = document.querySelector('.picker-examples[role="group"]');
  if (korean) {
    examples?.querySelector('[data-example="number"]')?.addEventListener('click', fillNumberExample);
    examples?.querySelector('[data-example="order"]')?.addEventListener('click', fillOrderExample);
  } else {
    examples?.remove();
  }
  window.addEventListener('hashchange', openLinkedTool);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', openLinkedTool, {once: true});
  } else {
    openLinkedTool();
  }
})();
