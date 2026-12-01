/*
 * 设计令牌守卫测试：node tools/test-visual-tokens.js
 *
 * 从 site/index.html 抽取 <style>，断言字号/间距已收敛到令牌：
 * 1. font-size 不同取值 ≤ 7 种
 * 2. ≥80% 的 font-size 声明使用 var(--fs-*)
 * 3. padding 间距取值 ≤ 12 种（>32px 的布局尺寸按“布局维度”单独排除，不算间距档位）
 * 4. 不存在小于 11px 的 font-size
 * 5. 不存在 font-size 小数（如 12.3px）
 * 不通过打印明细。
 */
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'site', 'index.html'), 'utf8');
const m = html.match(/<style>([\s\S]*?)<\/style>/);
if (!m) { console.error('未找到 <style>'); process.exit(1); }
const css = m[1];

const errors = [];
const detail = [];

/* ---------- 1 & 2: font-size ---------- */
const fsDecls = Array.from(css.matchAll(/font-size\s*:\s*([^;}]+)/g)).map(x => x[1].trim());
const normFs = v => {
  const t = v.replace(/!important/gi, '').trim();
  if (/^var\(--fs-[1-7]\)$/.test(t)) return t;
  const pm = t.match(/^(\d+(?:\.\d+)?)px$/);
  if (pm) return 'px:' + parseFloat(pm[1]);
  return t;
};
const fsSet = {};
fsDecls.forEach(v => { const k = normFs(v); fsSet[k] = (fsSet[k] || 0) + 1; });
if (Object.keys(fsSet).length > 7) {
  errors.push('font-size 取值超过 7 种：' + Object.keys(fsSet).length + ' 种');
}
detail.push('font-size 取值 ' + Object.keys(fsSet).length + ' 种：' + Object.keys(fsSet).join(', '));

const varCount = fsDecls.filter(v => /var\(--fs-/.test(v)).length;
const varRatio = fsDecls.length ? varCount / fsDecls.length : 0;
if (varRatio < 0.8) errors.push('使用 var(--fs-*) 的 font-size 占比仅 ' + (varRatio * 100).toFixed(0) + '%（要求 ≥80%）');
detail.push('var(--fs-*) 占比 ' + (varRatio * 100).toFixed(0) + '%（' + varCount + '/' + fsDecls.length + '）');

/* ---------- 4: 无 <11px ---------- */
const small = [];
fsDecls.forEach(v => {
  const pm = v.replace(/!important/gi, '').trim().match(/^(\d+(?:\.\d+)?)px$/);
  if (pm && parseFloat(pm[1]) < 11) small.push(v);
});
if (small.length) errors.push('存在 <11px 的 font-size：' + small.join(', '));

/* ---------- 5: 无 font-size 小数 ---------- */
const decimals = [];
fsDecls.forEach(v => { if (/\d+\.\d+px/.test(v) && !/var\(/.test(v)) decimals.push(v); });
if (decimals.length) errors.push('存在 font-size 小数：' + decimals.join(', '));

/* ---------- 3: padding 间距取值 ---------- */
const padAtoms = {};
const layoutDims = {};
Array.from(css.matchAll(/padding(?:-[a-z]+)?\s*:\s*([^;}]+)/g)).forEach(mm => {
  mm[1].trim().split(/\s+/).forEach(tok => {
    if (/^-?\d+(?:\.\d+)?px$/.test(tok)) {
      const n = parseFloat(tok);
      if (n > 32) { layoutDims[tok] = (layoutDims[tok] || 0) + 1; return; } // 布局维度，排除
      padAtoms['px:' + n] = (padAtoms['px:' + n] || 0) + 1;
    } else if (/^var\(--sp-\d\)$/.test(tok)) {
      padAtoms[tok] = (padAtoms[tok] || 0) + 1;
    } else if (tok === '0') {
      padAtoms['px:0'] = (padAtoms['px:0'] || 0) + 1;
    }
  });
});
if (Object.keys(padAtoms).length > 12) {
  errors.push('padding 间距取值超过 12 种：' + Object.keys(padAtoms).length + ' 种 → ' + Object.keys(padAtoms).join(', '));
}
detail.push('padding 间距取值 ' + Object.keys(padAtoms).length + ' 种：' + Object.keys(padAtoms).sort().join(', '));
if (Object.keys(layoutDims).length) {
  detail.push('（已排除的 >32px 布局尺寸：' + Object.keys(layoutDims).sort().join(', ') + '）');
}

if (errors.length) {
  console.error('设计令牌校验失败：');
  errors.forEach(e => console.error('  ✗ ' + e));
  console.error('明细：');
  detail.forEach(d => console.error('  · ' + d));
  process.exit(1);
}
console.log('设计令牌校验通过');
detail.forEach(d => console.log('  · ' + d));