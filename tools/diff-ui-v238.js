// v2.38.0 文案提取：排除 ELK / Monaco / 主题注册表区段后与现有字典比对
const fs = require('fs');
const path = require('path');

const BUNDLE = path.join(__dirname, '_ui_v238.js');
const text = fs.readFileSync(BUNDLE, 'utf8');
console.log('bundle', text.length, 'bytes');

// ---- 1. 内部库区段 ----
function spanOf(needle, pad) {
  let first = -1, last = -1, i = -1;
  while ((i = text.indexOf(needle, i + 1)) !== -1) { if (first < 0) first = i; last = i; }
  if (first < 0) return null;
  return [Math.max(0, first - pad), Math.min(text.length, last + needle.length + pad)];
}
const spans = [];
for (const n of ['org.eclipse.elk', 'elk.layered']) {
  const s = spanOf(n, 150000);
  if (s) spans.push({ name: n, a: s[0], b: s[1] });
}
for (const n of ['editorBackground', 'workbench.colorCustomizations', 'list.hoverBackground', 'minimap.background']) {
  const i = text.indexOf(n);
  if (i !== -1) spans.push({ name: n, a: Math.max(0, i - 400000), b: Math.min(text.length, i + 400000) });
}
spans.sort((x, y) => x.a - y.a);
const merged = [];
for (const s of spans) {
  const last = merged[merged.length - 1];
  if (last && s.a <= last.b) last.b = Math.max(last.b, s.b);
  else merged.push({ a: s.a, b: s.b, name: s.name });
}
console.log('内部库区段:');
for (const s of merged) console.log(`  ${s.a} - ${s.b}  (${((s.b - s.a) / 1e6).toFixed(2)} MB)  ${s.name}`);
const inInternal = pos => merged.some(s => pos >= s.a && pos <= s.b);

// ---- 2. 提取候选 ----
const cand = new Map();
const push = (s, pos, tag) => {
  if (!s) return;
  s = s.trim();
  if (s.length < 2 || s.length > 70) return;
  if (!/[A-Za-z]/.test(s) || !/[a-z]/.test(s)) return;
  if (!/^[A-Za-z0-9]/.test(s)) return;
  if (/^[a-z0-9_\-]+$/.test(s)) return;
  if (/^https?:|^\/|\.(js|json|css|png|svg|ts|tsx|md)$/i.test(s)) return;
  if (/[{}<>$`\\]/.test(s)) return;
  if (s === s.toUpperCase() && s.length > 3) return;
  if (inInternal(pos)) return;
  if (!cand.has(s)) cand.set(s, { pos, tag });
};

const patterns = [
  [/children:\s*"([^"\\]{2,70})"/g, 'children'],
  [/[},]\s*"([A-Z][^"\\]{1,69})"\s*\)/g, 'jsx'],
  [/aria-label:\s*"([^"\\]{2,70})"/g, 'aria'],
  [/placeholder:\s*"([^"\\]{2,70})"/g, 'placeholder'],
  [/(?:title|alt|label|tooltip|description|heading|message|confirmText|cancelText|buttonText|emptyText|hint|subtitle|summary):\s*"([^"\\]{2,70})"/g, 'prop'],
  [/\btr\(\s*"([^"\\]{2,70})"\s*\)/g, 'tr'],
];
for (const [re2, tag] of patterns) {
  let x;
  while ((x = re2.exec(text))) push(x[1], x.index, tag);
}

// ---- 3. 比对字典 ----
const PRELOAD = path.join(process.env.APPDATA, 'AntigravityChinesePatch', 'preload.js');
const src = fs.readFileSync(PRELOAD, 'utf8');
const start = src.indexOf('const dictionary = {');
const end = src.indexOf('\n};', start);
const dict = {};
const re = /"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
let m;
while ((m = re.exec(src.slice(start, end + 3)))) {
  try { dict[JSON.parse('"' + m[1] + '"')] = JSON.parse('"' + m[2] + '"'); } catch (e) {}
}

const keys = [...cand.keys()];
const miss = keys.filter(k => !dict[k]);
console.log(`\n候选 ${keys.length} | 已覆盖 ${keys.length - miss.length} | 缺失 ${miss.length}`);
fs.writeFileSync(path.join(__dirname, '_miss_v238.txt'), miss.join('\n'));
miss.forEach((s, i) => console.log(String(i + 1).padStart(4) + '. ' + s));
