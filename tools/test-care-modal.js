/*
 * 重复查询/复诊提醒弹窗校验：node tools/test-care-modal.js
 *
 * 断言：careBanner 改为模态遮罩、CSS 固定全屏、renderCareBanner 锁滚动、
 * 按钮文案保留、且没有「点遮罩关闭」逻辑。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

let total = 0; const errors = [];
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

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

/* 1 仍用 careBanner id，类改为 care-mask hidden */
ok('careBanner 使用 care-mask hidden',
  html.indexOf('class="care-mask hidden" id="careBanner"') !== -1, '未找到');

/* 2 careBanner 标签是 dialog + aria-modal */
const tag = (html.match(/<div[^>]*id="careBanner"[^>]*>/) || [''])[0];
ok('careBanner 是 dialog 模态框',
  tag.indexOf('role="dialog"') !== -1 && tag.indexOf('aria-modal="true"') !== -1, tag);

/* 3 .care-mask 固定定位 */
const maskRule = (html.match(/\.care-mask\{[\s\S]*?\}/) || [''])[0];
ok('.care-mask 固定全屏',
  maskRule.indexOf('position:fixed') !== -1, 'len=' + maskRule.length);

/* 4 隐藏规则 */
ok('.care-mask.hidden 隐藏', html.indexOf('.care-mask.hidden{display:none}') !== -1, '未找到');

/* 5 renderCareBanner 设置 care-mask 与锁滚动 */
const fn = extractFn(html, 'renderCareBanner');
ok('renderCareBanner 设置 care-mask 与 care-open',
  fn.indexOf("box.className = 'care-mask'") !== -1 && fn.indexOf("classList.add('care-open')") !== -1,
  'len=' + fn.length);

/* 6 按钮文案保留 */
['知道了', '这个方向不再提醒', '好多了', '还没好'].forEach(function (t) {
  ok('含按钮文案「' + t + '」', html.indexOf(t) !== -1, 'missing');
});

/* 7 没有「点遮罩关闭」逻辑；点击委托仍只在 [data-care] 上处理 */
ok('未实现点遮罩关闭',
  !/e\.target\s*===\s*[^;\n]*careBanner/.test(html), 'matched');
ok('点击委托仍只处理 [data-care]',
  html.indexOf("closest('[data-care]')") !== -1, 'missing');

if (errors.length) {
  console.error('提醒弹窗校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('提醒弹窗 ' + total + '/' + total + ' 通过（模态遮罩 / 固定全屏 / 锁滚动 / 文案保留 / 无遮罩关闭）');