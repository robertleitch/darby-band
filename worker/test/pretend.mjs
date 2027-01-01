// A pretend Claude for tests: nothing leaves this computer and nothing is paid for. answer(kind, text, pics) gives back the JSON Claude would write
import http from 'node:http';
export const calls = [];
export function pretend(port, answer, o = {}) {
  return new Promise(ok => { const s = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', async () => {
    const m = JSON.parse(b), C = m.messages[0].content, text = C.filter(c => c.type === 'text').map(c => c.text).join('\n'), pics = C.filter(c => c.type === 'image').length, sys = m.system[0].text, kind = /Give the box as/.test(sys) ? 'find' : /up close at one move/.test(sys) ? 'close' : /still pictures from/.test(sys) ? 'look' : /Put first what changes/.test(sys) ? 'think' : /in the middle of asking/.test(sys) ? 'next' : 'story';
    if (/count_tokens/.test(q.url)) { calls.push('count'); r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ input_tokens: Math.round(text.length / 3) })); }
    calls.push(kind); const a = await answer(kind, text, pics, m); if (a && a.fail) { r.statusCode = a.fail; r.setHeader('content-type', 'application/json'); return r.end(JSON.stringify({ type: 'error', error: { type: 'x', message: a.say || 'no' } })); }
    r.setHeader('content-type', 'text/event-stream'); const ev = (t, d) => r.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`), U = { input_tokens: 1000 + pics * 700, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
    ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: m.model, content: [], stop_reason: null, usage: { ...U, output_tokens: 1 } } }); ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    const t = JSON.stringify(a), n = Math.ceil(t.length / 30); for (let i = 0; i < 30; i++) { ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t.slice(i * n, i * n + n) } }); await new Promise(z => setTimeout(z, o.slow || 5)); }
    ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: (a && a.stop) || 'end_turn' }, usage: { output_tokens: Math.round(t.length / 4) } }); ev('message_stop', {}); r.end(); }); }).listen(port, () => ok(s)); }); }
