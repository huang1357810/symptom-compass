/*
 * 用药自查「按药动态追问食物」测试：node tools/test-food-interactions.js
 *
 * 断言：19 条规则 / 恰好 7 类食物 / 每条规则都能命中药库药名（无死规则）/
 * 3 组示例文案 / 不再有写死的 #mqAlcohol / 文案红线 / 华法林深绿叶菜保留「不是完全不吃」。
 * 与 test-med-query.js 相同：用 vm 加载整段脚本，只调用纯函数，不引入依赖。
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
  m[1] + '\n;globalThis.__o={MED_DICT,FOOD_INTERACTIONS,medQueryCheck};',
  sandbox,
  { timeout: 10000 }
);
const { MED_DICT, FOOD_INTERACTIONS, medQueryCheck } = sandbox.__o;

const results = [];
function ok(name, cond, expected, actual) { results.push({ name, ok: !!cond, expected, actual }); }
const allText = r => (r.items || []).map(i => i.text).join('\n');
const clip = s => String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, 160);

/* 1 规则数 19 */
ok('1 FOOD_INTERACTIONS 长度为 19', FOOD_INTERACTIONS.length === 19, '19 条', FOOD_INTERACTIONS.length + ' 条');

/* 2 食物种类恰好 7 个 */
const FOODS = ['酒精', '西柚', '乳制品/钙', '深绿叶菜', '高钾食物', '咖啡/浓茶', '豆制品'];
const gotFoods = Array.from(new Set(FOOD_INTERACTIONS.map(r => r.food))).sort();
const wantFoods = FOODS.slice().sort();
ok('2 食物种类恰好 7 个', gotFoods.length === 7 && gotFoods.join('|') === wantFoods.join('|'),
  wantFoods.join('、'), gotFoods.join('、'));

/* 3 每条规则都能命中药库里的至少一个药名（挡住「规则写了但药库没有」的死规则） */
const dead = FOOD_INTERACTIONS.filter(rule => !MED_DICT.some(item => rule.re.test(item.n)));
ok('3 每条规则都能命中药库药名', dead.length === 0,
  '死规则 0 条', dead.length ? dead.map(r => r.food + ':' + String(r.re)).join('; ') : '0 条');

/* 4 二甲双胍 + 酒精 → 乳酸酸中毒 */
{
  const r = medQueryCheck(['二甲双胍'], new Set(['酒精']));
  ok('4 二甲双胍+酒精含「乳酸酸中毒」', allText(r).indexOf('乳酸酸中毒') !== -1, '含「乳酸酸中毒」', clip(allText(r)));
}
/* 5 优甲乐 + 豆制品 → 间隔 4 小时 */
{
  const r = medQueryCheck(['优甲乐'], new Set(['豆制品']));
  ok('5 优甲乐+豆制品含「间隔 4 小时」', allText(r).indexOf('间隔 4 小时') !== -1, '含「间隔 4 小时」', clip(allText(r)));
}
/* 6 卡马西平 + 西柚 → 血药浓度 */
{
  const r = medQueryCheck(['卡马西平'], new Set(['西柚']));
  ok('6 卡马西平+西柚含「血药浓度」', allText(r).indexOf('血药浓度') !== -1, '含「血药浓度」', clip(allText(r)));
}

/* 7 不再有写死的勾选框；动态容器存在 */
ok('7 不再有写死的 #mqAlcohol', html.indexOf('id="mqAlcohol"') === -1, '不含 id="mqAlcohol"', 'found');
ok('7 动态容器 #mqFoods 存在', /<div class="mq-foods" id="mqFoods"><\/div>/.test(html), '存在空容器 #mqFoods', 'found');

/* 8 文案红线 */
const redFlagText = FOOD_INTERACTIONS.map(r => r.text).join('\n') + '\n' + [
  medQueryCheck(['二甲双胍'], new Set(['酒精'])),
  medQueryCheck(['优甲乐'], new Set(['豆制品'])),
  medQueryCheck(['卡马西平'], new Set(['西柚']))
].map(allText).join('\n');
const banned = ['禁止', '必须停药', '可以一起吃'];
const hit = banned.filter(w => redFlagText.indexOf(w) !== -1);
ok('8 不含「禁止/必须停药/可以一起吃」', hit.length === 0, '0 个禁用词', hit.join('、') || '0 个');

/* 9 华法林 + 深绿叶菜：保留「不是完全不吃 / 保持稳定」 */
{
  const r = medQueryCheck(['华法林'], new Set(['深绿叶菜']));
  const t = allText(r);
  ok('9 华法林+深绿叶菜保留「不是完全不吃 / 稳定」',
    t.indexOf('不是完全不吃') !== -1 && t.indexOf('稳定') !== -1, '含「不是完全不吃」「稳定」', clip(t));
}

/* 10 空白态文案：已加药但没有相关食物时，不再误提示「先添加药名」 */
const renderFoodSrc = (function () {
  const start = html.indexOf('function renderFoodQuestions(');
  if (start < 0) return '';
  const i = html.indexOf('{', start);
  let depth = 0;
  for (let j = i; j < html.length; j++) {
    if (html[j] === '{') depth++;
    else if (html[j] === '}') { depth--; if (depth === 0) return html.slice(start, j + 1); }
  }
  return '';
})();
ok('10 renderFoodQuestions 同时含两种空白态文案',
  renderFoodSrc.indexOf('先添加药名') !== -1 && renderFoodSrc.indexOf('这些药暂时没有') !== -1,
  '含「先添加药名」与「这些药暂时没有」', 'len=' + renderFoodSrc.length);
ok('10 空白态分支引用 picked.length',
  renderFoodSrc.indexOf('picked.length') !== -1, '含 picked.length', 'len=' + renderFoodSrc.length);

const failed = results.filter(r => !r.ok);
if (failed.length) {
  console.error('食物交互测试失败：');
  failed.forEach(f => {
    console.error('  ✗ ' + f.name);
    console.error('    期望：' + f.expected);
    console.error('    实际：' + f.actual);
  });
  process.exit(1);
}
console.log('食物交互 ' + results.length + ' 项断言通过（19 条 / 7 类 / 无死规则 / 3 组示例 / 无写死勾选框 / 文案红线 / 华法林保留）');