// Replacement picks (AliExpress Affiliate) for the translated, non-Korean pages.
// Korean pages use recommend.js (Coupang Partners) instead. Shown on the full
// checkup only for items marked as a problem, and collapsed at the bottom of
// individual test pages. Every link is an attributed s.click.aliexpress.com URL.
(() => {
  'use strict';
  const lang = (document.documentElement.lang || '').toLowerCase();
  if (!lang || lang.startsWith('ko')) return;
  const A = 'https://s.click.aliexpress.com/e/';
  const DATA = {
    keyboard: [['budget', 'KM320 backlit keyboard + mouse set', '_c3Kw6ctP'], ['wireless', 'AULA F75 wireless mechanical keyboard', '_c3Q51LD7'], ['gaming', 'ATTACK SHARK X68HE magnetic keyboard', '_c3sVvahP']],
    mouse: [['quiet', 'UGREEN silent wireless mouse', '_c45EBl2H'], ['ergonomic', 'UGREEN vertical wireless mouse', '_c4XMmcXL'], ['gaming', 'Logitech G304 wireless gaming mouse', '_c3gFF2qv']],
    mic: [['budget', 'Haomuren USB condenser microphone', '_c3hAOTGt'], ['recording', 'FIFINE K688 USB/XLR microphone', '_c4S8Uc0N'], ['calls', 'JIAMQISHI EH02U headset with mic', '_c38pYCKh']],
    webcam: [['hd', 'UGREEN 1080p webcam with dual mics', '_c4PV7f41'], ['sharp', 'EMEET C960 2K autofocus webcam', '_c41WmlrJ'], ['light', 'LED monitor light bar', '_c3wjOnff']],
    speaker: [['desk', 'Xiaomi Redmi USB PC speaker', '_c2xSu6iD'], ['wired', 'KZ EDX Pro wired earphones', '_c3xlzEPL'], ['adapter', 'Essager USB sound card (3.5 mm)', '_c3zcxzRn']]
  };
  // [summary with {d}, button, disclosure, device labels, tags]
  const T = {
    en: ['Problem with your {d}? See replacement picks', 'View on AliExpress', 'As an AliExpress affiliate, we earn a commission on qualifying purchases. Prices and shipping vary by country; check the latest details on AliExpress.',
      {keyboard: 'keyboard', mouse: 'mouse', mic: 'microphone', webcam: 'webcam', speaker: 'speaker'},
      {budget: 'Budget', wireless: 'Wireless', gaming: 'Gaming', quiet: 'Quiet', ergonomic: 'Ergonomic', recording: 'Recording', calls: 'Calls', hd: 'Full HD', sharp: '2K', light: 'Lighting', desk: 'Desk', wired: 'Wired', adapter: 'Jack fix'}],
    ja: ['{d}に問題がありますか？ 交換用のおすすめ', 'AliExpressで見る', '当サイトはAliExpressアフィリエイトに参加しており、対象の購入で紹介料を受け取ります。価格と配送は国によって異なるため、最新情報はAliExpressでご確認ください。',
      {keyboard: 'キーボード', mouse: 'マウス', mic: 'マイク', webcam: 'Webカメラ', speaker: 'スピーカー'},
      {budget: 'お手頃', wireless: 'ワイヤレス', gaming: 'ゲーミング', quiet: '静音', ergonomic: 'エルゴノミクス', recording: '録音', calls: '通話', hd: 'フルHD', sharp: '2K', light: '照明', desk: 'デスク用', wired: '有線', adapter: '端子トラブルに'}],
    es: ['¿Problemas con tu {d}? Ver opciones de reemplazo', 'Ver en AliExpress', 'Como afiliados de AliExpress, recibimos una comisión por las compras que cumplen los requisitos. Los precios y el envío varían según el país; consulta los datos actualizados en AliExpress.',
      {keyboard: 'teclado', mouse: 'ratón', mic: 'micrófono', webcam: 'webcam', speaker: 'altavoz'},
      {budget: 'Económico', wireless: 'Inalámbrico', gaming: 'Gaming', quiet: 'Silencioso', ergonomic: 'Ergonómico', recording: 'Grabación', calls: 'Llamadas', hd: 'Full HD', sharp: '2K', light: 'Iluminación', desk: 'Escritorio', wired: 'Con cable', adapter: 'Arregla el conector'}],
    de: ['Probleme mit {d}? Ersatz-Empfehlungen ansehen', 'Bei AliExpress ansehen', 'Als AliExpress-Partner erhalten wir bei qualifizierten Käufen eine Provision. Preise und Versand unterscheiden sich je nach Land; aktuelle Angaben findest du bei AliExpress.',
      {keyboard: 'der Tastatur', mouse: 'der Maus', mic: 'dem Mikrofon', webcam: 'der Webcam', speaker: 'dem Lautsprecher'},
      {budget: 'Günstig', wireless: 'Kabellos', gaming: 'Gaming', quiet: 'Leise', ergonomic: 'Ergonomisch', recording: 'Aufnahme', calls: 'Telefonate', hd: 'Full HD', sharp: '2K', light: 'Beleuchtung', desk: 'Schreibtisch', wired: 'Kabelgebunden', adapter: 'Bei Buchsenproblemen'}],
    fr: ['Un problème avec votre {d} ? Voir des modèles de remplacement', 'Voir sur AliExpress', 'En tant qu’affilié AliExpress, nous percevons une commission sur les achats éligibles. Les prix et la livraison varient selon le pays ; vérifiez les informations à jour sur AliExpress.',
      {keyboard: 'clavier', mouse: 'souris', mic: 'micro', webcam: 'webcam', speaker: 'haut-parleur'},
      {budget: 'Petit prix', wireless: 'Sans fil', gaming: 'Gaming', quiet: 'Silencieuse', ergonomic: 'Ergonomique', recording: 'Enregistrement', calls: 'Appels', hd: 'Full HD', sharp: '2K', light: 'Éclairage', desk: 'Bureau', wired: 'Filaire', adapter: 'Prise défectueuse'}],
    pt: ['Problema com o seu {d}? Veja opções de substituição', 'Ver no AliExpress', 'Como afiliados do AliExpress, recebemos uma comissão por compras qualificadas. Preços e frete variam de acordo com o país; confira as informações atualizadas no AliExpress.',
      {keyboard: 'teclado', mouse: 'mouse', mic: 'microfone', webcam: 'webcam', speaker: 'alto-falante'},
      {budget: 'Econômico', wireless: 'Sem fio', gaming: 'Gamer', quiet: 'Silencioso', ergonomic: 'Ergonômico', recording: 'Gravação', calls: 'Chamadas', hd: 'Full HD', sharp: '2K', light: 'Iluminação', desk: 'Mesa', wired: 'Com fio', adapter: 'Conector com defeito'}],
    it: ['Problemi con {d}? Vedi i modelli sostitutivi', 'Vedi su AliExpress', 'In qualità di affiliati AliExpress riceviamo una commissione sugli acquisti idonei. Prezzi e spedizione variano in base al paese; verifica le informazioni aggiornate su AliExpress.',
      {keyboard: 'la tastiera', mouse: 'il mouse', mic: 'il microfono', webcam: 'la webcam', speaker: 'l’altoparlante'},
      {budget: 'Economico', wireless: 'Wireless', gaming: 'Gaming', quiet: 'Silenzioso', ergonomic: 'Ergonomico', recording: 'Registrazione', calls: 'Chiamate', hd: 'Full HD', sharp: '2K', light: 'Illuminazione', desk: 'Scrivania', wired: 'Con filo', adapter: 'Presa difettosa'}],
    nl: ['Problemen met je {d}? Bekijk vervangende modellen', 'Bekijk op AliExpress', 'Als AliExpress-affiliate ontvangen we een commissie op in aanmerking komende aankopen. Prijzen en verzending verschillen per land; controleer de actuele gegevens op AliExpress.',
      {keyboard: 'toetsenbord', mouse: 'muis', mic: 'microfoon', webcam: 'webcam', speaker: 'speaker'},
      {budget: 'Voordelig', wireless: 'Draadloos', gaming: 'Gaming', quiet: 'Stil', ergonomic: 'Ergonomisch', recording: 'Opnemen', calls: 'Bellen', hd: 'Full HD', sharp: '2K', light: 'Verlichting', desk: 'Bureau', wired: 'Bedraad', adapter: 'Kapotte aansluiting'}],
    id: ['Ada masalah dengan {d}? Lihat rekomendasi pengganti', 'Lihat di AliExpress', 'Sebagai afiliasi AliExpress, kami menerima komisi dari pembelian yang memenuhi syarat. Harga dan pengiriman berbeda di setiap negara; periksa info terbaru di AliExpress.',
      {keyboard: 'keyboard', mouse: 'mouse', mic: 'mikrofon', webcam: 'webcam', speaker: 'speaker'},
      {budget: 'Hemat', wireless: 'Nirkabel', gaming: 'Gaming', quiet: 'Senyap', ergonomic: 'Ergonomis', recording: 'Rekaman', calls: 'Panggilan', hd: 'Full HD', sharp: '2K', light: 'Pencahayaan', desk: 'Meja', wired: 'Kabel', adapter: 'Jack rusak'}],
    vi: ['{d} gặp sự cố? Xem gợi ý thay thế', 'Xem trên AliExpress', 'Chúng tôi là đối tác liên kết của AliExpress và nhận hoa hồng từ các đơn hàng đủ điều kiện. Giá và phí vận chuyển khác nhau tùy quốc gia; hãy kiểm tra thông tin mới nhất trên AliExpress.',
      {keyboard: 'Bàn phím', mouse: 'Chuột', mic: 'Micro', webcam: 'Webcam', speaker: 'Loa'},
      {budget: 'Giá rẻ', wireless: 'Không dây', gaming: 'Gaming', quiet: 'Yên tĩnh', ergonomic: 'Công thái học', recording: 'Thu âm', calls: 'Gọi điện', hd: 'Full HD', sharp: '2K', light: 'Chiếu sáng', desk: 'Để bàn', wired: 'Có dây', adapter: 'Lỗi cổng cắm'}],
    zh: ['{d}有问题？查看替换推荐', '在 AliExpress 查看', '本站参与 AliExpress 联盟计划，符合条件的购买会让我们获得佣金。价格和运费因国家/地区而异，请以 AliExpress 上的最新信息为准。',
      {keyboard: '键盘', mouse: '鼠标', mic: '麦克风', webcam: '摄像头', speaker: '扬声器'},
      {budget: '实惠', wireless: '无线', gaming: '游戏', quiet: '静音', ergonomic: '人体工学', recording: '录音', calls: '通话', hd: '全高清', sharp: '2K', light: '补光', desk: '桌面', wired: '有线', adapter: '接口故障'}],
    ru: ['Проблема с устройством «{d}»? Варианты для замены', 'Смотреть на AliExpress', 'Мы участвуем в партнёрской программе AliExpress и получаем комиссию с подходящих покупок. Цены и доставка зависят от страны — проверяйте актуальные данные на AliExpress.',
      {keyboard: 'клавиатура', mouse: 'мышь', mic: 'микрофон', webcam: 'веб-камера', speaker: 'динамик'},
      {budget: 'Недорого', wireless: 'Беспроводная', gaming: 'Игровая', quiet: 'Тихая', ergonomic: 'Эргономичная', recording: 'Запись', calls: 'Звонки', hd: 'Full HD', sharp: '2K', light: 'Подсветка', desk: 'Настольный', wired: 'Проводные', adapter: 'Если сломан разъём'}]
  };
  const [SUMMARY, BUTTON, DISCLOSURE, LABEL, TAG] = T[lang.slice(0, 2)] || T.en;

  const css = `.rec-wrap{margin:18px 0 0}.rec-card{background:var(--panel,#121923);border:1px solid var(--line,#273445);border-radius:16px;padding:16px 18px;margin-top:12px}
.rec-card h3{margin:0 0 8px;font-size:16px}
.rec-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:10px}
.rec-item{display:flex;flex-direction:column;gap:2px;background:var(--panel-2,#182230);border:1px solid var(--line,#273445);border-radius:12px;padding:12px}
.rec-item small{color:var(--accent,#6ee7b7);font-size:11.5px;font-weight:800}.rec-item b{font-size:14px;flex:1}
.rec-item a{margin-top:10px;display:block;text-align:center;padding:9px;border-radius:9px;font-size:13px;font-weight:800;text-decoration:none;background:var(--accent,#6ee7b7);color:#062217}
.rec-note{margin:10px 0 0;font-size:11.5px;color:var(--muted,#9aa8b8);line-height:1.6}
details.rec-details{margin-top:18px;background:var(--panel,#121923);border:1px solid var(--line,#273445);border-radius:16px;padding:4px 18px}
details.rec-details>summary{cursor:pointer;padding:12px 0;font-weight:800;list-style:none}details.rec-details>summary::-webkit-details-marker{display:none}
details.rec-details>summary::after{content:" ▾";color:var(--muted,#9aa8b8)}details.rec-details[open]>summary::after{content:" ▴"}
details.rec-details .rec-card{background:transparent;border:0;padding:0 0 14px;margin:0}`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  const summary = id => SUMMARY.replace('{d}', LABEL[id]);
  function block(id, withTitle) {
    const picks = DATA[id].map(([tag, name, code]) => `<div class="rec-item"><small>${esc(TAG[tag])}</small><b>${esc(name)}</b><a href="${A}${code}" target="_blank" rel="sponsored noopener">${esc(BUTTON)}</a></div>`).join('');
    return `<div class="rec-card" data-rec="${id}">${withTitle ? `<h3>${esc(summary(id))}</h3>` : ''}<div class="rec-grid">${picks}</div><p class="rec-note">${esc(DISCLOSURE)}</p></div>`;
  }

  const page = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
  if (DATA[page]) {
    const host = document.querySelector('section.toolbox');
    if (!host) return;
    const det = document.createElement('details');
    det.className = 'rec-details';
    det.innerHTML = `<summary>${esc(summary(page))}</summary>${block(page, false)}`;
    host.after(det);
    return;
  }
  if (page === 'checkup') {
    const list = document.getElementById('checklist');
    if (!list) return;
    const wrap = document.createElement('div');
    wrap.className = 'rec-wrap';
    wrap.setAttribute('aria-live', 'polite');
    list.after(wrap);
    const read = () => { try { return JSON.parse(window.DeviceStorage.getItem('pc-checkup-results-v1') || '{}') || {}; } catch (e) { return {}; } };
    const render = () => {
      const state = read();
      wrap.innerHTML = Object.keys(DATA).filter(id => state[id] === 'bad').map(id => block(id, true)).join('');
    };
    document.addEventListener('click', e => { if (e.target.closest('.pill')) setTimeout(render, 0); });
    render();
  }
})();
