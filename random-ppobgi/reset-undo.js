// 초기화 되돌리기: 머리글의 초기화는 확인 없이 입력한 이름까지 지우므로,
// 지우기 직전 상태를 기억해 두었다가 몇 초 동안 되돌릴 수 있게 한다.
(() => {
  const TEXT = {
    ko: ['초기화했어요', '되돌리기'], en: ['Reset done', 'Undo'], ja: ['リセットしました', '元に戻す'],
    es: ['Reiniciado', 'Deshacer'], zh: ['已重置', '撤销'], fr: ['Réinitialisé', 'Annuler'],
    de: ['Zurückgesetzt', 'Rückgängig'], pt: ['Redefinido', 'Desfazer'], id: ['Sudah diatur ulang', 'Urungkan'],
    hi: ['रीसेट हो गया', 'पूर्ववत करें'], pl: ['Zresetowano', 'Cofnij'], it: ['Reimpostato', 'Annulla'],
    nl: ['Gereset', 'Ongedaan maken'], tr: ['Sıfırlandı', 'Geri al'], vi: ['Đã đặt lại', 'Hoàn tác'],
    th: ['รีเซ็ตแล้ว', 'เลิกทำ'], ar: ['تمت إعادة الضبط', 'تراجع']
  };
  const $ = id => document.getElementById(id);
  const FIELDS = ['totalPeople', 'pickCount', 'names', 'customResults', 'resultMode', 'bombSeconds'];
  const DEFAULTS = { totalPeople: '8', pickCount: '1', names: '', customResults: '', resultMode: 'winner', bombSeconds: '60' };
  let saved = null, toast = null, timer = 0;

  const snapshot = () => {
    const values = {};
    FIELDS.forEach(id => { if ($(id)) values[id] = $(id).value; });
    return {
      values,
      method: document.querySelector('.method.active')?.dataset.method || 'ladder',
      nameMode: !!$('nameTab')?.classList.contains('active')
    };
  };
  const changed = s => s.method !== 'ladder' || s.nameMode || FIELDS.some(id => id in s.values && s.values[id] !== DEFAULTS[id]);

  const restore = s => {
    document.querySelector(`.method[data-method="${s.method}"]`)?.click();
    (s.nameMode ? $('nameTab') : $('numberTab'))?.click();
    FIELDS.forEach(id => {
      const el = $(id);
      if (!el || !(id in s.values)) return;
      el.value = s.values[id];
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  };

  const hide = () => { clearTimeout(timer); if (toast) toast.classList.remove('on'); saved = null; };
  const show = () => {
    const lang = (document.documentElement.lang || 'ko').toLowerCase().split('-')[0];
    const [msg, undo] = TEXT[lang] || TEXT.en;
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'reset-undo';
      toast.setAttribute('role', 'status');
      toast.innerHTML = '<span></span><button type="button"></button>';
      toast.querySelector('button').addEventListener('click', () => { const s = saved; hide(); if (s) restore(s); });
      document.body.append(toast);
    }
    toast.querySelector('span').textContent = msg;
    toast.querySelector('button').textContent = undo;
    toast.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(hide, 7000);
  };

  // 앱의 초기화 처리보다 먼저(캡처 단계) 상태를 기억한다.
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#resetBtn')) return;
    const s = snapshot();
    if (!changed(s)) return;
    saved = s;
    setTimeout(show, 0);
  }, true);
})();
