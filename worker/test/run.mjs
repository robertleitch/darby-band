// node test/run.mjs: checks who gets in, the spending limits, and what happens when Claude says no
import assert from 'node:assert/strict'; import { pretend, calls } from './pretend.mjs'; import { serve, pass } from './serve.mjs';
let mode = 'ok'; const C = await pretend(9901, k => mode === 'key' ? { fail: 401 } : mode === 'credit' ? { fail: 400, say: 'Your credit balance is too low' } : mode === 'cut' ? { stop: 'max_tokens' } : { story: 'x'.repeat(400), kind: k }, { slow: 15 });
const O = { origin: 'https://darbybandscores.org' }, go = (S, t) => async (path, b, h = {}) => { const r = await fetch(S.url + path, { method: b ? 'POST' : 'GET', headers: { ...O, ...(t ? { authorization: 'Bearer ' + t } : {}), ...h }, body: b ? JSON.stringify(b) : undefined }), x = (await r.text()).trim().split('\n').map(l => JSON.parse(l)); return { s: r.status, j: x[x.length - 1], n: x.length }; };
const boss = await pass('boss@example.com'), ask = (rid, o) => ({ kind: 'story', rid, facts: 'Set 1', ...o }); let n = 0; const t = (w, f) => { f(); n++; console.log('ok', w); };
const count = k => calls.filter(x => x === k).length;
try {
  const off = await serve(9910, { TEST_URL: 'http://127.0.0.1:9901', SPEND_USD: '0' }), A = go(off, boss); let r = await A('/hello'); t('spending off: open, but can’t pay', () => assert.deepEqual([r.j.open, r.j.key, r.j.pay, r.j.used, r.j.tokens], [true, true, false, 0, 100]));
  r = await A('/ask', ask('aaaaaaaa1')); t('spending off: no paid question goes out', () => { assert.equal(r.j.code, 'off'); assert.equal(count('story'), 0); });
  r = await A('/count', { kind: 'think', facts: 'x'.repeat(3000) }); t('the free counter works', () => assert.ok(r.j.usd > 0 && count('count') === 1));
  for (const [w, tok, code] of [['nobody signed in', '', 'signin'], ['another director', await pass('other@example.com', 'u2'), 'closed'], ['an email that isn’t confirmed', await pass('boss@example.com', 'u3', { email_verified: false }), 'closed'], ['a made-up pass', 'a.b.c', 'signin']]) { r = await go(off, tok)('/ask', ask('aaaaaaaa2')); t(w + ' is turned away', () => assert.equal(r.j.code, code)); }
  r = await A('/ask', ask('aaaaaaaa3'), { origin: 'https://elsewhere.example' }); t('another website is turned away', () => assert.equal(r.j.code, 'origin')); off.stop();

  const on = await serve(9920, { TEST_URL: 'http://127.0.0.1:9901', SPEND_USD: '1', DIRECTOR_USD: '0.2' }), B = go(on, boss);
  r = await B('/ask', ask('bbbbbbbb1')); t('a paid answer comes back', () => { assert.equal(r.j.ok.kind, 'story'); assert.ok(r.j.used >= 1); });
  r = await B('/ask', ask('bbbbbbbb1')); t('the same question again isn’t paid for twice', () => { assert.equal(r.j.ok.kind, 'story'); assert.equal(count('story'), 1); });
  const c0 = count('story'), [x, y] = await Promise.all([B('/ask', ask('bbbbbbbb2')), B('/ask', ask('bbbbbbbb2'))]); t('asked twice at once: one payment, two answers', () => { assert.ok(x.j.ok && y.j.ok); assert.equal(count('story'), c0 + 1); });
  const many = await Promise.all([3, 4, 5, 6, 7].map(i => B('/ask', ask('bbbbbbbb' + i)))); t('five at once can’t go past the limit', () => { assert.ok(many.some(m => m.j.code === 'tokens')); assert.ok(many.some(m => m.j.ok)); });
  r = await B('/ask', { kind: 'chat', rid: 'bbbbbbbb8', facts: 'hi' }); t('only the app’s own kinds of question', () => assert.equal(r.j.code, 'bad'));
  const ctl = new AbortController(), p = fetch(on.url + '/ask', { method: 'POST', signal: ctl.signal, headers: { ...O, authorization: 'Bearer ' + boss }, body: JSON.stringify(ask('bbbbbbbb9')) }); await p; ctl.abort(); await new Promise(z => setTimeout(z, 1500)); const c1 = count('story'); r = await B('/ask', ask('bbbbbbbb9')); t('a dropped connection: the answer waits, already paid', () => { assert.ok(r.j.ok); assert.equal(count('story'), c1); });
  for (const [m, code] of [['key', 'key'], ['credit', 'credit'], ['cut', 'shape']]) { mode = m; r = await B('/ask', ask('cccccccc' + m)); t('Claude says no: ' + m, () => assert.equal(r.j.code, code)); } mode = 'ok'; on.stop();

  const all = await serve(9930, { TEST_URL: 'http://127.0.0.1:9901', SPEND_USD: '0.05' }); r = await go(all, boss)('/ask', ask('dddddddd1')); t('the limit for everybody together holds', () => assert.equal(r.j.code, 'limit')); all.stop();
  console.log(n + ' checks passed');
} catch (e) { console.error(e); process.exitCode = 1; } C.close(); setTimeout(() => process.exit(), 500);
