// Cloudflare Worker: remote MCP server (Streamable HTTP, stateless, no sign-in) plus two small JSON endpoints for the web tool.
//   POST /mcp            MCP JSON-RPC
//   POST /api/plan       web tool: log an anonymous plan (no names, emails or health answers)
//   POST /api/feedback   web tool: too easy / just right / too hard + weeks finished
//   POST /api/event      web tool: anonymous step counts (question reached, session number logged, finished, came back on day N)
//   POST /api/share      web tool, opt-in only: a copy of someone's log with no notes, sent when they tap Share my log
//   POST /api/unshare    web tool: deletes what they shared
//   GET  /manifest.webmanifest, /sw.js   add-to-home-screen app and offline copy of /app
//   Monthly review: run queries.sql in the Cloudflare dashboard's D1 console. No read endpoint, so no secret to manage.
import SSB from './engine.mjs';
import { handleMessage } from './mcp.mjs';
import APP_HTML from './app.mjs';
import ICONS from './icons.mjs';

// Security: /mcp is public and needs no sign-in (it reads nothing private), so any MCP client may call it.
// The web tool endpoints only answer pages on trainandable.net and the Wix embed frames it serves from.
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Protocol-Version',
  ...SEC
};
// 30MC logo (A with the center dot, Kyle's pick 12/18): favicon, Apple touch icon and link preview image.
const ICON_TAGS = '<link rel="icon" href="/favicon.png" type="image/png" sizes="32x32"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">';
const APP_PAGE = APP_HTML.replace('</head>', ICON_TAGS + '</head>');
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
// ChatGPT directory domain check. OpenAI shows a public token when the submission starts; paste it here. It is not a secret.
const OPENAI_APPS_CHALLENGE = '';

