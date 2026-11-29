/*
 * 对话式自查：核心纯函数单测
 *
 * 从 site/index.html 抽取 AGENT-CORE-START / AGENT-CORE-END 之间的纯函数，
 * 在 node:vm 里执行后断言；不引入任何测试框架。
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
  m[1] + '\nthis.__api = { agentEmergencyHit: agentEmergencyHit, agentParseReply: agentParseReply, agentPickIds: agentPickIds, agentBuildPrompt: agentBuildPrompt, agentPickAsk: agentPickAsk, agentMissingSlots: agentMissingSlots, agentSafeQuestion: agentSafeQuestion, agentSlotQuestion: agentSlotQuestion, agentSlotOptions: agentSlotOptions, agentFillSlots: agentFillSlots, agentSlotsToSymptoms: agentSlotsToSymptoms, agentEffectiveIds: agentEffectiveIds, agentAcceptAsk: agentAcceptAsk, agentShouldCallModel: agentShouldCallModel, AGENT_SLOTS: AGENT_SLOTS };',
  sandbox
);
const api = sandbox.__api;

let pass = 0;
let fail = 0;
function ok(cond, name) {
  if (cond) { pass++; } else { fail++; console.log('FAIL  ' + name); }
}

/* ---- 急救词拦截 ---- */
ok(api.agentEmergencyHit('我爸突然胸痛，出冷汗') === true, '胸痛判急症');
ok(api.agentEmergencyHit('喘不上气') === true, '呼吸困难判急症');
ok(api.agentEmergencyHit('人叫不醒') === false, '“叫不醒”不在词表（已知边界）');
ok(api.agentEmergencyHit('昏迷') === true, '昏迷判急症');
ok(api.agentEmergencyHit('就是有点头痛') === false, '头痛不判急症');
ok(api.agentEmergencyHit('') === false, '空串不判急症');

/* ---- 模型回复解析 ---- */
const plain = api.agentParseReply('{"symptoms":["sore_throat","fever"],"question":"多久了？"}');
ok(plain && plain.symptoms.length === 2 && plain.question === '多久了？', '纯 JSON 解析');

const fenced = api.agentParseReply('```json\n{"symptoms":["cough"],"question":""}\n```');
ok(fenced && fenced.symptoms[0] === 'cough', '代码块包裹解析');

const noisy = api.agentParseReply('好的，结果如下：{"symptoms":["fever"],"question":""} 以上。');
ok(noisy && noisy.symptoms[0] === 'fever', '夹带解释时提取 JSON');

ok(api.agentParseReply('这不是 JSON') === null, '非 JSON 返回 null');
ok(api.agentParseReply('{"symptoms":"cough"}') !== null, 'symptoms 非数组时不崩溃');
ok(api.agentParseReply('{"symptoms":["cough"],"question":123}').question === '', 'question 非字符串归一为空');

/* ---- 症状 id 白名单 ---- */
const dict = {
  sore_throat: { label: '咽痛' },
  fever: { label: '发热' },
  cough: { label: '咳嗽' },
  headache: { label: '头痛' }
};
const picked = api.agentPickIds(['sore_throat', 'unknown_id', 'fever', 'sore_throat'], dict);
ok(picked.length === 2 && picked[0] === 'sore_throat' && picked[1] === 'fever', '过滤未知 id 并去重');
ok(api.agentPickIds(['a', 'b', 'c', 'd'], { a: {}, b: {}, c: {}, d: {} }).length === 3, '单轮最多 3 个');
ok(api.agentPickIds([], dict).length === 0, '空输入返回空数组');
ok(api.agentPickIds(['__proto__'], dict).length === 0, '原型链键被过滤');

/* ---- 提示词 ---- */
const prompt = api.agentBuildPrompt(dict);
ok(prompt.indexOf('只输出 JSON') >= 0, '提示词要求只输出 JSON');
ok(prompt.indexOf('不要输出病名') >= 0, '提示词禁止病名');
ok(prompt.indexOf('sore_throat=咽痛') >= 0, '提示词带症状表');
ok(prompt.indexOf('最多 3 个') >= 0, '提示词限制单轮数量');

