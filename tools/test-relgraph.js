/*
 * 结果页 ECharts 关系图数据测试：node tools/test-relgraph.js
 *
 * 用 vm 加载主脚本，取出纯函数 relGraphData，用假 results/flags 断言四类节点、
 * 连线类型/权重、中心病名、警示节点、空输入与静态「无 rel3d」。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('未找到主 script 块'); process.exit(1); }

const sandbox = {}; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(m[1] + '\n;globalThis.__o={relGraphData,relGraphPlace};', sandbox, { timeout: 10000 });
const relGraphData = sandbox.__o.relGraphData;
const relGraphPlace = sandbox.__o.relGraphPlace;

let total = 0; const errors = [];
const ok = (name, cond, expected, actual) => { total++; if (!cond) errors.push(name + '：期望 ' + expected + '，实际 ' + actual); };

const SYM = {
  s1: { label: '症状一', group: '呼吸' }, s2: { label: '症状二', group: '消化' },
  s3: { label: '症状三', group: '神经' }, s4: { label: '症状四', group: '循环' }
};
const results = [
  { name: '甲病', matched: ['s1', 's2'], symptoms: { s1: 0.9, s2: 0.6 }, score: 7, summary: '甲摘要', care: ['多喝水', '多休息', '清淡饮食'], degraded: false },
  { name: '乙病', matched: ['s1', 's3'], symptoms: { s1: 0.5, s3: 0.8 }, score: 4, summary: '乙摘要', care: ['及时复诊'], degraded: false }
];
const flags = [{ title: '立即就医', msg: '胸痛' }, { title: '尽快就诊', msg: '高热' }];

const g = relGraphData(results, flags, SYM);
const cats = g.nodes.map(n => n.category);
const names = g.nodes.map(n => n.name);

/* 1 四类节点都存在 */
ok('nodes 含 category 0/1/2/3',
  [0, 1, 2, 3].every(c => cats.indexOf(c) !== -1), '0/1/2/3 均出现', JSON.stringify(Array.from(new Set(cats)).sort()));

/* 2 连线类型合法 */
const TYPES = ['support', 'advice', 'warning'];
ok('所有 link.type ∈ {support, advice, warning}',
  g.links.length > 0 && g.links.every(l => TYPES.indexOf(l.type) !== -1), '全部合法', JSON.stringify(Array.from(new Set(g.links.map(l => l.type)))));

/* 3 权重 0~1 */
ok('所有 weight 在 0~1',
  g.links.every(l => typeof l.weight === 'number' && l.weight >= 0 && l.weight <= 1), '0~1', JSON.stringify(g.links.map(l => l.weight)));

/* 4 results[0].name 在 category 1 */
const cat1 = g.nodes.filter(n => n.category === 1).map(n => n.name);
ok('results[0].name 出现在 category 1', cat1.indexOf(results[0].name) !== -1, results[0].name, JSON.stringify(cat1));

/* 5 flags[0].title 在 category 3 */
const cat3 = g.nodes.filter(n => n.category === 3).map(n => n.name);
ok('flags[0].title 出现在 category 3', cat3.indexOf(flags[0].title) !== -1, flags[0].title, JSON.stringify(cat3));

/* 6 空 results */
const empty = relGraphData([], flags, SYM);
ok('空 results 返回空 nodes/links',
  Array.isArray(empty.nodes) && empty.nodes.length === 0 && Array.isArray(empty.links) && empty.links.length === 0,
  'nodes=[] links=[]', JSON.stringify(empty));

/* 额外：连线端点都必须是已存在节点，避免悬挂 */
ok('连线 source/target 均存在于节点', g.links.every(l => names.indexOf(l.source) !== -1 && names.indexOf(l.target) !== -1), '端点都存在', 'dangling');

/* 7 静态：index.html 不再出现 rel3d */
ok("index.html 不再出现 'rel3d'", html.indexOf('rel3d') === -1, '不存在 rel3d', 'found');

/* 8 本地 ECharts + 返回视图重建 */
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
ok('ECharts 使用本地 ./echarts.min.js 且不含 CDN',
  html.indexOf('src="./echarts.min.js"') !== -1 && html.indexOf('cdn.jsdelivr') === -1,
  '本地引用、无 cdn.jsdelivr', 'srcLocal=' + (html.indexOf('src="./echarts.min.js"') !== -1) + ' cdn=' + (html.indexOf('cdn.jsdelivr') !== -1));