// Public setup and usage guide for the connector (directory documentation requirement). Served at / and /docs.
const DOC_TOOLS = [
  ['start_workout_interview', 'Returns the short interview: time per workout, days, home or gym, equipment, training history, goal, styles, injuries and a few optional questions.'],
  ['build_workout_plan', 'Writes the 6 week plan: each workout with sets, reps, rest and demo links, a day one test, progression rules and a safety line.'],
  ['swap_exercise', 'Finds a replacement for missing equipment, an easier or harder version, or a joint-friendly option when something hurts.'],
  ['next_session_progression', 'Says what to do next time on one exercise from the reps you just got.'],
  ['fit_workout_to_time', 'Resizes one workout to the minutes you have today (10 to 60).'],
  ['add_plan_to_calendar', 'Turns the plan into weekly calendar events with reminders, an .ics file and Google Calendar links. Flags US holidays.'],
  ['adjust_plan_for_life', 'Gives the rule for missed weeks, sickness, soreness, travel, short days, pain or a stall.'],
  ['get_training_principles', 'Returns the coaching principles and the research behind the plans.'],
  ['coach_workout_live', 'Coach mode: walks you through one workout live. It asks how you feel today first (a rough day gets one fewer round), then calls each set, you say done, it gives the rest and calls the next, through the cooldown. Offered after your plan, only on a yes.'],
  ['rate_workout_plan', 'Logs an anonymous too easy, just right or too hard rating for a plan. The only tool that writes anything.']
];
function docsPage(origin) {
  const li = (a) => a.map((x) => '<li>' + x + '</li>').join('');
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(SSB.NAME) + ': setup and help</title><meta name="description" content="How to add the free 30-Minute Coach workout plan connector to Claude or ChatGPT, what each tool does, example prompts and troubleshooting."><link rel="canonical" href="' + origin + '/docs"><meta name="author" content="' + esc(SSB.AUTHOR) + '">' + ICON_TAGS +
    '<meta property="og:title" content="' + esc(SSB.NAME) + '"><meta property="og:image" content="' + origin + '/og.png"><meta name="twitter:card" content="summary_large_image">' +
    '<body style="font:17px/1.6 sans-serif;max-width:680px;margin:40px auto;padding:0 16px"><h1>' + esc(SSB.NAME) + '</h1><p>' + esc(SSB.SUBTITLE) + '. ' + esc(SSB.BYLINE) + '.</p>' +
    '<p>A free MCP server that interviews you and writes a 6 week strength plan: 20, 30 or 45 minute workouts (60 once you have trained for a year), 2 to 4 days a week (5 or 6 with easy days), at home or at a gym with the equipment you have. No sign-in.</p>' +
    '<h2>Set it up</h2><p>Server URL: <code>' + origin + '/mcp</code></p><ul>' +
    li(['<b>Claude:</b> open Settings &gt; Connectors, choose Add custom connector, name it 30-Minute Coach and paste the server URL. Then start a new chat and type: <b>Use 30-Minute Coach to build me a workout plan.</b> It asks a few quick questions with choices to pick from, then writes your plan. Adding the connector on its own does nothing until you ask. On Team and Enterprise plans an Owner may need to add it first.',
      '<b>ChatGPT and other MCP apps:</b> add the same URL wherever the app takes a remote MCP server.',
      '<b>No AI app?</b> <a href="' + SSB.PAGE + '">Use it on the web</a>.']) + '</ul>' +
    '<h2>Try these</h2><ol>' + li(['Build me a 30 minute workout plan for 3 days a week at home with just dumbbells.', 'Coach me through today\'s workout.', 'I only have 15 minutes today. Shrink today\'s workout.', 'My knee hurts on lunges. Swap it for something else.', 'Put my workouts on my calendar at 6 AM starting Monday.', 'I missed two weeks. How do I get back on track?', 'Here is my 30MC log (paste it from Copy my log for Claude on the web page). What should I do next time?']) + '</ol>' +
    '<h2>Tools</h2><ul>' + li(DOC_TOOLS.map(([n, d]) => '<code>' + n + '</code>: ' + d)) + '</ul>' +
    '<h2>Troubleshooting</h2><ul>' + li(['<b>The AI doesn\'t use the tools:</b> check the connector is turned on for the chat, or name it: "Use 30-Minute Coach to build my plan."',
      '<b>A tool says "was not run. Fix these":</b> an answer was outside the allowed values, like 25 minutes (the options are 20, 30, 45 or 60). The message names the field, and the AI fixes it and calls again.',
      '<b>"Too many requests":</b> the server limits bursts from one connection. Wait a minute and try again.',
      '<b>Anything else:</b> email <a href="mailto:kyle@trainandable.net">kyle@trainandable.net</a> with what you asked and what came back. Please leave out health details.']) + '</ul>' +
    '<h2>Your data</h2><p>Injuries, height, weight, age range, sleep and health answers, and your answer to the coach mode check-in, are used for that one answer and never stored. The server keeps only anonymous counts (workout length, days, home or gym, training history, goal, equipment, styles, the start pace if you picked one, ratings, which tools were used, including a swap or a schedule change but never why, and return visits) with a random plan id, to improve the rules, and deletes them after 24 months. No names, emails or IP addresses. On the web page your training log stays in your browser unless you tap Share my log; a shared log is never sold or used to train AI models, is only used to improve 30MC, and one tap deletes it. <a href="https://www.trainandable.net/privacy-policy">Privacy policy</a> &middot; <a href="https://www.trainandable.net/terms-and-conditions">Terms</a></p>' +
    '<h2>Safety</h2><p>General coaching education, not medical advice. Exercise carries a baseline level of risk, so check with your physician before starting any exercise routine. Stop for sharp pain, chest pain, dizziness or unusual breathlessness.</p>' +
    '<p>Support: <a href="mailto:kyle@trainandable.net">kyle@trainandable.net</a> &middot; Train &amp; Able, Rocklin, California</p></body></html>';
}

