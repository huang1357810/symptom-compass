/*
 * 结果页关联 3D 图测试：node tools/test-rel3d.js
 * 从 site/index.html 的 /* REL3D-START … REL3D-END * / 代码块里提取纯函数源码，
 * 用 new Function 执行后断言：节点数、确定性、angX clamp、病名截断、不含 Math.random。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

const blockMatch = html.match(/\/\* REL3D-START[\s\S]*?\/\* REL3D-END \*\//);
const block = blockMatch ? blockMatch[0] : '';

function extractFn(code, name) {
  const start = code.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = code.indexOf('{', start);
  if (i < 0) return '';
  let depth = 0;
  for (let j = i; j < code.length; j++) {
    if (code[j] === '{') depth++;
    else if (code[j] === '}') { depth--; if (depth === 0) return code.slice(start, j + 1); }
  }
  return '';
}

const errors = [];
let total = 0;
const ok = (n, c, d) => { total++; if (!c) errors.push(n + (d ? '：' + d : '')); };

ok('找到 REL3D 代码块', !!block && block.length > 200, String(block.length));
ok('rel3d 代码不含 Math.random 调用', !/Math\.random/.test(block));

const fns = ['rel3dTruncateName', 'rel3dClampAngX', 'rel3dBuildNodes'].map(n => extractFn(block, n));
ok('三个纯函数均可提取', fns.every(f => f.length > 0), fns.map(f => f.length).join(','));

let R = {};
try {
  R = new Function(fns.join('\n') + '\nreturn { rel3dTruncateName, rel3dClampAngX, rel3dBuildNodes };')();
} catch (e) {
  errors.push('函数执行失败：' + e.message);
}

const SYM = {
  a: { label: '甲疼' }, b: { label: '乙热' }, c: { label: '丙咳' },
  d: { label: '丁喘' }, e: { label: '戊晕' }, f: { label: '己痒' },
  g: { label: '庚痛' }, h: { label: '辛胀' }
};
function mkResult(matchedCount) {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'].slice(0, matchedCount);
  const symptoms = {};
  ids.forEach((id, i) => { symptoms[id] = 1 - i * 0.1; });
  symptoms.g = 0.5; symptoms.h = 0.3;
  return [{ name: '一二三四五六', matched: ids, symptoms }];
}

/* 1 内层节点数 = matched 数（2/4/6） */
[2, 4, 6].forEach(cnt => {
  const n = R.rel3dBuildNodes(mkResult(cnt), SYM);
  ok('matched=' + cnt + ' 时内层节点数为 ' + cnt, n.inner.length === cnt, '实际 ' + n.inner.length);
});
/* 外层：未匹配的 g,h 共 2 个 */
{
  const n = R.rel3dBuildNodes(mkResult(2), SYM);
  ok('外层含未匹配症状且 ≤5', n.outer.length === 2 && n.outer.every(x => x.layer === 'outer'), String(n.outer.length));
}
/* 中心节点是病名 */
ok('中心节点为病名', R.rel3dBuildNodes(mkResult(3), SYM).center.label === '一二三四五六');

/* 2 确定性：同一输入两次完全相等 */
{
  const a = R.rel3dBuildNodes(mkResult(4), SYM);
  const b = R.rel3dBuildNodes(mkResult(4), SYM);
  ok('同一输入两次坐标完全相等', JSON.stringify(a) === JSON.stringify(b));
  ok('内层 (x,y,z) 逐点相等',
    a.inner.every((node, i) => node.x === b.inner[i].x && node.y === b.inner[i].y && node.z === b.inner[i].z));
}

/* 3 angX clamp */
ok('angX 极端正值 clamp 到 1.15', R.rel3dClampAngX(99) === 1.15, String(R.rel3dClampAngX(99)));
ok('angX 极端负值 clamp 到 -1.15', R.rel3dClampAngX(-99) === -1.15, String(R.rel3dClampAngX(-99)));
ok('angX 区间内保持不变', R.rel3dClampAngX(0.5) === 0.5);

/* 4 病名截断：先取主名、去括号补充，再按 6 字上限截断 */
ok('7 字病名截为前 6 字 + …',
   R.rel3dTruncateName('一二三四五六七') === '一二三四五六…',
   R.rel3dTruncateName('一二三四五六七'));
ok('6 字病名不截断', R.rel3dTruncateName('一二三四五六') === '一二三四五六');
ok('带斜杠别名只取主名',
   R.rel3dTruncateName('急性胃炎 / 消化性溃疡') === '急性胃炎',
   R.rel3dTruncateName('急性胃炎 / 消化性溃疡'));
ok('括号补充被去掉',
   R.rel3dTruncateName('肺结核（需排查）') === '肺结核',
   R.rel3dTruncateName('肺结核（需排查）'));

if (errors.length) {
  console.error('关联 3D 图校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('关联 3D 图 ' + total + '/' + total + ' 通过（节点数/确定性/clamp/病名截断/无 random）');