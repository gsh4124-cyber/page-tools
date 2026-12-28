import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGINS = new Set([
  "https://gsh4124-cyber.github.io",
  "https://bible-reader-1iz.pages.dev",
]);
const RPC_PATH = "/rest/v1/rpc/increment_bible_page_view";

// Referral counts are isolated from the original Bible counter.
const products = new Map([
  ["https://gsh4124-cyber.github.io","calc"],
  ["https://pc-checkup.pages.dev","device"],
  ["https://random-ppobgi.pages.dev","picker"],
  ["https://bible-reader-1iz.pages.dev","bible"],
]);
const sources = new Set(["chatgpt","perplexity","claude","gemini","copilot","grok"]);
function response(status: number, origin = "") {
  const headers = new Headers({
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  if (products.has(origin)) {
    headers.set("access-control-allow-origin", origin);
    headers.set("vary", "Origin");
  }
  return new Response(null, { status, headers });
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";

  const referral = new URL(req.url).searchParams.get("event") === "ai_entry";
  const allowed = referral ? products.has(origin) : ALLOWED_ORIGINS.has(origin);
  if (req.method === "OPTIONS") {
    if (!allowed) return response(403);
    const res = response(204, origin);
    res.headers.set("access-control-allow-methods", "POST, OPTIONS");
    res.headers.set("access-control-allow-headers", "content-type");
    res.headers.set("access-control-max-age", "86400");
    return res;
  }

  if (req.method !== "POST") return response(405, origin);
  if (!allowed) return response(403);

  let path = RPC_PATH, payload = "{}";
  if (referral) {
    if (/bot|crawler|spider|Headless|Playwright/i.test(req.headers.get("user-agent") || "")) return response(403,origin);
    if (!/^text\/plain(?:;|$)/i.test(req.headers.get("content-type") || "") ||
        !/^(?:[1-9]|1[0-2])$/.test(req.headers.get("content-length") || "")) return response(400, origin);
    const source = await req.text();
    if (!sources.has(source)) return response(400,origin);
    path = "/rest/v1/rpc/count_ai_entry";
    payload = JSON.stringify({p_product: products.get(origin), p_source: source});
  }
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return response(503, origin);

  try {
    const rpc = await fetch(`${supabaseUrl}${path}`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        "content-type": "application/json",
      },
      body: payload,
    });
    if (!rpc.ok) return response(503, origin);
    return response(204, origin);
  } catch {
    return response(503, origin);
  }
});
