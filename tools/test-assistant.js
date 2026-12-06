/*
 * 智能体入口页测试：node tools/test-assistant.js
 * 断言：可解析、无判定逻辑标识、无红黄绿分级、六个跳转、120、不做诊断、无外部脚本、:root 变量与 index 一致
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

const errors = [];
let total = 0;
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

const html = read('site/assistant.html');
const idx = read('site/index.html');

/* 1 文件存在且能被解析（基本结构） */
ok('文件存在且为完整 HTML', html.length > 500 && /^<!DOCTYPE html>/i.test(html) && html.indexOf('</html>') !== -1, html.length + 'B');

/* 2 不含判定逻辑标识 */
const banned = /\b(DIR|RED|analyze|renderTriage|medAnswer|medCheck)\b/;
const bm = html.match(banned);
ok('不含判定函数/数组标识', !bm, bm && bm[0]);

/* 3 不含红黄绿分级结论字符串 */
ok('不含「红 · /黄 · /绿 · 」分级', html.indexOf('红 · ') === -1 && html.indexOf('黄 · ') === -1 && html.indexOf('绿 · ') === -1);

/* 4 六个菜单跳转（逐个） */
[['index.html#/triage', '症状自查'], ['index.html#/medask', '用药问答'], ['index.html#/medquery', '用药自查'],
 ['index.html#/skin', '皮肤拍照'], ['chronic.html', '慢病随访'], ['index.html#/profile', '我的档案']].forEach(function (x) {
  ok('菜单跳转 ' + x[1] + ' → ' + x[0], html.indexOf('href="' + x[0] + '"') !== -1, x[0]);
});

/* 5 120 急救提示 */
ok('含 120 急救提示', html.indexOf('120') !== -1);

/* 6 不做诊断或等价声明 */
ok('含「不做诊断」声明', html.indexOf('不做诊断') !== -1);

/* 7 无外部脚本依赖 */
ok('无 <script src= 外部依赖', !/<script\s+src=/i.test(html));

/* 8 :root 变量名与 index 完全一致 */
function rootVars(h) {
  const s = h.indexOf('  :root{');
  if (s < 0) return [];
  const e = h.indexOf('}', s);
  const block = h.slice(s, e + 1);
  const names = [];
  const re = /(--[a-zA-Z0-9-]+)\s*:/g;
  let m;
  while ((m = re.exec(block))) names.push(m[1]);
  return names.sort();
}
const a = rootVars(html), b = rootVars(idx);
ok(':root 变量名与 index 完全一致（数量+名称）', a.length === b.length && a.join(',') === b.join(','), 'assistant=' + a.length + ' index=' + b.length);

if (errors.length) {
  console.error('智能体入口页校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('智能体入口页 ' + total + '/' + total + ' 通过（导航/无判定/六跳转/120/不做诊断/无外链/令牌一致）');