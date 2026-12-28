// Count recognizable AI referrals only. Do not send paths, query strings or IDs.
(() => {
  if (window.__moaReferralChecked || window.top !== window ||
      !['gsh4124-cyber.github.io','bible-reader-1iz.pages.dev','pc-checkup.pages.dev','random-ppobgi.pages.dev'].includes(location.hostname) ||
      location.protocol !== 'https:' || navigator.webdriver || navigator.globalPrivacyControl ||
      /bot|crawler|spider|headless|playwright/i.test(navigator.userAgent)) return;
  window.__moaReferralChecked = true;
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav && nav.type !== 'navigate') return;
    const query = new URLSearchParams(location.search);
    if (['qa','code','access_token','refresh_token'].some(key=>query.has(key))) return;
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && (ref.hostname === location.hostname || ref.protocol !== 'https:')) return;
    const hosts = [
      ['chatgpt','chatgpt.com','chat.openai.com'],
      ['perplexity','perplexity.ai'], ['claude','claude.ai'],
      ['gemini','gemini.google.com'], ['copilot','copilot.microsoft.com'], ['grok','grok.com']
    ];
    const tag = (query.get('utm_source') || '').trim().toLowerCase();
    const matched = hosts.find(([, ...domains])=>ref && domains.some(d=>ref.hostname===d || ref.hostname.endsWith('.'+d)))
      || (!ref && tag && hosts.find(row=>row.includes(tag)));
    if (!matched) return;
    fetch('https://afiqaibosavbjzkffggr.supabase.co/functions/v1/bible-page-view?event=ai_entry',{
      method:'POST',body:matched[0],credentials:'omit',referrerPolicy:'no-referrer',
      cache:'no-store',redirect:'error',keepalive:true
    }).catch(()=>{});
  } catch { /* A blocked counter must never interrupt a tool. */ }
})();
