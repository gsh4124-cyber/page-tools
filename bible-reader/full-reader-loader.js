(() => {
  const parts = location.pathname.split('/').filter(Boolean);
  const onProjectPages = location.hostname === 'gsh4124-cyber.github.io' && parts[0] === 'bible-reader';
  const candidate = onProjectPages ? parts[1] : parts[0];
  const lang = ['en','fr','de','zh','ru','la','pt','ar'].includes(candidate) ? candidate : 'ko';
  const defaults = {ko:'krv1961',en:'kjv',fr:'lsg',de:'luth1912',zh:'cuv',ru:'synodal',la:'vulg',pt:'almeida1819',ar:'svd'};
  const allowed = new Set(['krv1961','kjv','web','asv','lsg','luth1912','cuv','synodal','vulg','almeida1819','svd']);
  const seo = {
    en:{title:'Free Online Bible Reader · KJV and Public-Domain Translations',description:'Read and compare public-domain Bible translations in a clean, comfortable online Bible reader.'},
    fr:{title:'Bible Louis Segond en ligne | Lire et rechercher un verset (1910)',description:'Lisez la Bible Louis Segond 1910 en français. Ouvrez Jean 3:16, le Psaume 23 ou Genèse 1, puis comparez un passage dans deux traductions.'},
    de:{title:'Kostenlose Online-Bibel · Lutherbibel 1912',description:'Lutherbibel 1912 und weitere gemeinfreie Bibelübersetzungen online lesen und vergleichen.'},
    zh:{title:'在线圣经阅读 · 和合本对照',description:'在线阅读和对照和合本及其他已确认可再分发的圣经译本。'},
    ru:{title:'Библия онлайн — Синодальный перевод | Поиск по стихам',description:'Читайте Библию в Синодальном переводе, находите стихи по книге, главе и номеру стиха. Откройте Ин. 3:16 или начало книги Бытие и сравните переводы.'},
    la:{title:'Biblia Sacra online · Vulgata',description:'Vulgatam et alias Bibliorum editiones publici dominii lege atque compara.'},
    pt:{title:'Bíblia online grátis · Almeida 1819',description:'Leia e compare a Bíblia Almeida 1819 e outras traduções bíblicas em domínio público.'},
    ar:{title:'الكتاب المقدس على الإنترنت · ترجمة فان دايك',description:'اقرأ وقارن ترجمة فان دايك وترجمات الكتاب المقدس المتاحة لإعادة التوزيع.'}
  };
  const failure = {
    ko:['성경 읽기','불러오지 못했습니다.','메인 성경 리더 열기'],
    en:['Bible Reader','Loading failed.','Open the main reader'],
    fr:['Bible en ligne','Échec du chargement.','Ouvrir le lecteur principal'],
    de:['Online-Bibel','Laden fehlgeschlagen.','Hauptleser öffnen'],
    zh:['在线圣经','加载失败。','打开主阅读器'],
    ru:['Библия онлайн','Не удалось загрузить.','Открыть основной ридер'],
    la:['Biblia Sacra','Oneratio defecit.','Lectorem principalem aperi'],
    pt:['Bíblia online','Falha ao carregar.','Abrir o leitor principal'],
    ar:['الكتاب المقدس','تعذر التحميل.','فتح القارئ الرئيسي']
  };
  const base = onProjectPages ? '/bible-reader/' : '/';

  let selected = defaults[lang] || 'krv1961';
  try {
    const saved = localStorage.getItem('bible-reader-translation');
    if (allowed.has(saved)) selected = saved;
    else localStorage.setItem('bible-reader-translation', selected);
  } catch (_) {}

  fetch(`${base}index.html`, {cache:'no-store'})
    .then(r => { if(!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then(html => {
      const canonical = `https://bible-reader-1iz.pages.dev/${lang === 'ko' ? '' : lang + '/'}`;
      const bootstrap = `<script>window.__BIBLE_LANG__=${JSON.stringify(lang)};window.__BIBLE_TRANSLATION__=${JSON.stringify(selected)};</`+`script>`;
      html = html
        .replace(/<!-- initial-scripture:start -->[\s\S]*?<!-- initial-scripture:end -->/, '<div id="singleReader"><div id="status" class="status">Loading Scripture…</div><button id="reloadChapter" type="button" hidden>Retry loading passage</button><article id="verses" class="verses"></article></div>')
        .replace(/<!-- ko-reader-guide:start -->[\s\S]*?<!-- ko-reader-guide:end -->/, '')
        .replace(/<html lang="[^"]*"(?: dir="[^"]*")?>/i, `<html lang="${lang}" dir="ltr">`)
        .replace('<head>', `<head><base href="${base}">${bootstrap}`)
        .replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
      if (seo[lang]) {
        html = html
          .replace(/<title>[^<]*<\/title>/i, `<title>${seo[lang].title}</title>`)
          .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${seo[lang].description}" />`);
      }
      const summary = seo[lang] || {title:'Bible Reader',description:''};
      const escapeAttribute = value => value.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
      const ogLocales = {en:'en_US',fr:'fr_FR',de:'de_DE',zh:'zh_CN',ru:'ru_RU',la:'la',pt:'pt_PT',ar:'ar_AR'};
      for (const [key,value] of [['og:site_name',summary.title.split('·')[0].trim()],['og:title',summary.title],['og:description',summary.description],['og:url',canonical],['og:locale',ogLocales[lang] || lang]]) {
        html = html.replace(new RegExp(`<meta property="${key}" content="[^"]*"\\s*\\/?>`,'i'), () => `<meta property="${key}" content="${escapeAttribute(value)}" />`);
      }
      html = html.replace(/<script id="reader-schema" type="application\/ld\+json">([\s\S]*?)<\/script>/, (_,json) => {
        const data=JSON.parse(json);
        const app=data['@graph'].find(item=>item['@type']==='WebApplication');
        Object.assign(app,{name:summary.title.split('·')[0].trim(),url:canonical,description:summary.description,inLanguage:lang});
        return '<script id="reader-schema" type="application/ld+json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'<'+ '/script>';
      });
      const guide = document.getElementById('french-passages') || document.getElementById('russian-passages');
      document.open();
      // Blocking reader scripts can delay the creation of <main>.
      if (guide) document.addEventListener('DOMContentLoaded', () => {
        document.querySelector('main')?.append(guide);
      }, {once:true});
      document.write(html);
      document.close();
    })
    .catch(err => {
      console.error(err);
      const [title,message,link] = failure[lang] || failure.en;
      document.documentElement.dir='ltr';
      document.body.innerHTML=`<main style="font-family:system-ui;padding:32px"><h1>${title}</h1><p>${message} <a href="${base}">${link}</a></p></main>`;
    });
})();
