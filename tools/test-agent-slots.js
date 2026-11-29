/*
 * 对话槽位接入评分：node tools/test-agent-slots.js
 *
 * 校验 agentSlotsToSymptoms 的映射、37 度边界、37 度→症状的端到端行为，
 * 以及 send()/ctx() 的接线契约。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

const m = html.match(/\/\* AGENT-CORE-START \*\/([\s\S]*?)\/\* AGENT-CORE-END \*\//);
if (!m) {
  console.error('未找到 AGENT-CORE 段，可能源码结构已变');
  process.exit(1);
}

const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(
  m[1] + '\nthis.__api = { agentFillSlots: agentFillSlots, agentSlotsToSymptoms: agentSlotsToSymptoms };',
  sandbox
);
const api = sandbox.__api;

let pass = 0;
let fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL  ' + name); }
}

const cases = [
  { fever: 'high', want: ['high_fever'], name: 'high → high_fever' },
  { fever: 'yes', want: ['fever'], name: 'yes → fever' },
  { fever: 'mid', want: ['fever'], name: 'mid → fever' },
  { fever: 'none', want: [], name: 'none → 空' },
  { fever: 'unknown', want: [], name: '未知值 → 空' },
  { fever: undefined, want: [], name: '缺失 → 空' }
];
cases.forEach(c => {
  const got = api.agentSlotsToSymptoms({ fever: c.fever });
  ok(JSON.stringify(got) === JSON.stringify(c.want), c.name);
});

ok(api.agentSlotsToSymptoms({}).length === 0, '空对象 → 空数组');
ok(api.agentSlotsToSymptoms(null).length === 0, 'null → 空数组');
ok(api.agentSlotsToSymptoms({ durationDays: 3, location: '咽', severity: 'severe' }).length === 0, '非体温槽位不产生症状');

const e2eHigh = api.agentSlotsToSymptoms(api.agentFillSlots({}, '39 度'));
ok(e2eHigh.indexOf('high_fever') >= 0, '39 度 → high_fever');
const e2eMid = api.agentSlotsToSymptoms(api.agentFillSlots({}, '38 度'));
ok(e2eMid.indexOf('fever') >= 0 && e2eMid.indexOf('high_fever') < 0, '38 度 → fever 且不含 high_fever');
const e2eNone = api.agentSlotsToSymptoms(api.agentFillSlots({}, '没有发烧'));
ok(e2eNone.length === 0, '没有发烧 → 不产生症状');
const e2e37 = api.agentFillSlots({}, '37 度');
ok(e2e37.fever !== 'mid' && e2e37.fever !== 'yes' && e2e37.fever !== 'high', '37 度不判为发烧');

ok(html.indexOf('state.slotIds = new Set(agentSlotsToSymptoms(state.slots))') >= 0, 'send() 已合并槽位症状');
ok(html.indexOf('slotDays !== null ? slotDays : answerDays') >= 0, 'ctx() 优先使用槽位病程');

console.log('对话槽位 ' + pass + '/' + (pass + fail) + ' 通过');
if (fail > 0) {
  console.log('失败 ' + fail + ' 项');
  process.exit(1);
}