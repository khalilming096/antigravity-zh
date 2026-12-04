// v2.38.0 新增文案定位：从运行中的 /main.js 提取，只看指定关键词附近
const fs = require('fs');
const path = require('path');
const http = require('http');

const DP = path.join(process.env.APPDATA, 'Antigravity', 'DevToolsActivePort');
const port = fs.readFileSync(DP, 'utf8').split(/\r?\n/)[0].trim();

function get(url) {
  return new Promise((res, rej) => {
    http.get(url, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(d)); }).on('error', rej);
  });
}

(async () => {
  const list = JSON.parse(await get(`http://127.0.0.1:${port}/json/list`));
  const page = list.find(t => t.type === 'page' && /127\.0\.0\.1/.test(t.url));
  if (!page) { console.log('no page'); return; }
  const m = page.url.match(/https:\/\/127\.0\.0\.1:(\d+)/);
  const uiPort = m ? m[1] : null;
  console.log('UI_PORT', uiPort, '| url', page.url);

  const bundle = await get(`https://127.0.0.1:${uiPort}/main.js`, { rejectUnauthorized: false }).catch(async () => {
    // 用 https + 忽略自签名
    const https = require('https');
    return new Promise((res, rej) => {
      https.get(`https://127.0.0.1:${uiPort}/main.js`, { rejectUnauthorized: false }, r => {
        let d = ''; r.on('data', c => d += c); r.on('end', () => res(d));
      }).on('error', rej);
    });
  });
  console.log('bundle size', bundle.length);
  fs.writeFileSync(path.join(__dirname, '_ui_v238.js'), bundle);

  const KEYS = ['Hide snow', 'Seasonal touches', 'Small holiday details', 'Hide name and email',
                'API Keys', 'your Google AI Studio key', 'Gemini API Key', 'snow'];
  for (const k of KEYS) {
    const idx = bundle.indexOf(k);
    if (idx < 0) { console.log(`\n[${k}] NOT FOUND`); continue; }
    console.log(`\n[${k}] @${idx}`);
    console.log(bundle.slice(Math.max(0, idx - 260), idx + 260).replace(/\n/g, ' '));
  }
})();
