// 定位 ELK 布局库在 main.js 中的字节范围，用于排除其内部参数
const fs = require('fs');
const path = require('path');

const text = fs.readFileSync(path.join(__dirname, '_main_v237.js'), 'utf8');

const probes = [
  'Algorithm for packing of unconnected boxes',
  'Node Promotion Strategy',
  'elk.layered',
  'Edge Routing Mode',
  'Polyomino Traversal Strategy',
  'Greedy Switch Crossing Minimization',
  'Topdown Scale Factor',
  'org.eclipse.elk',
  'Hierarchy Handling',
];
for (const p of probes) {
  const idx = text.indexOf(p);
  console.log(`${idx === -1 ? 'NOTFOUND' : String(idx).padStart(9)}  ${p}`);
}

// 统计所有命中位置的分布，找出连续区段
const all = [];
const probeAll = ['elkjs', 'org.eclipse.elk', 'ELK', 'elk.'];
for (const p of probeAll) {
  let i = -1, n = 0;
  while ((i = text.indexOf(p, i + 1)) !== -1 && n < 200000) { all.push(i); n++; }
  console.log(`\n"${p}" 出现 ${n} 次`);
}
