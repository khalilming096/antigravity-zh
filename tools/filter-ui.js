const fs = require('fs');
const path = require('path');

const all = fs.readFileSync(path.join(__dirname, '_todo_v237.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean);

// 主题颜色/样式描述（VS Code workbench color registry，用户几乎看不到，且极长）
const COLORWORDS = /^(The |A |If set, |An? |Use the default|None \(|Style (for|to)|Background|Foreground|Border|Color|Colors|Outline|Shadow|Scrollbar|Minimap|Toolbar|Button|Dropdown|Input|List\/Tree|Editor|Diff|Current|Incoming|Common ancestor|Highlight|Secondary|Active |Inactive |Guide line|Axis |Line color|Text color|Fill |Stroke |Tree stroke|Table border|Action List|Quick picker|Output view|Status bar|Title bar|Overview ruler|Token background|Please use quickInput|Snippet |Widget |Breadcrumb|Problems |Peek view|Panel |Side bar|Activity bar|Badge|Notification|Welcome page|Settings |Keybinding|Command |Toggle |Checkbox|Radio|Progress|Selection |Word highlight|Find match|Range highlight|Symbol icon|Git |Editor group|Tab |Open |Untitled|Disabled|Focused|No |Checksum|Zebra|Description|Required|Optional)/;

// ELK 图布局库内部参数（调试面板专用，不进 UI）
const ELK = /^(ELK |Polyomino|Connected Components|Access to the|List of Polyominoes|Force Model|Determines |Repulsive |FR Temperature|Eades |Factor for|Fixed Position|Prevent that|Desired |Layout Dimension|Dimensions that|Stress |Termination criterion|Iteration |Direction |Feedback |Interactive |Merge |Allow Non-Flow|Port Sorting|How much effort|Add Unnecessary|Generate Position|Cycle Breaking|Node Layering|Strategy for|Layer |Max Node|Limits the number|Crossing |Force Node|Hierarchical |How likely|Semi-Interactive|In Layer|Position |Greedy Switch|Node Placement|Favor |BK |Linear Segments|Node Flexibility|Self-Loop|Spline |Sloppy |Sloped |Spacing |Edge |Node Node|Shortness|Straightness|Tries to|Post Compaction|Specifies whether|High Degree|Makes room|Whether a node|Graph Wrapping|Additional Wrapped|Correction Factor|Cutting |Manually Specified|Allows the user|MSD |Validification|Valid Indices|Improve |Distance Penalty|Consider |No Model Order|Long Edge|Crossing Counter|Weighting of|Which weighting|Tree Level|Edge Routing|Anonymous function|Child movement|Before removing|After removing|Array types|Can't add|Initial capacity|Negative initial|Non-positive|There is no more|Method to decide|Invalid |Unexpected |Expected )/;

const MONACO_EXT = /^(DecoratorPastePlugin|Worker environment|ERR_DISALLOWED_URL|NAVIGATION_BLOCKED|WebMCP unavailable|Only element or decorator|Encountered errors while disposing|Model context updates|Auto-dismissed due to)/;

const BRAND = /^(Google Chat|Google Drive|Google Chrome|Google Antigravity|Google Privacy|Google Cloud|Google Docs|Google Sheets)$/;

const keep = [];
for (const s of all) {
  if (COLORWORDS.test(s)) continue;
  if (ELK.test(s)) continue;
  if (MONACO_EXT.test(s)) continue;
  keep.push(s);
}

fs.writeFileSync(path.join(__dirname, '_ui_v237.txt'), keep.join('\n'));
console.log('过滤后 UI 文案:', keep.length);
keep.forEach((s, i) => console.log(String(i + 1).padStart(4) + '. ' + s));
