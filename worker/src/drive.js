/* The lasting pass for a director's Google Drive, so backups need no tap. Google gives it once, for the one light permission (drive.file: only what the app made, or what the director picked for it).
   It is kept in the director's own desk, under their account, and never leaves this server: the app only ever gets a pass that is good for about an hour.
   GOOGLE_CLIENT_SECRET is typed into Cloudflare by hand. Without it all of this is off, and the app asks with a tap, like before. */
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const no = (status, why, code) => Object.assign(new Error(why), { status, code });
const on = env => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
async function google(env, q) {
  let r, j; try { r = await fetch(env.TEST_GOOGLE || 'https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, ...q }) }); j = await r.json(); }
  catch (e) { throw no(503, 'The server couldn’t reach Google. Try again.', 'net'); }
  return { ok: r.ok, status: r.status, j };
}
const bad = r => { console.error('google', r.status, r.j.error, r.j.error_description); return r.j.error === 'invalid_client' || r.j.error === 'unauthorized_client' ? no(502, 'Google didn’t accept the server’s secret. Check GOOGLE_CLIENT_SECRET in Cloudflare.', 'secret') : r.status >= 500 || r.status === 429 ? no(503, 'Google is busy. Try again in a minute.', 'net') : no(502, 'Google said no: ' + String(r.j.error_description || r.j.error || r.status).slice(0, 200), 'google'); };
const give = (s, j) => { const c = { t: j.access_token, x: Date.now() + (j.expires_in || 3600) * 1000 }; s.put('drive:now', c); return { t: c.t, s: Math.floor((c.x - Date.now()) / 1000) }; };

// s: the desk's own storage. path: /drive, /drive/code or /drive/pass
export async function drive(s, env, path, body, origin) {
  if (path === '/drive') return { on: on(env), has: on(env) && !!s.get('drive:keep'), gone: !!s.get('drive:gone') };
  if (!on(env)) throw no(503, 'Backups with no tap aren’t set up yet.', 'off');
  if (path === '/drive/code') {
    const code = String(body && body.code || ''); if (!code || code.length > 2000) throw no(400, 'That didn’t make sense.', 'bad');
    // Google's guide says the page's own address goes here; its older sign-in library used the word postmessage
    let r = await google(env, { grant_type: 'authorization_code', code, redirect_uri: origin }); if (!r.ok && r.j.error === 'redirect_uri_mismatch') r = await google(env, { grant_type: 'authorization_code', code, redirect_uri: 'postmessage' });
    if (!r.ok) throw bad(r);
    if (!String(r.j.scope || '').split(' ').includes(SCOPE)) throw no(403, 'Google Drive wasn’t allowed.', 'scope');
    // no lasting pass in the answer and none kept: the app carries on with the short one
    if (r.j.refresh_token) { s.put('drive:keep', { r: r.j.refresh_token, at: Date.now() }); s.delete('drive:gone'); }
    return { ...give(s, r.j), has: !!s.get('drive:keep') };
  }
  const k = s.get('drive:keep'); if (!k) throw no(409, 'Google’s permission isn’t here.', s.get('drive:gone') ? 'gone' : 'none');
  const c = s.get('drive:now'); if (c && c.x - Date.now() > 3e5 && !(body && body.fresh)) return { t: c.t, s: Math.floor((c.x - Date.now()) / 1000) };
  const r = await google(env, { grant_type: 'refresh_token', refresh_token: k.r });
  if (!r.ok && r.j.error === 'invalid_grant') { const n = s.get('drive:keep'); if (n && n.r === k.r) { s.delete('drive:keep'); s.delete('drive:now'); s.put('drive:gone', Date.now()); } throw no(409, 'Google took the permission away.', 'gone'); }
  if (!r.ok) throw bad(r); if (r.j.refresh_token) s.put('drive:keep', { r: r.j.refresh_token, at: Date.now() });
  return give(s, r.j);
}
