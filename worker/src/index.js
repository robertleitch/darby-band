/* The server between Field Commander and Claude. It holds the key, checks who is asking, keeps the spending under a limit, and holds the words Claude is given, so the app can't be used to ask Claude just anything.
   GET  /hello    what this director may do and how much is used. Costs nothing.
   POST /count    how big the show is (Claude's free counter). Costs nothing.
   POST /ask      {kind: look | think | next | story, rid, ...}: one question to Claude. The answer comes as lines of JSON: {"p":n} while it works, then {"ok":...} or {"err":...}
   GET  /drive, POST /drive/code, /drive/pass    the lasting Google Drive pass (drive.js). Costs nothing. Open to every director, not only the ones in DIRECTORS.
   Every paid answer is kept a day under its rid, so a dropped connection never pays twice. */
import { DurableObject } from 'cloudflare:workers';
import Anthropic from '@anthropic-ai/sdk';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { KINDS, build, MAX } from './words.js';
import { drive } from './drive.js';

const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
// dollars for a million: in, out, read again, kept for reading again
const PRICE = { 'claude-sonnet-5-6': [2, 10, .1, 2.5], 'claude-sonnet-5-5': [2, 10, .1, 2.5], 'claude-sonnet-5': [2, 10, .2, 2.5], 'claude-opus-5-6': [4, 20, .2, 5], 'claude-opus-5-5': [4, 20, .2, 5] }, DEAR = [10, 50, 1, 12.5];
const no = (status, why, code) => Object.assign(new Error(why), { status, code });
const money = (v, d) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : d; };

async function who(req, env) {
  const t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!t) throw no(401, 'Sign in first.', 'signin');
  let p; try { ({ payload: p } = await jwtVerify(t, env.TEST_KEY ? new TextEncoder().encode(env.TEST_KEY) : JWKS, { audience: env.PROJECT, issuer: 'https://securetoken.google.com/' + env.PROJECT })); }
  catch (e) { throw no(401, 'Your sign-in has run out. Sign in again.', 'signin'); }
  const email = String(p.email || '').toLowerCase(), list = String(env.DIRECTORS || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  return { uid: p.sub, google: !!p.sub && p.email_verified === true && (p.firebase || {}).sign_in_provider === 'google.com', ok: !!p.sub && p.email_verified === true && list.includes(email) };
}

export default {
  async fetch(req, env) {
    const o = req.headers.get('origin') || '', fine = env.ORIGINS.split(',').includes(o), H = { 'access-control-allow-origin': fine ? o : env.ORIGINS.split(',')[0], vary: 'origin', 'cache-control': 'no-store' };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...H, 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST', 'access-control-max-age': '86400' } });
    try {
      if (!fine) throw no(403, 'Only Field Commander can use this.', 'origin');
      const path = new URL(req.url).pathname; const dr = path === '/drive' || path === '/drive/code' || path === '/drive/pass'; if (!dr && !['/hello', '/count', '/ask'].includes(path)) throw no(404, 'Nothing here.', 'path');
      const me = await who(req, env); if (dr) { if (!me.google) throw no(403, 'Sign in with Google first.', 'signin'); if (path !== '/drive' && req.method !== 'POST') throw no(405, 'Nothing here.', 'path'); } else if (!me.ok && path !== '/hello') throw no(403, 'The analysis with tokens isn’t open for this account yet.', 'closed');
      if (+(req.headers.get('content-length') || 0) > (dr ? 5000 : MAX.body)) throw no(413, 'That is too much at once.', 'big');
      // the director's own desk does the work: it may think longer than this page may, and it goes on if the phone goes to sleep
      const r = await env.DESK.get(env.DESK.idFromName('uid:' + me.uid)).fetch(new Request('https://desk' + path + (me.ok ? '?open=1' : ''), { method: req.method, body: req.body, headers: { 'content-type': 'application/json', 'x-from': o } }));
      const h = new Headers(r.headers); for (const k in H) h.set(k, H[k]); return new Response(r.body, { status: r.status, headers: h });
    } catch (e) { if (!e.status) console.error(e); return Response.json({ err: e.status ? e.message : 'The server had a problem.', code: e.code || 'server' }, { status: e.status || 500, headers: H }); }
  },
};