/* ---- 页面契约 ---- */
ok(html.indexOf('id="agentCard"') >= 0, '页面有 agentCard');
ok(html.indexOf('id="agentLog"') >= 0, '页面有 agentLog');
ok(html.indexOf('id="agentSend"') >= 0, '页面有发送按钮');
ok(html.indexOf("fetch('/api/chat'") >= 0, '走 /api/chat 代理');
ok(html.indexOf('scoreConditions(effective') >= 0, '结果复用 scoreConditions');
ok(html.indexOf('flagsFor(new Set(effective)') >= 0, '危险信号复用 flagsFor');
ok(html.indexOf('qwen-plus') >= 0, '指定文本模型 qwen-plus');

/* ---- v2 槽位 / 追问 / 停止条件 ---- */
const askOk = api.agentPickAsk({ slot: 'fever', question: '发烧吗？' });
ok(askOk && askOk.slot === 'fever' && askOk.question === '发烧吗？', '合法 slot 保留');

ok(api.agentPickAsk({ slot: 'diagnosis', question: '什么病？' }) === null, '非法 slot 被过滤');
ok(api.agentPickAsk({ slot: 'fever', question: '' }) !== null, '空问题仍保留 slot');
ok(api.agentPickAsk(null) === null, '空 ask 返回 null');

ok(api.agentAcceptAsk({ slot: 'fever' }, {}, 0, 1).accept === true, '首轮可追问');
ok(api.agentAcceptAsk({ slot: 'fever' }, { fever: true }, 1, 1).accept === false, '同一槽位只问一次');
ok(api.agentAcceptAsk({ slot: 'fever' }, {}, 2, 1).accept === false, '问满 2 次停止');
ok(api.agentAcceptAsk({ slot: 'fever' }, {}, 0, 2).accept === false, '已有 2 个症状直接出结果');

ok(api.agentMissingSlots({}).length === 4, '空槽位全部缺失');
ok(api.agentMissingSlots({ fever: 'yes', durationDays: 3 }).length === 2, '已填槽位不算缺');
ok(api.agentMissingSlots({ fever: '' }).indexOf('fever') >= 0, '空字符串算缺失');

ok(api.agentSafeQuestion('你可能是肺炎吗？', ['肺炎']) === '还有别的不舒服吗？', '追问含病名被替换');
ok(api.agentSafeQuestion('多久了？', ['肺炎']) === '多久了？', '正常追问保留');

const extra = api.agentParseReply('{"symptoms":[],"ask":{"slot":"fever","question":"发烧吗"},"diagnosis":"肺炎","urgency":"red","differential":["a"]}');
ok(extra && !('diagnosis' in extra) && !('urgency' in extra) && !('differential' in extra), '多余字段被忽略');
ok(extra && extra.ask && extra.ask.slot === 'fever', 'ask 被解析');
ok(api.agentParseReply('{"symptoms":[],"ask":{"slot":"x"}}').ask.slot === 'x', '非法 slot 留到 accept 层过滤');

ok(api.agentShouldCallModel('胸痛') === false, '急救词不调模型');
ok(api.agentShouldCallModel('嗓子疼') === true, '普通输入调模型');
ok(api.agentShouldCallModel('   ') === false, '空输入不调模型');

const filled = api.agentFillSlots({}, '三天了，还发烧 38 度，主要在嗓子');
ok(filled.durationDays === 3, '解析病程天数');
ok(filled.fever === 'mid', '解析体温档');
ok(filled.location === '嗓子', '解析部位');

ok(api.agentFillSlots({ durationDays: 3 }, '没有发烧').durationDays === 3, '已填槽位不被覆盖');
ok(api.agentFillSlots({}, '一个月了').durationDays === 30, '中文月份解析');

const opts = api.agentSlotOptions('durationDays');
ok(opts.length >= 3 && opts.length <= 4, '追问选项 3-4 个');

ok(html.indexOf('id="agentState"') >= 0, '页面有状态行');
ok(html.indexOf('agent-opts') >= 0, '页面有追问选项样式');
ok(html.indexOf('agentFillSlots(state.slots') >= 0, '发送时填充槽位');
ok(html.indexOf('state.asks >= AGENT_ASK_LIMIT') >= 0, '停止条件接入');
ok(api.agentBuildPrompt(dict, { slots: { fever: 'yes' }, missing: ['durationDays'] }).indexOf('durationDays') >= 0, '提示词带缺失槽位');
ok(api.AGENT_SLOTS.length === 4, '槽位白名单 4 个');

