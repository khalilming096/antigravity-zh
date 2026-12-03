const fs = require('fs');
const path = require('path');

const raw = fs.readFileSync(path.join(__dirname, '_missing_v237.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean);

const INTERNAL = [
  /Error$/, /^[A-Z][A-Za-z]*Error\b/, /Exception/, /exhaustiveness/,
  /must (be|return|have)/, /cannot |Cannot /, /is not in/, /not found/i,
  /does not support/, /Invalid /, /Unexpected /, /expected a /i, /Expected /,
  /read-only mode/, /non-empty/, /non-negative/, /deprecated/i,
  /^[A-Z][A-Za-z]+(ID|Id|Name|Path|Summary|Json|Dir|Dirs|Line|Node|Type|Value|Key|Count|Size)$/,
  /^[A-Z][a-zA-Z]*(Node|Slot|Point|Editor|Plugin|Handler|Element|Selection|State)$/,
  /^(DOMSlot|Lexical|TabNode|ListNode|ListItemNode|Mso|Anchor|Point|Children)\b/,
  /^(Animation|Transition)(End|Start|Iteration|Cancel)$/,
  /^-?[\d.]+(px|em|rem|%)$/,
  /^[A-Z_]+$/,
  /^(Query|Pattern|Instruction|Arguments|ArgumentsJson|Questions|Url|PageId|AllowDirs|OnlyPaths|SearchDirectory|DirectoryPath|TargetFile|StartLine|EndLine|AbsolutePath|ServerName|ToolName|ModelName|IsSkillFile|RecordingName|TaskName|TaskSummary|ReusedSubagentId|ReusedSubagentID|ForeignFieldError)$/,
  /[A-Za-z]+\.[a-zA-Z]+\(\)/,          // foo.bar()
  /^[a-z]+[A-Z][a-zA-Z]*$/,            // camelCase
  /^[a-z0-9]+(-[a-z0-9]+)+$/,          // kebab
  /^[\w.]+\/[\w./-]+$/,                // path
  /\{[^}]*\}|\[[^\]]*\]|\$\{/,         // 模板/占位
  /^[a-z]+(_[a-z]+)+$/,                // snake_case
];

const keep = [];
const drop = [];
for (const s of raw) {
  if (INTERNAL.some(r => r.test(s))) { drop.push(s); continue; }
  // 必须像人话：至少 2 个词，或者首字母大写且含小写
  const words = s.split(/\s+/);
  if (words.length < 2) { drop.push(s); continue; }
  keep.push(s);
}

fs.writeFileSync(path.join(__dirname, '_todo_v237.txt'), keep.join('\n'));
console.log('原始', raw.length, '→ 保留', keep.length, '丢弃', drop.length);
console.log('\n===== 待译清单 =====');
keep.forEach((s, i) => console.log(String(i + 1).padStart(4) + '. ' + s));
