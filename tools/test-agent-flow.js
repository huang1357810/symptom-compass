/*
 * 对话式自查链路测试：node tools/test-agent-flow.js
 *
 * 覆盖真实 send() 全链路：急救词前置拦截 → 槽位填充与撤回 → 模型返回解析
 * → 评分与追问停止条件 → 渲染。
 *
 * 用 vm 在沙箱里跑 site/index.html 的 script 块，自建最小 DOM 桩，
 * fetch 用可注入假实现按场景返回并按场景断言调用次数。
 *
 * 10 个场景；其中场景 3/5/6 是「本地兜底不能崩」的关键回归用例
 *（畸形 JSON / 网络异常 / 429 时回退本地词表，界面有提示且不抛错）。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.error('未找到 script 块'); process.exit(1); }

const ORIGIN = globalThis.fetch;
function makeStorage() {
  const mem = {};
  return { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
}
function makeEl(tag) {
  const el = {
    tagName: tag || 'div', className: '', innerHTML: '', textContent: '', value: '',
    disabled: false, hidden: false, open: false, style: {}, dataset: {}, children: [], listeners: {}, attrs: {},
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute(k, v) { el.attrs[k] = v; }, getAttribute(k) { return el.attrs[k] == null ? null : el.attrs[k]; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    appendChild(c) { el.children.push(c); return c; },
    querySelector() { return makeEl('div'); },
    querySelectorAll() { return []; },
    scrollIntoView() {}, closest() { return null; },
    focus() {}
  };
  return el;
}
function boot() {
  const els = {}; const created = [];
  const doc = {
    getElementById(id) { if (!els[id]) els[id] = makeEl(id); return els[id]; },
    createElement(tag) { const e = makeEl(tag); created.push(e); return e; },
    querySelector() { return makeEl('div'); },
    querySelectorAll() { return []; },
    addEventListener() {},
    body: makeEl('body'),
    documentElement: makeEl('html')
  };
  const sb = {
    console, document: doc, navigator: {}, location: { search: '', protocol: 'http:', href: '' },
    localStorage: makeStorage(), history: { replaceState() {} },
    setTimeout, clearTimeout, AbortController,
    fetch: function () { return globalThis.fetch.apply(globalThis, arguments); }
  };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(m[1], sb, { timeout: 10000 });
  doc.getElementById('agentState');
  const send = (els.agentSend && els.agentSend.listeners.click && els.agentSend.listeners.click[0]) || null;
  return { els, created, send };
}
const resp = (status, body) => ({ ok: status >= 200 && status < 300, status, async json() { return body; } });
const clip = (s, n) => String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, n || 160);

function snapshot(env, calls, err) {
  return {
    log: env.els.agentLog ? env.els.agentLog.children.map(c => c.innerHTML).join('\n') : '',
    tips: env.created.map(c => c.textContent).join(' | '),
    state: (env.els.agentState || {}).innerHTML || '',
    calls,
    err
  };
}

const results = [];
async function run(name, replies, texts, verify) {
  const env = boot();
  let calls = 0;
  globalThis.fetch = async () => {
    const i = Math.min(calls, replies.length - 1);
    calls += 1;
    const r = replies[i];
    return typeof r === 'function' ? r() : r;
  };
  let err = null;
  try { for (const t of texts) await env.send(t); } catch (e) { err = e; }
  const s = snapshot(env, calls, err);
  try {
    verify(s);
    results.push({ name, ok: true });
  } catch (e) {
    results.push({
      name, ok: false, message: e.message,
      detail: { input: texts.join(' → '), err: err && err.message, log: clip(s.log, 200), tips: clip(s.tips, 200), state: clip(s.state, 120) }
    });
  }
  return s;
}

/* 断言：失败时消息必须同时给出「期望」与「实际」，便于定位 */
function A(cond, expected, actual) {
  if (!cond) throw new Error('期望：' + expected + '；实际：' + clip(actual, 160));
}