const STATIC = {
  '/favicon.ico': ['image/png', () => b64(ICONS.png32)],
  '/favicon.png': ['image/png', () => b64(ICONS.png32)],
  '/apple-touch-icon.png': ['image/png', () => b64(ICONS.png180)],
  '/og.png': ['image/png', () => b64(ICONS.og)],
  '/icon.svg': ['image/svg+xml', () => ICONS.svg],
  '/icon-512.png': ['image/png', () => b64(ICONS.png512)],
  '/app-icon-192.png': ['image/png', () => b64(ICONS.sq192)],
  '/app-icon-512.png': ['image/png', () => b64(ICONS.sq512)],
  '/manifest.webmanifest': ['application/manifest+json', () => MANIFEST]
};
// Add to home screen (12/21, Miles & Maxes idea): 30MC opens full screen from the phone's home screen and works offline.
const MANIFEST = JSON.stringify({ name: '30-Minute Coach (30MC)', short_name: '30MC', description: 'Your 6 week workout plan and training log from 30-Minute Coach by Train & Able.',
  id: '/app', start_url: '/app', scope: '/app', display: 'standalone', background_color: '#ffffff', theme_color: '#7c131c',
  icons: [{ src: '/app-icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/app-icon-512.png', sizes: '512x512', type: 'image/png' }] });