/* ---- v3 槽位 → 症状 ---- */
ok(api.agentSlotsToSymptoms({ fever: 'high' }).indexOf('high_fever') >= 0, '高热产生 high_fever');
ok(api.agentSlotsToSymptoms({ fever: 'yes' }).indexOf('fever') >= 0, '发烧产生 fever');
ok(api.agentSlotsToSymptoms({ fever: 'mid' }).indexOf('fever') >= 0, '低烧产生 fever');
ok(api.agentSlotsToSymptoms({ fever: 'none' }).length === 0, '没发烧不产生症状');
ok(api.agentSlotsToSymptoms({}).length === 0, '空槽位不产生症状');
ok(api.agentSlotsToSymptoms({ durationDays: 3, location: '咽', severity: 'mild' }).length === 0, '其他槽位不产生症状');

/* ---- 体温解析修正：37 度必须移除 ---- */
ok(api.agentFillSlots({}, '37 度').fever !== 'mid', '37 度不判低烧');
ok(api.agentFillSlots({}, '37 度').fever !== 'yes' && api.agentFillSlots({}, '37 度').fever !== 'high', '37 度不判发烧');
ok(api.agentFillSlots({}, '38 度').fever === 'mid', '38 度判低烧');
ok(api.agentFillSlots({}, '38.5 度').fever === 'mid', '38.5 度判低烧');
ok(api.agentFillSlots({}, '39 度').fever === 'high', '39 度判高热');
ok(api.agentFillSlots({}, '40 度').fever === 'high', '40 度判高热');
ok(api.agentFillSlots({}, '没有发烧').fever === 'none', '没有发烧判 none');
ok(api.agentFillSlots({}, '体温正常').fever === 'none', '体温正常判 none');
ok(api.agentFillSlots({}, '发烧').fever === 'yes', '发烧判 yes');
ok(api.agentFillSlots({}, '发热').fever === 'yes', '发热判 yes');

/* ---- 端到端：39 度 → high_fever ---- */
ok(api.agentSlotsToSymptoms(api.agentFillSlots({}, '39 度')).indexOf('high_fever') >= 0, '39 度端到端产生 high_fever');
ok(api.agentSlotsToSymptoms(api.agentFillSlots({}, '38 度')).indexOf('fever') >= 0, '38 度端到端产生 fever');
ok(api.agentSlotsToSymptoms(api.agentFillSlots({}, '没有发烧')).length === 0, '没发烧端到端不产生症状');
ok(html.indexOf('state.slotIds = new Set(agentSlotsToSymptoms(state.slots))') >= 0, '发送时全量替换派生集合');
ok(html.indexOf('slotDays !== null ? slotDays : answerDays') >= 0, 'ctx 优先使用槽位病程');

/* ---- v3.1 派生症状可撤回 ---- */
ok(api.agentEffectiveIds([], api.agentSlotsToSymptoms({ fever: 'high' })).indexOf('high_fever') >= 0, '39度→合并集合含 high_fever');
ok(api.agentEffectiveIds([], api.agentSlotsToSymptoms({ fever: 'none' })).length === 0, '改口没发烧→合并集合为空');
ok(api.agentEffectiveIds([], api.agentSlotsToSymptoms({ fever: 'high' })).indexOf('fever') === -1, '高热时不同时保留 fever');
ok(api.agentEffectiveIds(['fever'], ['high_fever']).join(',') === 'high_fever', '显式 fever 被高热覆盖');
ok(api.agentEffectiveIds(['sore_throat'], ['high_fever']).length === 2, '显式症状与派生症状取并集');
ok(html.indexOf('state.slotIds = new Set()') >= 0, '重置清空派生集合');

console.log('对话式自查 ' + pass + '/' + (pass + fail) + ' 通过');
if (fail > 0) {
  console.log('失败 ' + fail + ' 项');
  process.exit(1);
}