(async () => {
  await run('1 急救词「胸痛出冷汗」本地拦截', [() => resp(200, { ok: true })], ['胸痛出冷汗'], s => {
    A(s.calls === 0, 'fetch 调用 0 次（急救词不进模型）', s.calls + ' 次');
    A(s.log.indexOf('可能是急症') !== -1, '出现急救提示「可能是急症」', clip(s.log));
    A(s.log.indexOf('可能方向') === -1, '不出现「可能方向」结果', clip(s.log));
  });

  await run('2 模型正常返回症状', [() => resp(200, { ok: true, content: '{"symptoms":["sore_throat","fever"],"question":""}' })], ['嗓子疼发烧'], s => {
    A(s.calls === 1, 'fetch 调用 1 次', s.calls + ' 次');
    A(s.log.indexOf('可能方向') !== -1, '出现「可能方向」结果', clip(s.log));
    A(s.log.indexOf('咽痛') !== -1 && s.log.indexOf('发热') !== -1, '出现症状标签「咽痛」「发热」', clip(s.log));
  });

  await run('3 畸形 JSON → 本地兜底且不崩', [() => resp(200, { ok: true, content: '这不是 JSON' })], ['嗓子疼'], s => {
    A(!s.err, '不抛错（本地兜底接管）', s.err ? s.err.message : '(无异常)');
    A(s.tips.indexOf('格式异常') !== -1 || s.log.indexOf('格式异常') !== -1, '提示「模型返回格式异常，已改用本地识别」', clip(s.tips || s.log));
  });

  await run('4 模型额外字段必须忽略', [() => resp(200, { ok: true, content: '{"symptoms":["fever"],"diagnosis":"肺炎","urgency":"emergency","question":""}' })], ['发烧'], s => {
    A(s.log.indexOf('肺炎') === -1, '界面不出现模型给的 diagnosis「肺炎」', clip(s.log));
    A(s.log.indexOf('emergency') === -1, '界面不出现 urgency 值「emergency」', clip(s.log));
    A(s.tips.indexOf('肺炎') === -1 && s.tips.indexOf('emergency') === -1, '提示区不出现额外字段', clip(s.tips));
  });

  await run('5 fetch 网络异常 → 本地兜底且不崩', [() => { throw new Error('net down'); }], ['头痛'], s => {
    A(!s.err, '不抛错（本地兜底接管）', s.err ? s.err.message : '(无异常)');
    A(s.tips.indexOf('网络异常') !== -1 || s.log.indexOf('网络异常') !== -1, '提示「网络异常，已改用本地识别」', clip(s.tips || s.log));
  });

  await run('6 /api/chat 返回 429 → 本地兜底且不崩', [() => resp(429, { ok: false, error: 'too_many' })], ['头痛'], s => {
    A(!s.err, '不抛错（本地兜底接管）', s.err ? s.err.message : '(无异常)');
    A(s.tips.indexOf('模型暂不可用') !== -1 || s.log.indexOf('模型暂不可用') !== -1, '提示「模型暂不可用，已改用本地识别」', clip(s.tips || s.log));
  });

  await run('7 「烧到 39 度」派生 high_fever 并标注来源', [() => resp(200, { ok: true, content: '{"symptoms":[],"question":""}' })], ['烧到 39 度'], s => {
    A(s.state.indexOf('高热 ≥39℃') !== -1, '状态行含「高热 ≥39℃」', clip(s.state));
    A(s.state.indexOf('（体温）') !== -1, '状态行标注来源「（体温）」', clip(s.state));
  });

  await run('8 改口「其实没发烧」撤回 high_fever', [() => resp(200, { ok: true, content: '{"symptoms":[],"question":""}' })], ['烧到 39 度', '其实没发烧'], s => {
    A(s.state.indexOf('高热 ≥39℃') === -1, '改口后状态行不再含「高热 ≥39℃」', clip(s.state));
  });

  await run('9 连续 ask 最多追问 2 次', [
    () => resp(200, { ok: true, content: '{"symptoms":[],"ask":{"slot":"durationDays","question":""}}' }),
    () => resp(200, { ok: true, content: '{"symptoms":[],"ask":{"slot":"severity","question":""}}' }),
    () => resp(200, { ok: true, content: '{"symptoms":["fever"],"ask":{"slot":"location","question":""}}' })
  ], ['不太舒服', '有点影响', '胸口不舒服'], s => {
    const asks = (s.log.match(/agent-opts/g) || []).length;
    A(asks === 2, '追问恰好 2 次', asks + ' 次');
    A(s.log.indexOf('主要不舒服的位置在哪里') === -1, '第 3 轮不再继续追问', clip(s.log));
  });

  await run('10 症状满 2 个不再追问', [() => resp(200, { ok: true, content: '{"symptoms":["sore_throat","fever"],"ask":{"slot":"location","question":""}}' })], ['嗓子疼发烧'], s => {
    A(s.calls === 1, 'fetch 调用 1 次', s.calls + ' 次');
    A(s.log.indexOf('可能方向') !== -1, '直接给出「可能方向」结果', clip(s.log));
    A(s.log.indexOf('主要不舒服的位置在哪里') === -1, '满 2 个症状不追问位置', clip(s.log));
  });

  await run('11 连续两轮报同一症状，第二轮不再说「记下了」', [
    () => resp(200, { ok: true, content: '{"symptoms":["sore_throat"],"question":""}' }),
    () => resp(200, { ok: true, content: '{"symptoms":["sore_throat"],"question":""}' })
  ], ['嗓子疼三天', '嗓子还是疼'], s => {
    const cnt = (s.log.match(/好，记下了/g) || []).length;
    A(cnt === 1, '「好，记下了」只出现 1 次（第二轮不重复）', cnt + ' 次');
  });

  globalThis.fetch = ORIGIN;
  console.log('');
  results.forEach(r => {
    if (r.ok) { console.log('PASS ' + r.name); return; }
    console.log('FAIL ' + r.name);
    console.log('  输入：' + r.detail.input);
    console.log('  异常：' + (r.detail.err || '(无)'));
    console.log('  ' + r.message);
    console.log('  界面：' + r.detail.log);
  });
  const pass = results.filter(r => r.ok).length;
  console.log('\n对话链路 ' + pass + '/' + results.length + ' 通过');
  process.exitCode = pass === results.length ? 0 : 1;
})();