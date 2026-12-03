// 统计 v2.37.0 UI 文案覆盖率（_ui_v237.txt 中有多少已在字典里）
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

const list = fs.readFileSync(path.join(__dirname, '_ui_v237.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
const miss = list.filter(s => !dict[s]);
console.log(`v2.37.0 UI 文案 ${list.length} 条，已覆盖 ${list.length - miss.length}，覆盖率 ${((list.length - miss.length) / list.length * 100).toFixed(1)}%`);
console.log(`\n未覆盖 ${miss.length} 条：`);
miss.forEach((s, i) => console.log(String(i + 1).padStart(3) + '. ' + s));