ok('出现 relLastMount（返回视图重建）', html.indexOf('relLastMount') !== -1, '存在', 'missing');
const viewChangeSrc = extractFn(html, 'relGraphViewChange');
ok('relGraphViewChange 含 relGraphDispose 与 relGraphMount',
  viewChangeSrc.indexOf('relGraphDispose') !== -1 && viewChangeSrc.indexOf('relGraphMount') !== -1,
  '两者都有', 'len=' + viewChangeSrc.length);

/* 9 视图显示后自动 resize（#s= 分享链接窄条修复） */
ok('relGraphViewChange 含 relChart.resize()',
  viewChangeSrc.indexOf('relChart.resize()') !== -1, '含 relChart.resize()', 'len=' + viewChangeSrc.length);
const bindSrc = extractFn(html, 'relGraphBind');
ok('relGraphBind 含 ResizeObserver 与 .observe(el)',
  bindSrc.indexOf('ResizeObserver') !== -1 && bindSrc.indexOf('.observe(el)') !== -1,
  '两者都出现', 'len=' + bindSrc.length);

/* 10 按分类分区的固定布局 */
const placed = relGraphPlace(g.nodes.map(n => Object.assign({}, n)), 800, 400);
const byCat = c => placed.filter(n => n.category === c);
const c0 = byCat(0), c1 = byCat(1), c2 = byCat(2), c3 = byCat(3);
const minY = arr => Math.min.apply(null, arr.map(n => n.y));
const maxY = arr => Math.max.apply(null, arr.map(n => n.y));
const minX = arr => Math.min.apply(null, arr.map(n => n.x));
const maxX = arr => Math.max.apply(null, arr.map(n => n.x));
ok('症状(cat0) 在可能方向(cat1) 下方',
  !!c0.length && !!c1.length && minY(c0) > maxY(c1), 'minY(c0)>maxY(c1)', minY(c0) + ' / ' + maxY(c1));
ok('居家建议(cat2) 在可能方向(cat1) 左侧',
  !!c2.length && !!c1.length && maxX(c2) < minX(c1), 'maxX(c2)<minX(c1)', maxX(c2) + ' / ' + minX(c1));
ok('就医警示(cat3) 在可能方向(cat1) 右侧',
  !!c3.length && !!c1.length && minX(c3) > maxX(c1), 'minX(c3)>maxX(c1)', minX(c3) + ' / ' + maxX(c1));

/* 11 自写力导向仿真（动态 + 分区锚点） */
ok('源码含 function relSimFrame', html.indexOf('function relSimFrame') !== -1, '存在', 'missing');
const simStartSrc = extractFn(html, 'relSimStart');
ok('relSimStart 含 n.ax = n.x', simStartSrc.indexOf('n.ax = n.x') !== -1, '含锚点赋值', 'len=' + simStartSrc.length);
const mountSrc2 = extractFn(html, 'relGraphMount');
ok('relGraphMount 调用 relSimStart 且不再直接 relGraphPlace(data.nodes',
  mountSrc2.indexOf('relSimStart(') !== -1 && mountSrc2.indexOf('relGraphPlace(data.nodes, _w, _h)') === -1,
  '含 relSimStart( 且无旧排布调用', 'len=' + mountSrc2.length);

/* 12 拖动不弹回：锚点跟随拖动，不再用 getOption 读回坐标 */
ok('源码出现 relSim.drag =', html.indexOf('relSim.drag =') !== -1, '存在', 'missing');
const mmStart = html.indexOf("relZr.on('mousemove'");
const mmEnd = html.indexOf("relZr.on('mouseup'", mmStart);
const mmSrc = (mmStart !== -1 && mmEnd > mmStart) ? html.slice(mmStart, mmEnd) : '';
ok('拖动 mousemove 处理含 n.ax = n.x', mmSrc.indexOf('n.ax = n.x') !== -1, '含 n.ax = n.x', 'len=' + mmSrc.length);
ok('不再用 relChart.getOption() 读回坐标', html.indexOf('relChart.getOption()') === -1, '不存在', 'found');

if (errors.length) {
  console.error('关系图数据校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('关系图数据 ' + total + '/' + total + ' 通过（四类节点 / 连线类型与权重 / 中心病名 / 警示 / 空输入 / 无 rel3d）');