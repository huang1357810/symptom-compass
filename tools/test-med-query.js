/*
 * 用药自查测试：node tools/test-med-query.js
 *
 * 校验 medQueryCheck / medQueryHtml 的 12 项行为：
 * 食物交互、药药交互、未收录、空警告提示、禁用肯定结论、红黄排序、既有规则不回归。
 * 只调用纯函数与既有 safetyCheck，不引入新依赖。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('未找到 script 块'); process.exit(1); }

const sandbox = {}; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(
  m[1] + '\n;globalThis.__o={MED_DICT,MED_CATS,INTERACTION_RULES,FOOD_INTERACTIONS,matchMedName,medQueryCheck,medQueryHtml,safetyCheck};',
  sandbox,
  { timeout: 10000 }
);
const { MED_DICT, MED_CATS, INTERACTION_RULES, FOOD_INTERACTIONS, matchMedName, medQueryCheck, medQueryHtml, safetyCheck } = sandbox.__o;

const results = [];
function ok(name, cond, expected, actual) {
  results.push({ name, ok: !!cond, expected, actual });
}
const run = (names, foods) => medQueryCheck(names, foods || []);
const hasLevel = (r, lv) => r.items.some(i => i.level === lv);
const allText = r => r.items.map(i => i.text).join('\n');
const view = r => medQueryHtml(r).html;
const clip = s => String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, 160);

/* 1 布洛芬 + 酒 */
{ const r = run(['布洛芬'], ['酒精']); ok('1 布洛芬+酒 有警告', r.items.length > 0, '至少 1 条警告', clip(allText(r)) || '(无)'); }

/* 2 头孢 + 酒 → red */
{ const r = run(['头孢类抗生素'], ['酒精']); ok('2 头孢+酒 有 red', hasLevel(r, 'red'), '含 red 警告', clip(allText(r)) || '(无)'); }

/* 3 硝苯地平 + 西柚 */
{ const r = run(['硝苯地平'], ['西柚']); ok('3 硝苯地平+西柚 有警告', r.items.length > 0, '至少 1 条警告', clip(allText(r)) || '(无)'); }

/* 4 阿托伐他汀 + 西柚 → red */
{ const r = run(['阿托伐他汀'], ['西柚']); ok('4 阿托伐他汀+西柚 有 red', hasLevel(r, 'red'), '含 red 警告', clip(allText(r)) || '(无)'); }

/* 5 布洛芬 + 阿司匹林 → red */
{ const r = run(['布洛芬', '阿司匹林'], []); ok('5 布洛芬+阿司匹林 有 red', hasLevel(r, 'red'), '含 red 警告', clip(allText(r)) || '(无)'); }

/* 6 两种含对乙酰氨基酚的复方感冒药 → red */
{ const r = run(['复方氨酚烷胺', '氨酚黄那敏'], []); ok('6 两种复方感冒药 有 red', hasLevel(r, 'red'), '含 red 警告', clip(allText(r)) || '(无)'); }

/* 7 左氧氟沙星 + 牛奶 */
{ const r = run(['左氧氟沙星'], ['乳制品/钙']); ok('7 左氧氟沙星+牛奶 有警告', r.items.length > 0, '至少 1 条警告', clip(allText(r)) || '(无)'); }

/* 8 无关组合 → 无警告但含「未提示不等于安全」 */
{
  const r = run(['口服补液盐', '氯雷他定'], []);
  const h = view(r);
  ok('8 无关组合 无警告', r.items.length === 0, '0 条警告', r.items.length + ' 条');
  ok('8 无关组合 有「未提示不等于安全」', h.indexOf('未提示不等于安全') !== -1, '含「未提示不等于安全」', clip(h));
}

/* 9 未收录药名 → 未收录提示，不当成安全 */
{
  const r = run(['不存在的药XYZ'], []);
  const h = view(r);
  ok('9 未收录药名 返回未收录', r.unknown.length === 1 && h.indexOf('未收录') !== -1, 'unknown=[不存在的药XYZ] 且 HTML 含「未收录」', 'unknown=' + JSON.stringify(r.unknown));
  ok('9 未收录 不显示「未发现已知相互作用」', h.indexOf('本次未发现已知相互作用') === -1, '不出现「本次未发现已知相互作用」', clip(h));
}

/* 10 不出现剂量数字／肯定结论 */
{
  const r = run(['布洛芬', '阿托伐他汀', '头孢类抗生素'], ['酒精', '西柚']);
  const t = allText(r);
  const forbid = /可以一起服用|可以同服|安全|建议改用|没有冲突/;
  const dose = /\d+(?:\.\d+)?\s*(mg|毫克|g|克|ml|毫升|微克|μg|ug|片|粒|袋)/i;
  ok('10 不含肯定结论/禁用词', !forbid.test(t), '不含「可以一起服用/可以同服/安全/建议改用」', clip(t));
  ok('10 不含剂量数字', !dose.test(t), '不含「数字+剂量单位」', clip(t));
}

/* 11 红级排在黄级之前 */
{
  const r = run(['阿托伐他汀', '布洛芬'], ['西柚', '酒精']);
  const levels = r.items.map(i => i.level);
  const firstRed = levels.indexOf('red');
  const firstYellow = levels.indexOf('yellow');
  ok('11 红级在黄级之前', firstRed !== -1 && (firstYellow === -1 || firstRed < firstYellow),
    'firstRed < firstYellow', 'levels=' + levels.join(','));
}

/* 12 既有 safetyCheck 规则未被改坏 */
{
  const a = safetyCheck(70, new Set(['anticoag']), [{ meds: [{ n: '布洛芬' }] }]);
  const b = safetyCheck(null, new Set(), [{ meds: [{ n: '蒙脱石散' }, { n: '益生菌' }] }]);
  ok('12 既有规则：抗凝+布洛芬 仍在', a.some(i => i.text.indexOf('出血风险') !== -1), '含「出血风险」', clip(a.map(i => i.text).join(' / ')));
  ok('12 既有规则：蒙脱石散间隔提示 仍在', b.some(i => i.text.indexOf('间隔 2 小时') !== -1), '含「间隔 2 小时」', clip(b.map(i => i.text).join(' / ')));
}

/* 附加结构校验：FOOD_INTERACTIONS 与新增药名/类别完整 */
{
  const shapeOk = FOOD_INTERACTIONS.length >= 7 && FOOD_INTERACTIONS.every(x =>
    x.re && typeof x.re.test === 'function' && x.food && ['red', 'yellow'].includes(x.level) && typeof x.text === 'string' && x.text.length > 0);
  ok('附 FOOD_INTERACTIONS 结构完整', shapeOk, '≥7 条且 re/food/level/text 齐全', FOOD_INTERACTIONS.length + ' 条');
  const need = ['布洛芬', '对乙酰氨基酚', '蒙脱石散', '益生菌制剂', '口服补液盐', '铝碳酸镁', '头孢类抗生素', '阿莫西林', '左氧氟沙星', '四环素', '甲硝唑'];
  const miss = need.filter(n => !matchMedName(n));
  ok('附 OTC 药名可识别', miss.length === 0, '全部可匹配', miss.length ? ('缺 ' + miss.join('、')) : '全部可匹配');
}

const failed = results.filter(r => !r.ok);
if (failed.length) {
  console.error('用药自查测试失败：');
  failed.forEach(f => {
    console.error('  ✗ ' + f.name);
    console.error('    期望：' + f.expected);
    console.error('    实际：' + f.actual);
  });
  process.exit(1);
}
console.log('用药自查 ' + results.length + ' 项断言通过（12 类场景 + 结构校验）');