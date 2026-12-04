// v2.38.0 过滤：剔除 Lexical 编辑器内部错误 / 类型名 / 标识符
const fs = require('fs');
const path = require('path');

const all = fs.readFileSync(path.join(__dirname, '_miss_v238.txt'), 'utf8')
  .split('\n').map(s => s.trim()).filter(Boolean);

// Lexical / 编辑器内部断言与错误
const LEXICAL = /^(DOMSlot|Point\.|Anchor |Children of root|LexicalNode|Expected |Unexpected |Cannot use method|KeyboardShortcutMatch|TabNode|A ListItemNode|ListItemNode|Invalid indent|Indent value|MsoList|AbortError|TimeoutError|NotAllowedError|NotFoundError|InvalidStateError|NotReadableError|SecurityError|NetworkError|QuotaExceededError|DataError|SyntaxError|TypeError|RangeError|ReferenceError|EvalError|URIError|AggregateError|DOMException|HierarchyRequestError|WrongDocumentError|InvalidCharacterError|InvalidModificationError|InvalidNodeTypeError|NoModificationAllowedError|NotSupportedError|OperationError|OverconstrainedError|PatternError|VersionError)/;

// PascalCase 类型/字段名（无空格且每个词首字母大写）
const isTypeName = s => /^[A-Z][a-zA-Z0-9]*$/.test(s) && !/\s/.test(s);

// camelCase / snake_case 标识符
const isIdent = s => /^[a-z][a-zA-Z0-9_]*$/.test(s) || /^[a-z0-9]+(_[a-z0-9]+)+$/i.test(s);

// 含方法调用的
const isCode = s => /\.(getNode|insertChild|removeChild|replaceChild|createDOM|createParentElementNode|isBefore|spliceText|setDetail|setMode)\b/.test(s);

const keep = [];
const dropped = [];
for (const s of all) {
  if (LEXICAL.test(s)) { dropped.push(['lexical', s]); continue; }
  if (isCode(s)) { dropped.push(['code', s]); continue; }
  if (isTypeName(s)) { dropped.push(['typename', s]); continue; }
  if (isIdent(s)) { dropped.push(['ident', s]); continue; }
  keep.push(s);
}

fs.writeFileSync(path.join(__dirname, '_todo_v238.txt'), keep.join('\n'));
console.log(`原始 ${all.length} | 过滤后 ${keep.length} | 剔除 ${dropped.length}`);
console.log('\n=== 保留 ===');
keep.forEach((s, i) => console.log(String(i + 1).padStart(4) + '. ' + s));
