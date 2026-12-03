// 校验汉化是否生效：读侧栏/设置页/右键菜单相关文案
// 端口自动解析：CDP_PORT 环境变量 → %APPDATA%\Antigravity\DevToolsActivePort 首行 → 9222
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

(async () => {
  const list = await get('/json/list');
  const pages = list.filter(t => t.type === 'page' && t.url && !/^(data:|plugin:|devtools:)/.test(t.url));
  const page = pages.find(t => /Antigravity\s*$/.test(t.title || '')) || pages[0];
  if (!page) { console.log('没有可用页面（窗口可能最小化）'); process.exit(1); }
  console.log('PORT', PORT, '| page:', (page.title || '').slice(0, 60));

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

  const script = `(function(){
    const pick = sel => [...document.querySelectorAll(sel)]
      .map(e => (e.innerText || '').trim())
      .filter(t => t && t.length < 30);
    const uniq = a => [...new Set(a)];
    const english = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while (n = w.nextNode()) {
      const t = (n.textContent || '').trim();
      if (t.length < 3 || t.length > 40) continue;
      if (!/^[A-Za-z][A-Za-z ,.'\\/():!?-]*$/.test(t)) continue;
      const e = n.parentElement;
      if (!e || e.getBoundingClientRect().width === 0) continue;
      if (e.closest('.monaco-editor,pre,code,.xterm,textarea,[contenteditable="true"]')) continue;
      english.push(t);
    }
    return JSON.stringify({
      title: document.title,
      sidebar: uniq(pick('[data-testid=new-conversation-button],[data-testid=conversation-row-sidebar],nav button,nav a')).slice(0, 20),
      titlebar: uniq(pick('[data-testid=title-menu-bar-item]')),
      englishLeft: uniq(english).slice(0, 40),
      englishCount: uniq(english).length
    }, null, 1);
  })()`;

  console.log(await ev(script));
  ws.close();
  process.exit(0);
})();