/* One desk for each director, and one called "all" that counts everybody's spending. Money is set aside before a question is sent and settled when the answer is in, so two at once can't go past the limit */
export class Desk extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.s = ctx.storage.kv; this.going = new Map(); this.held = 0; }
  get cap() { return this.s.get('cap') ?? null; }
  spent() { return this.s.get('spent') || 0; }
  // set money aside. Anything still held when a desk wakes up from a stop is gone from `held`, and its question never came back
  hold(usd, cap) { if (this.spent() + this.held + usd > cap + 1e-9) return false; this.held += usd; return true; }
  settle(usd, real) { this.held = Math.max(0, this.held - usd); this.s.put('spent', this.spent() + real); }

  client() { return new Anthropic({ apiKey: this.env.ANTHROPIC_API_KEY || '', maxRetries: 2, ...(this.env.TEST_URL ? { baseURL: this.env.TEST_URL } : {}) }); }
  state() { const t = money(this.env.TOKEN_USD, .04); return { used: Math.ceil(this.spent() / t - 1e-9), tokens: Math.floor(money(this.env.DIRECTOR_USD, 0) / t + 1e-9) }; }

  async fetch(req) {
    const u = new URL(req.url);
    try {
      if (u.pathname === '/hello') { const open = u.searchParams.has('open'), all = this.env.DESK.get(this.env.DESK.idFromName('all')); return Response.json({ open, key: open && !!this.env.ANTHROPIC_API_KEY, pay: open && money(this.env.SPEND_USD, 0) > 0 && (await all.total()) < money(this.env.SPEND_USD, 0), ...(open ? this.state() : {}) }); }
      if (u.pathname.startsWith('/drive')) return Response.json(await drive(this.s, this.env, u.pathname, req.method === 'POST' ? await req.json().catch(() => ({})) : null, req.headers.get('x-from')));
      if (!this.env.ANTHROPIC_API_KEY) throw no(503, 'The analysis isn’t ready yet: its key isn’t in.', 'nokey');
      const b = await req.json().catch(() => { throw no(400, 'That question didn’t make sense.', 'bad'); });
      if (!Object.hasOwn(KINDS, b.kind)) throw no(400, 'That question didn’t make sense.', 'bad');
      const msg = build(b, this.env.MODEL);
      if (u.pathname === '/count') { const c = await this.client().messages.countTokens({ model: msg.model, system: msg.system, messages: msg.messages, output_config: msg.output_config }); return Response.json({ usd: this.cost(msg.model, { input_tokens: c.input_tokens, output_tokens: 0 }), token: money(this.env.TOKEN_USD, .04) }); }
      return this.ask(b, msg);
    } catch (e) { const [status, why, code] = this.why(e); return Response.json({ err: why, code }, { status }); }
  }
  async total() { return this.spent() + this.held; }
  async holdAll(usd) { return this.hold(usd, money(this.env.SPEND_USD, 0)); }
  async settleAll(usd, real) { this.settle(usd, real); }

  // dollars for what one answer used
  cost(model, u) { const [i, o, r, w] = PRICE[model] || DEAR; return ((u.input_tokens || 0) * i + (u.output_tokens || 0) * o + (u.cache_read_input_tokens || 0) * r + (u.cache_creation_input_tokens || 0) * w) / 1e6; }
  // the most it could cost: every letter new and the longest answer allowed
  most(b, msg) { const [, o, , w] = PRICE[msg.model] || DEAR, text = JSON.stringify({ ...msg, messages: msg.messages.map(m => ({ ...m, content: m.content.filter(c => c.type === 'text') })) }).length, im = (b.pics || []).length; return ((text / 2.5 + im * 1200) * w + msg.max_tokens * o) / 1e6; }
  why(e) {
    if (e.code && e.status) return [e.status, e.message, e.code];
    if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return [502, 'The analysis service didn’t accept its key. Make a new one and put it in Cloudflare.', 'key'];
    if (e instanceof Anthropic.RateLimitError) return [503, 'The analysis is busy. Try again in a minute.', 'busy'];
    if (e instanceof Anthropic.BadRequestError) { console.error(e.message); return /credit balance/i.test(e.message) ? [402, 'The analysis account is out of credit.', 'credit'] : [502, 'The analysis service didn’t accept the question: ' + String(e.error && e.error.error && e.error.error.message || e.message).slice(0, 300), 'bad']; }
    if (e instanceof Anthropic.APIConnectionError) return [503, 'The server couldn’t reach the analysis service. Try again.', 'net'];
    if (e instanceof Anthropic.APIError) return [503, 'The analysis had a problem. Try again in a minute.', 'claude'];
    console.error(e); return [500, 'The server had a problem.', 'server'];
  }

  async ask(b, msg) {
    const rid = String(b.rid || ''); if (!/^[\w-]{8,60}$/.test(rid)) throw no(400, 'That question didn’t make sense.', 'bad');
    for (const [k, v] of this.s.list({ prefix: 'r:' })) if (Date.now() - v.at > 864e5) this.s.delete(k);
    const had = this.s.get('r:' + rid); if (had) return this.lines(async say => say({ ok: had.out, ...this.state() }));
    let job = this.going.get(rid);
    if (!job) { const usd = this.most(b, msg), all = this.env.DESK.get(this.env.DESK.idFromName('all'));
      if (!(money(this.env.SPEND_USD, 0) > 0)) throw no(402, 'The analysis is turned off right now.', 'off');
      if (!this.hold(usd, money(this.env.DIRECTOR_USD, 0))) throw no(402, 'This would go past the tokens you have left.', 'tokens');
      let ok = false; try { ok = await all.holdAll(usd); } finally { if (!ok) this.held = Math.max(0, this.held - usd); }
      if (!ok) throw no(402, 'The analysis has reached its spending limit for now.', 'limit');
      job = { subs: new Set() }; job.done = this.run(msg, usd, all, rid, n => job.subs.forEach(f => f(n))).finally(() => this.going.delete(rid)); this.going.set(rid, job); this.ctx.waitUntil(job.done.catch(() => {})); }
    return this.lines(async say => { const f = n => say({ p: n }); job.subs.add(f); try { const out = await job.done; say({ ok: out, ...this.state() }); } catch (e) { const [, why, code] = this.why(e); say({ err: why, code, ...this.state() }); } finally { job.subs.delete(f); } });
  }
  lines(go) { const { readable, writable } = new TransformStream(), w = writable.getWriter(), E = new TextEncoder(), say = o => w.write(E.encode(JSON.stringify(o) + '\n')).catch(() => {}), t = setInterval(() => say({ p: 0 }), 10000);
    say({ p: 0 }); this.ctx.waitUntil(go(say).finally(() => { clearInterval(t); return w.close().catch(() => {}); })); return new Response(readable, { headers: { 'content-type': 'application/x-ndjson' } }); }

  async run(msg, usd, all, rid, tick) {
    let real = 0, used = null, model = msg.model, n = 0, whole = false;
    try { const st = this.client().beta.messages.stream({ ...msg, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' });
      for await (const ev of st) { if (ev.type === 'message_start') { used = { ...ev.message.usage }; model = ev.message.model || model; } else if (ev.type === 'message_delta') used = { ...used, ...ev.usage }; else if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta' && ++n % 20 === 0) tick(n); }
      const m = await st.finalMessage(); used = m.usage; whole = true; model = m.model || model;
      if (m.stop_reason !== 'end_turn') throw no(502, m.stop_reason === 'max_tokens' ? 'The answer was too long and got cut off.' : m.stop_reason === 'refusal' ? 'The analysis wouldn’t answer this one.' : 'The answer came back in the wrong shape.', 'shape');
      let out; try { out = JSON.parse(m.content.filter(c => c.type === 'text').pop().text); } catch (e) { throw no(502, 'The answer came back in the wrong shape.', 'shape'); }
      this.s.put('r:' + rid, { at: Date.now(), out }); return out; }
    finally { if (used) real = whole ? this.cost(model, used) : usd;   // cut off in the middle: what it cost isn't known, so the most it could be is counted
      console.log(JSON.stringify({ rid, model, usd: +real.toFixed(4), used })); this.settle(usd, real); await all.settleAll(usd, real); }
  }
}
