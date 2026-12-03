// 扫描设置页所有标签的英文残留
const http = require('http');
const fs = require('fs');
const path = require('path');

function resolvePort() {
  if (process.env.CDP_PORT) return Number(process.env.CDP_PORT);
  try {
    const p = path.join(process.env.APPDATA, 'Antigravity', 'DevToolsActivePort');
    const first = fs.readFileSync(p, 'utf8').split(/\r?\n/)[0].trim();
    if (/^\d+$/.test(first)) return Number(first);
  } catch (e) {}
  return 9222;
}
const PORT = resolvePort();
const get = p => new Promise((res, rej) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
    let b = '';
    r.on('data', c => (b += c));
    r.on('end', () => { try { res(JSON.parse(b)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

const NAV = ['General', 'App', 'Appearance', 'Shortcuts', 'Notifications', 'Models', 'Browser', 'antigravity', 'Conversations', 'Provide Feedback', 'Account'];

(async () => {
  const list = await get('/json/list');
  const pages = list.filter(t => t.type === 'page' && t.url && !/^(data:|plugin:|devtools:)/.test(t.url));
  const page = pages.find(t => /Antigravity\s*$/.test(t.title || '')) || pages[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const send = (method, params) => new Promise((res, rej) => {
    const mid = ++id;
    pending.set(mid, { res, rej });
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    }
  });
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  const ev = js => send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true })
    .then(r => r.exceptionDetails
      ? 'ERR:' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text)
      : r.result.value);

  // 打开设置（Ctrl+,）
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ',', code: 'Comma', windowsVirtualKeyCode: 188, modifiers: 2 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ',', code: 'Comma', windowsVirtualKeyCode: 188, modifiers: 2 });
  await new Promise(r => setTimeout(r, 1500));

  const scan = `(function(){
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while (n = w.nextNode()) {
      const t = (n.textContent || '').trim();
      if (t.length < 3 || t.length > 60) continue;
      if (!/^[A-Za-z][A-Za-z0-9 ,.'\\/():!?&%+-]*$/.test(t)) continue;
      const e = n.parentElement;
      if (!e || e.getBoundingClientRect().width === 0) continue;
      if (e.closest('.monaco-editor,pre,code,.xterm,textarea,[contenteditable="true"]')) continue;
      out.push(t);
    }
    return JSON.stringify([...new Set(out)]);
  })()`;

  const all = new Map();
  for (const nav of NAV) {
    const clicked = await ev(`(function(){const el=document.querySelector('[data-testid="settings-nav-item-${nav}"]');if(!el)return 'NOTFOUND';el.click();return 'ok';})()`);
    await new Promise(r => setTimeout(r, 700));
    const items = await ev(scan);
    if (clicked === 'ok' && items && items !== 'undefined') {
      try { for (const t of JSON.parse(items)) all.set(t, nav); } catch (e) {}
    }
    console.log(`${nav.padEnd(18)} ${clicked}`);
  }

  console.log('\n=== 设置页英文残留 ===');
  const groups = {};
  for (const [t, nav] of all) (groups[nav] = groups[nav] || []).push(t);
  for (const nav of Object.keys(groups)) console.log(`\n[${nav}] (${groups[nav].length})\n  ` + groups[nav].slice(0, 30).join('\n  '));
  console.log(`\n合计 ${all.size} 条`);
  ws.close();
  process.exit(0);
})();