// The offline copy: network first, the saved copy only when there is no connection. Caches nothing but the app page and its icons.
const SW = `const C='30mc-1',U=['/app','/app-icon-192.png','/app-icon-512.png','/manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(U)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin||!U.includes(u.pathname))return;
e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(u.pathname,y))}return x}).catch(()=>caches.match(u.pathname)))});`;
const SITE_ORIGIN = /^https:\/\/((www\.)?trainandable\.net|[a-z0-9-]+\.filesusr\.com|[a-z0-9-]+\.wixsite\.com)$/;
function webCors(request) {
  const o = request.headers.get('Origin') || '';
  if (!SITE_ORIGIN.test(o) && o !== new URL(request.url).origin) return null;
  return { 'Access-Control-Allow-Origin': o, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', ...SEC };
}
const json = (body, status = 200, headers = CORS) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

// Rate limit with Cloudflare's rate limiting binding (keyed by connection IP, which is never stored). Skipped if unbound.
async function limited(env, request, bucket) {
  if (!env || !env.LIMITER) return false;
  const ip = request.headers.get('CF-Connecting-IP') || 'none';
  try { const r = await env.LIMITER.limit({ key: bucket + ':' + ip }); return !r.success; } catch (e) { return false; }
}
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const pick = (v, allowed) => (allowed.includes(v) ? v : null);
const listOf = (v, allowed) => (Array.isArray(v) ? v.filter((x) => allowed.includes(x)).sort().join(',') : '');

// 12/21 counts: interview question reached (q), session number logged (log), test logged (test), all sessions done (finish),
// came back on day N (back), and the log tools used (copy, backup, restore, install, share, unshare), plus swap and adjust from the connector.
export const STEP_KINDS = ['q', 'log', 'test', 'finish', 'back', 'copy', 'backup', 'restore', 'install', 'share', 'unshare', 'swap', 'adjust'];
// New tables are made the first time they are needed, so no console step is required.
const readyFor = new WeakMap();
const NEW_TABLES = ['CREATE TABLE IF NOT EXISTS steps (plan_id TEXT NOT NULL, day TEXT NOT NULL, client TEXT, kind TEXT NOT NULL, n INTEGER)',
  'CREATE INDEX IF NOT EXISTS steps_day ON steps(day)',
  'CREATE TABLE IF NOT EXISTS shared_logs (id TEXT PRIMARY KEY, plan_id TEXT, day TEXT NOT NULL, client TEXT, version TEXT, plan TEXT, entries TEXT)'];
// 12/28 (Kyle said yes): the start pace a person picked (slower, standard or faster). A pace the tool set because of pain
// or age is never sent. The column is added once; if it is already there the error is ignored.
const paceFor = new WeakMap();
function paceColumn(db) {
  let p = paceFor.get(db);
  if (!p) { p = db.prepare('ALTER TABLE plans ADD COLUMN pace TEXT').bind().run().then(() => true, () => true); paceFor.set(db, p); }
  return p;
}
function ready(db) {
  let p = readyFor.get(db);
  if (!p) {
    p = (db.batch ? db.batch(NEW_TABLES.map((q) => db.prepare(q).bind())) : NEW_TABLES.reduce((a, q) => a.then(() => db.prepare(q).bind().run()), Promise.resolve()))
      .catch((e) => { readyFor.delete(db); throw e; });
    readyFor.set(db, p);
  }
  return p;
}
// Only numbers and the few characters a set needs ("25 x 12", "1:45"), so a shared log can never carry words.
const nums = (v) => String(v == null ? '' : v).replace(/[^0-9.,:x\s]/gi, '').replace(/\s+/g, ' ').trim().slice(0, 30);
export function cleanEntries(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(-400).map((e) => {
    if (!e || typeof e !== 'object') return null;
    const s = /^[a-z0-9]{2,12}$/.test(String(e.s || '')) ? e.s : null;
    const d = /^\d{4}-\d{2}-\d{2}$/.test(String(e.d || '')) ? e.d : null;
    if (!s || !d) return null;
    const ex = {};
    if (e.ex && typeof e.ex === 'object') for (const [k, x] of Object.entries(e.ex).slice(0, 8)) {
      if (!/^p\d$/.test(k) || !x || typeof x !== 'object') continue;
      const v = nums(x.v); if (!v) continue;
      ex[k] = { l: String(x.l || '').replace(/[^A-Za-z0-9 ()'-]/g, '').slice(0, 50), v };
    }
    const out = { s, d, done: e.done === true, ex };
    if (e.test === 'baseline') out.test = 'baseline';
    const sc = nums(e.score); if (sc) out.score = sc;
    return out;
  }).filter(Boolean);
}

export function makeStore(db) {
  if (!db) return null;
  const today = () => new Date().toISOString().slice(0, 10);
  return {
    async logPlan(id, a, client) {
      // Only coarse answers are kept. health_flag is never stored.
      // Injuries, body size, lifestyle and the health answer are never written.
      const cs = Number.isInteger(+a.current_sessions) && a.current_sessions !== undefined && a.current_sessions !== null ? Math.max(0, Math.min(14, +a.current_sessions)) : null;
      const vals = [id, today(), client, SSB.VERSION, pick(+a.minutes, [20, 30, 45, 60]), pick(+a.days, [2, 3, 4, 5, 6]), pick(a.place, ['home', 'gym']),
        pick(a.level, ['new', 'some', 'experienced']), pick(a.training_age, ['none', 'under_3_months', '3_to_12_months', '1_to_3_years', '3_plus_years']), cs,
        pick(a.goal, ['health', 'muscle', 'strength']), listOf(a.equipment, Object.keys(SSB.EQUIPMENT)), listOf(a.styles, Object.keys(SSB.STYLES))];
      await paceColumn(db);
      try {
        await db.prepare('INSERT INTO plans (id, day, client, version, minutes, days, place, level, training_age, current_sessions, goal, equipment, styles, pace) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14)')
          .bind(...vals, pick(a.pace, ['slower', 'standard', 'faster'])).run();
      } catch (e) {
        await db.prepare('INSERT INTO plans (id, day, client, version, minutes, days, place, level, training_age, current_sessions, goal, equipment, styles) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13)').bind(...vals).run();
      }
    },
    async logEvent(id, kind, client, n) {
      // What people do with a plan: plan id, day, what they did and, for steps, one small number. Nothing about the person.
      if (STEP_KINDS.includes(kind)) {
        await ready(db);
        const num = Number.isInteger(n) ? Math.max(0, Math.min(400, n)) : null;
        await db.prepare('INSERT INTO steps (plan_id, day, client, kind, n) VALUES (?1,?2,?3,?4,?5)').bind(id, today(), client, kind, num).run();
        return;
      }
      if (!['fit', 'next', 'calendar', 'coach', 'return', 'unlock'].includes(kind)) return;
      await db.prepare('INSERT INTO events (plan_id, day, client, kind) VALUES (?1,?2,?3,?4)').bind(id, today(), client, kind).run();
    },
    async share(shareId, planId, a, entries, client) {
      // Opt-in only (Kyle 12/21). Coarse plan answers plus dates, done, weights, reps and test numbers. Never notes.
      await ready(db);
      const plan = { minutes: pick(+a.minutes, [20, 30, 45, 60]), days: pick(+a.days, [2, 3, 4, 5, 6]), place: pick(a.place, ['home', 'gym']),
        training_age: pick(a.training_age, ['none', 'under_3_months', '3_to_12_months', '1_to_3_years', '3_plus_years']), goal: pick(a.goal, ['health', 'muscle', 'strength']),
        equipment: listOf(a.equipment, Object.keys(SSB.EQUIPMENT)), styles: listOf(a.styles, Object.keys(SSB.STYLES)) };
      const rows = cleanEntries(entries);
      await db.prepare('INSERT OR REPLACE INTO shared_logs (id, plan_id, day, client, version, plan, entries) VALUES (?1,?2,?3,?4,?5,?6,?7)')
        .bind(shareId, planId, today(), client, SSB.VERSION, JSON.stringify(plan), JSON.stringify(rows)).run();
      return rows.length;
    },
    async unshare(shareId) {
      await ready(db);
      await db.prepare('DELETE FROM shared_logs WHERE id = ?1').bind(shareId).run();
    },
    async logFeedback(id, rating, weeks, client) {
      await db.prepare('INSERT INTO feedback (plan_id, day, client, rating, weeks_completed) VALUES (?1,?2,?3,?4,?5)')
        .bind(id, today(), client, rating, Number.isInteger(weeks) ? Math.max(0, Math.min(12, weeks)) : null).run();
    }
  };
}

async function readJson(request, max = 32 * 1024) {
  const len = +(request.headers.get('Content-Length') || 0);
  if (len > max) throw new Error('too large');
  const text = await request.text();
  if (text.length > max) throw new Error('too large');
  return JSON.parse(text);
}

// Retention (Kyle 12/18): anonymous counts are deleted after 24 months. Runs from the monthly cron in wrangler.toml.
export const RETENTION_MONTHS = 24;
export async function purgeOld(db, now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - RETENTION_MONTHS, now.getUTCDate()));
  const cutoff = d.toISOString().slice(0, 10);
  for (const t of ['plans', 'events', 'feedback']) await db.prepare('DELETE FROM ' + t + ' WHERE day < ?1').bind(cutoff).run();
  await ready(db);
  for (const t of ['steps', 'shared_logs']) await db.prepare('DELETE FROM ' + t + ' WHERE day < ?1').bind(cutoff).run();
  return cutoff;
}

export default {
  async scheduled(event, env, ctx) {
    if (env.DB) ctx.waitUntil(purgeOld(env.DB));
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      if (url.pathname.startsWith('/api/')) { const h = webCors(request); return new Response(null, { status: h ? 204 : 403, headers: h || SEC }); }
      return new Response(null, { status: 204, headers: CORS });
    }
    const store = makeStore(env && env.DB);

    // POST to the bare address works too, for clients or people who paste the site address without /mcp.
    if (url.pathname === '/mcp' || (url.pathname === '/' && request.method === 'POST')) {
      if (request.method === 'GET') return new Response('This server does not open a stream. Send JSON-RPC with POST.', { status: 405, headers: { Allow: 'POST', ...CORS } });
      if (request.method === 'DELETE') return new Response(null, { status: 405, headers: { Allow: 'POST', ...CORS } });
      if (request.method !== 'POST') return new Response(null, { status: 405, headers: CORS });
      if (await limited(env, request, 'mcp')) return json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Too many requests. Try again in a minute.' } }, 429, { ...CORS, 'Retry-After': '60' });
      let body;
      try { body = await readJson(request); } catch (e) { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
      const batch = Array.isArray(body);
      if (batch && body.length > 10) return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Batch too large' } }, 400);
      const out = (await Promise.all((batch ? body : [body]).map((m) => handleMessage(m, store, 'mcp')))).filter(Boolean);
      if (!out.length) return new Response(null, { status: 202, headers: CORS });
      return json(batch ? out : out[0]);
    }

    if ((url.pathname === '/api/plan' || url.pathname === '/api/feedback' || url.pathname === '/api/event') && request.method === 'POST') {
      const h = webCors(request);
      if (!h) return json({ ok: false }, 403, SEC);
      if (await limited(env, request, 'web')) return json({ ok: false }, 429, { ...h, 'Retry-After': '60' });
      try {
        const a = await readJson(request, 4 * 1024);
        if (!/^p_[0-9a-f]{12}$/.test(a.plan_id || '')) return json({ ok: false }, 400, h);
        if (url.pathname === '/api/plan') { if (store) await store.logPlan(a.plan_id, a, 'web'); }
        else if (url.pathname === '/api/event') {
          if (!['calendar', 'return', 'unlock'].concat(STEP_KINDS).includes(a.kind) || a.kind === 'swap' || a.kind === 'adjust') return json({ ok: false }, 400, h);
          if (store) await store.logEvent(a.plan_id, a.kind, 'web', a.n);
        }
        else {
          if (!['too_easy', 'just_right', 'too_hard'].includes(a.rating)) return json({ ok: false }, 400, h);
          if (store) await store.logFeedback(a.plan_id, a.rating, a.weeks_completed, 'web');
        }
        return json({ ok: true }, 200, h);
      } catch (e) { return json({ ok: false }, 400, h); }
    }
    // Opt-in share of a log (Kyle 12/21): only when the person taps Share my log, and they can delete it with one tap.
    if ((url.pathname === '/api/share' || url.pathname === '/api/unshare') && request.method === 'POST') {
      const h = webCors(request);
      if (!h) return json({ ok: false }, 403, SEC);
      if (await limited(env, request, 'web')) return json({ ok: false }, 429, { ...h, 'Retry-After': '60' });
      try {
        const a = await readJson(request, 64 * 1024);
        if (!/^s_[0-9a-f]{32}$/.test(a.share_id || '')) return json({ ok: false }, 400, h);
        if (url.pathname === '/api/unshare') { if (store) await store.unshare(a.share_id); return json({ ok: true }, 200, h); }
        if (!/^p_[0-9a-f]{12}$/.test(a.plan_id || '') || !a.plan || typeof a.plan !== 'object') return json({ ok: false }, 400, h);
        const n = store ? await store.share(a.share_id, a.plan_id, a.plan, a.entries, 'web') : 0;
        return json({ ok: true, entries: n }, 200, h);
      } catch (e) { return json({ ok: false }, 400, h); }
    }
    if (url.pathname === '/sw.js' && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(SW, { headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache', 'Content-Security-Policy': "default-src 'self'" } });
    }
    if (url.pathname === '/.well-known/openai-apps-challenge' && (request.method === 'GET' || request.method === 'HEAD')) {
      if (!OPENAI_APPS_CHALLENGE) return new Response('Not found', { status: 404, headers: SEC });
      return new Response(OPENAI_APPS_CHALLENGE, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
    }
    // The web tool itself, framed by the trainandable.net page. Inline scripts are ours; Mailchimp's signup and the program log are the only outside calls.
    if (STATIC[url.pathname] && (request.method === 'GET' || request.method === 'HEAD')) {
      const [type, body] = STATIC[url.pathname];
      return new Response(body(), { headers: { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=86400',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" } });
    }
    if (url.pathname === '/app' && (request.method === 'GET' || request.method === 'HEAD')) {
      return new Response(APP_PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC, 'Cache-Control': 'public, max-age=300',
        'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://*.list-manage.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://script.google.com https://script.googleusercontent.com; form-action https://*.list-manage.com; frame-ancestors https://www.trainandable.net https://trainandable.net https://*.filesusr.com https://*.wixsite.com https://editor.wix.com" } });
    }
    if (url.pathname === '/' || url.pathname === '' || url.pathname === '/docs') {
      return new Response(docsPage(url.origin), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'", 'X-Frame-Options': 'DENY', ...SEC } });
    }
    return new Response('Not found', { status: 404, headers: SEC });
  }
};
