/*
 * 拓扑/空结果兜底测试：node tools/test-topology.js
 *
 * 背景：本轮新增的 6 个症状只进了 symptoms 权重、没进 core，用户只报新症状时
 * coreHit=false 且分数 <0.5，正常门槛把病种整条剔除 → 返回空数组、界面无方向。
 *
 * 覆盖：
 *   1) 4 个「仅新症状」输入的原始空结果被降门槛兜底救回，目标病种进入前三；
 *   2) 降级结果带 degraded:true，前端标题/提示切到「可能方向（吻合度较低）」；
 *   3) 正常非空输入不触发降级（纯增量、不改既有结果）。
 *
 * 断言只按「非空 + 目标在前三」判定，不依赖 core 是否已补；降级文案用
 * nasal_itch+eye_itch / ear_fullness+hearing_loss（本轮不补 core，始终降级）。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('未找到 script 块'); process.exit(1); }

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  m[1] + '\n;globalThis.__o={scoreConditions,renderAnalysisFour,CONDITIONS,SYMPTOMS,DEGRADED_TITLE,DEGRADED_HINT};',
  sandbox,
  { timeout: 10000 }
);
const { scoreConditions, renderAnalysisFour, CONDITIONS, SYMPTOMS, DEGRADED_TITLE, DEGRADED_HINT } = sandbox.__o;

const TRIAGE = { level: 'green', title: '可以先观察', advice: '', reasons: [] };
const label = id => (SYMPTOMS[id] ? SYMPTOMS[id].label : id);

let pass = 0;
const failures = [];
function ok(name, cond, expected, actual) {
  if (cond) { pass += 1; return; }
  failures.push({ name, expected, actual });
}

/* ---- 1~4：原空结果必须被救回，目标病种进前三 ---- */
const CASES = [
  { ids: ['nasal_itch', 'eye_itch'], gold: 'allergic_rhinitis', desc: '鼻痒+眼痒' },
  { ids: ['radiating_flank_pain', 'hematuria'], gold: 'kidney_stone', desc: '放射痛+血尿' },
  { ids: ['ear_fullness', 'hearing_loss'], gold: 'otitis', desc: '耳闷+听力下降' },
  { ids: ['throbbing_headache', 'photophobia'], gold: 'migraine', desc: '搏动性头痛+畏光' }
];

function top3Text(r) {
  return r.slice(0, 3).map(x => x.name + '(' + Math.round((x.score || 0) * 100) + '%)').join(' / ') || '(空)';
}

CASES.forEach((c, idx) => {
  const r = scoreConditions(new Set(c.ids));
  const top3 = r.slice(0, 3);
  ok('用例' + (idx + 1) + ' 非空：' + c.desc,
    r.length > 0, '返回至少 1 个方向', '返回空数组');
  ok('用例' + (idx + 1) + ' 目标在前三：' + c.desc + '→' + label(c.gold),
    top3.some(x => x.id === c.gold), label(c.gold) + ' 进入 Top3', top3Text(r));
});

/* ---- 5：降级结果标记 + 前端文案 ---- */
const degradedRes = scoreConditions(new Set(['nasal_itch', 'eye_itch']));
ok('降级结果带 degraded:true',
  degradedRes.length > 0 && degradedRes[0].degraded === true,
  'results[0].degraded === true',
  degradedRes.length ? String(degradedRes[0].degraded) : '(空数组)');

ok('降级标题含「吻合度较低」',
  DEGRADED_TITLE.indexOf('吻合度较低') !== -1, '标题含「吻合度较低」', DEGRADED_TITLE);

ok('降级提示要求补充信息',
  DEGRADED_HINT.indexOf('不够典型') !== -1 && DEGRADED_HINT.indexOf('补充部位') !== -1,
  '提示含「不够典型」「补充部位」', DEGRADED_HINT);

const condNames = CONDITIONS.map(c => c.name).filter(Boolean);
const hintHit = condNames.filter(n => DEGRADED_HINT.indexOf(n) !== -1);
ok('降级提示不含具体病名（不出现病名式断言）',
  hintHit.length === 0, '提示文案不含任何病种名', hintHit.join('、') || '无');

const degradedHtml = renderAnalysisFour(degradedRes, [], TRIAGE);
ok('降级时四段式 ② 标题切为「吻合度较低」',
  degradedHtml.indexOf('吻合度较低') !== -1, '渲染结果含「吻合度较低」', clipHtml(degradedHtml));

const normalRes = scoreConditions(new Set(['sore_throat', 'fever']));
ok('正常输入不带 degraded',
  normalRes.length > 0 && normalRes[0].degraded !== true,
  'results[0].degraded 不是 true',
  normalRes.length ? String(normalRes[0].degraded) : '(空数组)');
const normalHtml = renderAnalysisFour(normalRes, [], TRIAGE);
ok('正常结果不显示降级标题',
  normalHtml.indexOf('吻合度较低') === -1, '渲染结果不含「吻合度较低」', clipHtml(normalHtml));

function clipHtml(s, n) {
  return String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').slice(0, n || 120);
}

if (failures.length) {
  console.error('拓扑兜底测试失败：');
  failures.forEach(f => {
    console.error('  ✗ ' + f.name);
    console.error('    期望：' + f.expected);
    console.error('    实际：' + f.actual);
  });
  process.exit(1);
}
console.log('拓扑兜底 ' + pass + '/' + pass + ' 通过（4 个原空结果救回 + 降级文案 + 正常不降级）');