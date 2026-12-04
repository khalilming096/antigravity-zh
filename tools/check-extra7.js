const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(process.env.APPDATA, 'AntigravityChinesePatch', 'preload.js'), 'utf8');
const start = src.indexOf('const dictionary = {');
const end = src.indexOf('\n};', start);
const re = /"((?:[^"\\]|\\.)*)"\s*:\s*"((?:[^"\\]|\\.)*)"/g;
const dict = {};
let m;
while ((m = re.exec(src.slice(start, end + 3)))) {
  try { dict[JSON.parse('"' + m[1] + '"')] = JSON.parse('"' + m[2] + '"'); } catch (e) {}
}
console.log('字典条目', Object.keys(dict).length);

const extra = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'dict', 'extra7.json'), 'utf8'));
console.log('extra7 条数', Object.keys(extra).length);

const conflicts = [];
const fresh = [];
for (const [k, v] of Object.entries(extra)) {
  if (dict[k] !== undefined) conflicts.push([k, dict[k], v]);
  else fresh.push(k);
}
console.log(`\n新增 ${fresh.length} | 覆盖(现有不同) ${conflicts.length}`);
if (conflicts.length) {
  console.log('\n=== 会被覆盖的现有条目 ===');
  conflicts.forEach(([k, oldV, newV]) => console.log(`  ${JSON.stringify(k)}\n    旧: ${oldV}\n    新: ${newV}`));
}

// 检查危险的过短键
const short = Object.keys(extra).filter(k => k.trim().length <= 3);
console.log('\n过短键:', short.length ? short.join(', ') : '无');
