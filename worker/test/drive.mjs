// node test/drive.mjs: the lasting Google Drive pass, in front of a pretend Google. Nothing leaves this computer
import assert from 'node:assert/strict'; import http from 'node:http'; import { serve, pass } from './serve.mjs';
let mode = 'ok', n = 0; const asked = [], G = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { const p = Object.fromEntries(new URLSearchParams(b)); asked.push(p); const say = (s, j) => { r.statusCode = s; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(j)); }, scope = 'https://www.googleapis.com/auth/drive.file';
  if (p.client_secret !== 'sec') return say(401, { error: 'invalid_client' });
  if (p.grant_type === 'authorization_code') return mode === 'old' && p.redirect_uri !== 'postmessage' ? say(400, { error: 'redirect_uri_mismatch' }) : say(200, { access_token: 'short' + asked.length, expires_in: 3599, scope: mode === 'scope' ? 'openid' : scope, ...(mode === 'nokeep' ? {} : { refresh_token: 'KEEP-' + p.code }) });
  if (mode === 'gone') return say(400, { error: 'invalid_grant' }); if (mode === 'down') return say(503, { error: 'x' }); say(200, { access_token: 'short' + asked.length, expires_in: 3599, scope }); }); }).listen(9902);
const g = { firebase: { sign_in_provider: 'google.com' } }, t = (w, f) => { f(); n++; console.log('ok', w); }, O = { origin: 'https://darbybandscores.org' };
const go = (S, tok) => async (path, b, h = {}) => { const r = await fetch(S.url + path, { method: b ? 'POST' : 'GET', headers: { ...O, ...(tok ? { authorization: 'Bearer ' + tok } : {}), ...h }, body: b ? JSON.stringify(b) : undefined }), x = await r.text(); return { s: r.status, j: JSON.parse(x), x }; };
let S, off; try {
  const V = { TEST_GOOGLE: 'http://127.0.0.1:9902/token', GOOGLE_CLIENT_ID: 'cid' }, a = await pass('a@example.com', 'u1', g), b = await pass('b@example.com', 'u2', g);
  [off, S] = await Promise.all([serve(9940, V), serve(9950, { ...V, GOOGLE_CLIENT_SECRET: 'sec' })]); let r = await go(off, a)('/drive'); t('no secret in Cloudflare: off', () => assert.deepEqual(r.j, { on: false, has: false, gone: false })); r = await go(off, a)('/drive/pass', {}); t('off: no pass', () => assert.equal(r.j.code, 'off')); off.stop();
  const A = go(S, a), B = go(S, b); r = await A('/drive'); t('on, nothing kept yet, for a director who isn’t on the AI list', () => assert.deepEqual(r.j, { on: true, has: false, gone: false }));
  for (const [w, k] of [['nobody', ''], ['an instructor’s logon', await pass('x@staff.darbybandscores.org', 'u1', { firebase: { sign_in_provider: 'password' } })], ['an email that isn’t confirmed', await pass('a@example.com', 'u1', { ...g, email_verified: false })]]) { r = await go(S, k)('/drive/pass', {}); t(w + ' is turned away', () => assert.equal(r.j.code, 'signin')); }
  r = await A('/drive/pass', {}, { origin: 'https://elsewhere.example' }); t('another website is turned away', () => assert.equal(r.j.code, 'origin'));
  r = await A('/drive/pass'); t('only POST gives a pass', () => assert.equal(r.s, 405)); r = await A('/drive/pass', {}); t('none kept: says so', () => assert.equal(r.j.code, 'none'));
  mode = 'scope'; r = await A('/drive/code', { code: 'c0' }); t('Drive not ticked in Google’s window', () => assert.equal(r.j.code, 'scope'));
  mode = 'old'; r = await A('/drive/code', { code: 'c1' }); t('the OK is traded for a short pass, and the lasting one never comes out', () => { assert.ok(r.j.t && r.j.s > 3000 && r.j.has); assert.ok(!r.x.includes('KEEP')); }); mode = 'ok';
  let k = asked.length; r = await A('/drive/pass', {}); t('the same short pass while it lasts', () => { assert.ok(r.j.t); assert.equal(asked.length, k); assert.ok(!r.x.includes('KEEP')); });
  r = await A('/drive/pass', { fresh: 1 }); t('a new short pass with the kept one', () => { assert.equal(asked.at(-1).refresh_token, 'KEEP-c1'); assert.ok(r.j.t); });
  r = await B('/drive/pass', {}); t('another director can’t use it', () => assert.equal(r.j.code, 'none'));
  mode = 'down'; r = await A('/drive/pass', { fresh: 1 }); const r2 = await A('/drive'); t('Google is down: nothing is thrown away', () => { assert.equal(r.j.code, 'net'); assert.ok(r2.j.has); });
  mode = 'gone'; r = await A('/drive/pass', { fresh: 1 }); const r3 = await A('/drive'); t('Google took it away: says so, and forgets it', () => { assert.equal(r.j.code, 'gone'); assert.deepEqual(r3.j, { on: true, has: false, gone: true }); });
  mode = 'ok'; r = await A('/drive/code', { code: 'c2' }); const r4 = await A('/drive'); t('allowed again', () => assert.deepEqual(r4.j, { on: true, has: true, gone: false }));
  mode = 'nokeep'; r = await B('/drive/code', { code: 'c3' }); t('Google gives no lasting pass: the short one still works', () => { assert.ok(r.j.t); assert.equal(r.j.has, false); });
  t('the lasting pass isn’t in the server’s log', () => assert.ok(!S.log().includes('KEEP'))); console.log(n + ' checks passed');
} catch (e) { console.error(e); process.exitCode = 1; } S && S.stop(); off && off.stop(); G.close(); setTimeout(() => process.exit(), 500);
