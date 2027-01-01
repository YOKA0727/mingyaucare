// 留言通知的轉送站，放在 Cloudflare Workers（免費方案：每天 10 萬次，超過只會停到隔天，不會收費）。
// 瀏覽器不准網頁直接把通知交給 Apple、Google，所以手機先交給這裡，這裡原封不動轉過去。
// 通知在手機上就加密好了，這裡看不到內容，也不存任何東西。只收從 App 網頁送來的，只轉給下面這幾家。
// 改了這個檔要重新部署才有效（做法在 CLAUDE.md「留言通知」）。
const APP = 'https://yoka0727.github.io';
const TO = /^(?:[a-z0-9-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;

export default {
  async fetch(req, env) {
    const app = (env && env.APP) || APP;
    const head = {'Access-Control-Allow-Origin': app, 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json'};
    const say = (code, s, r) => new Response(JSON.stringify({s, r}), {status: code, headers: head});   // s：對方回的代碼，r：原因
    if (req.headers.get('Origin') !== app) return say(403, 0, 'origin');
    if (req.method !== 'POST') return say(405, 0, 'method');
    let u, auth, body;
    try {
      const t = await req.text(); if (t.length > 7000) return say(413, 0, 'size');
      const m = JSON.parse(t); u = new URL(m.u); auth = m.a;
      if (u.protocol !== 'https:' || u.port || u.username || u.password || !TO.test(u.hostname)) return say(400, 0, 'endpoint');
      if (!/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/.test(auth)) return say(400, 0, 'auth');
      body = Uint8Array.from(atob(m.b.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    } catch (e) { return say(400, 0, 'format'); }
    try {
      const r = await fetch(u.href, {method: 'POST', redirect: 'manual', body, headers: {
        Authorization: auth, TTL: '259200', Urgency: 'high', Topic: 'crew-msg',   // 手機關機或在飛機上：最多留三天，同時只留最新一則
        'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream'}});
      return say(200, r.status, (await r.text()).slice(0, 200));
    } catch (e) { return say(502, 0, 'network'); }
  }
};
