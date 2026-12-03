// 校验 extra*.json：与现有字典重复的键单独列出，避免低质量覆盖
const fs = require('fs');
const path = require('path');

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
console.log('当前字典', Object.keys(dict).length);

for (const f of fs.readdirSync(path.join(__dirname, '..', 'dict'))) {
  if (!f.endsWith('.json')) continue;
  const p = path.join(__dirname, '..', 'dict', f);
  let obj;
  try { obj = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { console.log(f, 'JSON 解析失败', e.message); continue; }
  const keys = Object.keys(obj);
  const dup = keys.filter(k => dict[k]);
  const same = dup.filter(k => dict[k] === obj[k]);
  const diff = dup.filter(k => dict[k] !== obj[k]);
  console.log(`\n${f}: ${keys.length} 条 | 已有 ${dup.length}（相同 ${same.length} / 不同 ${diff.length}）`);
  for (const k of diff.slice(0, 25)) console.log(`   覆盖: "${k}"  旧="${dict[k]}"  新="${obj[k]}"`);
}
