// 离线验证：右键菜单 hook 是否真能翻译 items[].label
const fs = require('fs');
const path = require('path');
const os = require('os');

// ---- 1. DOM / window 桩 ----
global.window = {
  addEventListener() {}, removeEventListener() {},
  requestIdleCallback() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
  location: { href: 'http://x', pathname: '/' }
};
const fakeEl = () => ({
  nodeType: 1, childNodes: [], querySelectorAll: () => [], querySelector: () => null,
  getAttribute: () => null, setAttribute() {}, addEventListener() {},
  style: {}, appendChild() {}, innerText: '', textContent: ''
});
global.document = {
  readyState: 'complete',
  documentElement: fakeEl(), body: fakeEl(),
  createTreeWalker: () => ({ nextNode: () => null }),
  addEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
  createElement: fakeEl, visibilityState: 'visible'
};
global.navigator = { language: 'zh-CN', languages: ['zh-CN'] };
global.location = global.window.location;
global.MutationObserver = class { observe() {} disconnect() {} };
global.HTMLElement = class {};
global.Node = { TEXT_NODE: 3, ELEMENT_NODE: 1 };
global.NodeFilter = { SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2 };

// ---- 2. electron 桩（记录 invoke 调用）----
const calls = [];
global.__ELECTRON__ = {
  ipcRenderer: {
    invoke(channel) {
      calls.push({ channel, args: Array.prototype.slice.call(arguments, 1) });
      return Promise.resolve('ok');
    },
    on() {}, send() {}
  },
  contextBridge: { exposeInMainWorld() {} },
  webFrame: { executeInAllFrames() {} },
  app: { getVersion: () => '2.37.0' }
};

// ---- 3. 加载 preload ----
const PRELOAD = path.join(process.env.APPDATA, 'AntigravityChinesePatch', 'preload.js');
let src = fs.readFileSync(PRELOAD, 'utf8');
src = src.replace(/require\(\s*['"]electron['"]\s*\)/g, 'global.__ELECTRON__');
const tmp = path.join(os.tmpdir(), 'preload_hook_test_' + Date.now() + '.cjs');
fs.writeFileSync(tmp, src);
const mod = require(tmp);
console.log('字典条目:', Object.keys(mod.dictionary).length);

// ---- 4. 构造菜单模板并调用被 hook 的 invoke ----
const items = [
  { id: 'copy', label: 'Copy', accelerator: 'CmdOrCtrl+C' },
  { type: 'separator' },
  { id: 'rename', label: 'Rename' },
  { id: 'pin', label: 'Pin' },
  { id: 'unread', label: 'Mark Unread' },
  { id: 'split', label: 'Split' },
  { id: 'archive', label: 'Archive' },
  { id: 'delete', label: 'Delete' },
  { id: 'sub', label: 'More', submenu: [
    { label: 'Copy as Markdown' },
    { label: 'Hide from Sidebar' },
    { label: 'Fork in Current Folder' },
    { label: 'Trajectory Stats' }
  ]}
];

global.__ELECTRON__.ipcRenderer.invoke('window:show-context-menu', items).then(() => {
  console.log('\n=== 翻译结果 ===');
  const walk = (arr, indent) => {
    for (const it of arr) {
      if (it.type === 'separator') continue;
      console.log(indent + (it.label !== undefined ? it.label : '(no label)'));
      if (Array.isArray(it.submenu)) walk(it.submenu, indent + '    ');
    }
  };
  walk(items, '  ');

  const flat = [];
  const collect = arr => arr.forEach(i => { if (i.label) flat.push(i.label); if (i.submenu) collect(i.submenu); });
  collect(items);
  const stillEnglish = flat.filter(s => /^[A-Za-z][A-Za-z .&]*$/.test(s));
  console.log(`\n共 ${flat.length} 项，仍为纯英文 ${stillEnglish.length} 项: ${stillEnglish.join(' | ') || '无'}`);

  // 其他 channel 应原样透传
  global.__ELECTRON__.ipcRenderer.invoke('some:other-channel', { a: 1 }).then(() => {
    const other = calls.filter(c => c.channel !== 'window:show-context-menu');
    console.log(`\n其他 channel 透传: ${other.length} 次 -> ${other.map(o => o.channel).join(',')}`);
    fs.unlinkSync(tmp);
    process.exit(0);
  });
}).catch(e => { console.error('FAIL', e); process.exit(1); });
