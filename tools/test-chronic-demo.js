/*
 * 慢病随访示例数据标记/清除测试：node tools/test-chronic-demo.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'chronic.html'), 'utf8');

let total = 0; const errors = [];
const ok = (name, cond, expected, actual) => { total++; if (!cond) errors.push(name + '：期望 ' + expected + '，实际 ' + actual); };

function extractFn(src, name) {
  const s = src.indexOf('function ' + name + '(');
  if (s < 0) return '';
  const i = src.indexOf('{', s);
  let d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) return src.slice(s, j + 1); }
  }
  return '';
}

/* 1 示例记录带 demo: true */
ok('示例记录包含 demo: true',
  html.indexOf("note: '示例数据', demo: true") !== -1, "存在 demo: true", 'missing');

/* 2 demoDays 同时判断 demo 与 note 兜底 */
const demoFn = extractFn(html, 'demoDays');
ok('demoDays 存在且同时判断 l.demo 与 note === 示例数据',
  !!demoFn && demoFn.indexOf('l.demo') !== -1 && demoFn.indexOf("l.note === '示例数据'") !== -1,
  '含 l.demo 与 note 兜底', 'len=' + demoFn.length);

/* 3 首次填入确认含「不是你的真实记录」 */
ok('sampleBtn 确认文案含「不是你的真实记录」',
  html.indexOf('不是你的真实记录') !== -1, '存在', 'missing');

/* 4 clearDemo 按钮与监听存在 */
ok('存在 clearDemo 按钮与 clearDemoBtn 监听',
  html.indexOf('id="clearDemo"') !== -1 && html.indexOf('clearDemoBtn') !== -1,
  '两者都出现', 'missing');

/* 5 清除示例只删单天，不清空整个 state.logs */
const clearStart = html.indexOf('var clearDemoBtn');
const clearEnd = html.indexOf('/* ---------------- 启动', clearStart);
const clearSeg = (clearStart >= 0 && clearEnd > clearStart) ? html.slice(clearStart, clearEnd) : '';
ok('清除示例用 delete state.logs[d]，非清空整个 state.logs',
  clearSeg.indexOf('delete state.logs[d]') !== -1 && clearSeg.indexOf('state.logs = {}') === -1,
  '仅 delete 单天', 'len=' + clearSeg.length);

if (errors.length) {
  console.error('示例数据校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('示例数据 ' + total + '/' + total + ' 通过（demo 标记 / demoDays / 首次确认 / 清除按钮 / 只删示例天）');