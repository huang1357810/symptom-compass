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
  m[1] + '\nthis.__api = { agentEmergencyHit: agentEmergencyHit, agentParseReply: agentParseReply, agentPickIds: agentPickIds, agentBuildPrompt: agentBuildPrompt };',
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
ok(html.indexOf('scoreConditions(Array.from(state.ids)') >= 0, '结果复用 scoreConditions');
ok(html.indexOf('flagsFor(state.ids') >= 0, '危险信号复用 flagsFor');
ok(html.indexOf('qwen-plus') >= 0, '指定文本模型 qwen-plus');

console.log('对话式自查 ' + pass + '/' + (pass + fail) + ' 通过');
if (fail > 0) {
  console.log('失败 ' + fail + ' 项');
  process.exit(1);
}
