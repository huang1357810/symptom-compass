/*
 * 用药问答测试（单输入框整句版）：node tools/test-med-ask.js
 *
 * 覆盖 medAskRequest / medAskHtml / initMedAsk 的 11 项行为：
 * 空/单字不发请求、整句请求参数、120 截断、429/异常降级、XSS 转义、
 * 我不确定灰色、同页与跨页缓存、示例按钮只填不发。
 * 用 vm 跑页面脚本，注入 crypto(webcrypto)/TextEncoder/localStorage/fetch。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const nodeCrypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/);
if (!script) { console.error('未找到 script 块'); process.exit(1); }

function makeStorage() {
  const mem = {};
  return { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
}
const okResp = content => ({ ok: true, status: 200, async json() { return { ok: true, content }; } });
const errResp = status => ({ ok: false, status, async json() { return { ok: false }; } });

/* 纯函数沙箱：可直接调用 medAskRequest / medAskHtml */
function bootApi(storage) {
  const calls = [];
  let impl = async () => okResp('可以同用。');
  const sb = {
    console, crypto: nodeCrypto.webcrypto, TextEncoder, localStorage: storage,
    fetch: (...a) => { calls.push(a); return impl(...a); }
  };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(script[1] + '\n;globalThis.__o={medAskRequest,medAskHtml,MED_ASK_SYSTEM};', sb, { timeout: 10000 });
  return { api: sb.__o, calls, setImpl: f => { impl = f; } };
}

/* DOM 沙箱：用于验证示例按钮只填不发 */
function makeEl(id) {
  const el = {
    id, listeners: {}, className: '', innerHTML: '', textContent: '', value: '', disabled: false, hidden: false,
    focused: false, style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    focus() { el.focused = true; },
    addEventListener(t, fn) { (el.listeners[t] = el.listeners[t] || []).push(fn); },
    querySelectorAll() { return []; }, querySelector() { return null; }, appendChild() {}, setAttribute() {}, getAttribute() { return null; }
  };
  return el;
}
function makeQuick(q) {
  return { listeners: {}, textContent: '示例', getAttribute(k) { return k === 'data-q' ? q : null; },
    addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); } };
}
function bootDom(storage, sampleQs) {
  const calls = [];
  let impl = async () => okResp('可以同用。');
  const els = {};
  const textarea = makeEl('medAskQ');
  const button = makeEl('medAskBtn');
  const box = makeEl('medAskResult');
  const card = makeEl('medAskCard');
  const quicks = sampleQs.map(makeQuick);
  card.querySelectorAll = sel => (sel === '.medask-quick' ? quicks : []);
  els.medAskCard = card; els.medAskQ = textarea; els.medAskBtn = button; els.medAskResult = box;
  const doc = {
    getElementById(id) { return els[id] || (els[id] = makeEl(id)); },
    querySelector() { return null; }, querySelectorAll() { return []; },
    addEventListener() {}, createElement() { return makeEl('x'); }, body: makeEl('body'), documentElement: makeEl('html')
  };
  const sb = {
    console, document: doc, navigator: {}, location: { search: '', protocol: 'http:', href: '' },
    localStorage: storage, history: { replaceState() {} },
    setTimeout, clearTimeout, AbortController, crypto: nodeCrypto.webcrypto, TextEncoder,
    fetch: (...a) => { calls.push(a); return impl(...a); }
  };
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(script[1], sb, { timeout: 10000 });
  vm.runInContext('initMedAsk()', sb);
  return { els, calls, quicks, setImpl: f => { impl = f; } };
}

const results = [];
function ok(name, cond, expected, actual) { results.push({ name, ok: !!cond, expected, actual }); }
const clip = s => String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, 160);

(async () => {
  /* 1 空输入 / 单字输入 → 不发请求 */
  {
    const b = bootApi(makeStorage());
    const r0 = await b.api.medAskRequest('');
    const r1 = await b.api.medAskRequest('好');
    const r2 = await b.api.medAskRequest('   ');
    ok('1 空/单字/空白 → 不请求', r0.kind === 'invalid' && r1.kind === 'invalid' && r2.kind === 'invalid' && b.calls.length === 0,
      '三者为 invalid 且 fetch=0', [r0.kind, r1.kind, r2.kind].join(',') + ' fetch=' + b.calls.length);
  }

  /* 2 正常整句 → fetch 1 次，user 内容与输入一致 */
  {
    const b = bootApi(makeStorage());
    const q = '我在吃华法林，牙疼能吃布洛芬吗';
    const r = await b.api.medAskRequest(q);
    const body = JSON.parse(b.calls[0][1].body);
    ok('2 整句发送 user=原文', r.kind === 'ok' && b.calls.length === 1 && body.messages[1].content === q,
      'fetch=1 且 user 等于输入', 'fetch=' + b.calls.length + ' user=' + body.messages[1].content);
  }

  /* 3 请求体参数 */
  {
    const b = bootApi(makeStorage());
    await b.api.medAskRequest('他汀和西柚能一起吃吗');
    const body = JSON.parse(b.calls[0][1].body);
    ok('3 temperature=0.2', body.temperature === 0.2, '0.2', body.temperature);
    ok('3 max_tokens=250', body.max_tokens === 250, '250', body.max_tokens);
    ok('3 model=qwen-plus', body.model === 'qwen-plus', 'qwen-plus', body.model);
    ok('3 system 为整句版原文', body.messages[0].role === 'system' && body.messages[0].content === b.api.MED_ASK_SYSTEM,
      'system=MED_ASK_SYSTEM', 'role=' + body.messages[0].role);
  }

  /* 4 150 字 → 截断 120 */
  {
    const b = bootApi(makeStorage());
    const long = '啊'.repeat(150);
    await b.api.medAskRequest(long);
    const user = JSON.parse(b.calls[0][1].body).messages[1].content;
    ok('4 输入截断到 120 字', user.length === 120 && user === '啊'.repeat(120), '120 个「啊」', '长度=' + user.length);
  }

  /* 5 <script> 转义 */
  {
    const b = bootApi(makeStorage());
    const v = b.api.medAskHtml('药A和药B', { kind: 'ok', answer: '<script>alert(1)</script>', q: '药A和药B' });
    ok('5 <script> 被转义', v.html.indexOf('<script>') === -1 && v.html.indexOf('&lt;script&gt;') !== -1,
      '无原始 <script>，含转义', 'html=' + clip(v.html));
  }

  /* 6 429 → 文案，且保留问句 */
  {
    const b = bootApi(makeStorage());
    b.setImpl(async () => errResp(429));
    const q = '测试问句甲乙';
    const r = await b.api.medAskRequest(q);
    const v = b.api.medAskHtml(q, r);
    ok('6 429 → 问得太频繁且保留问句', r.kind === 'ratelimit' && v.html.indexOf('问得太频繁') !== -1 && v.html.indexOf('问：' + q) !== -1,
      'kind=ratelimit 且含「问得太频繁」「问：测试问句甲乙」', 'kind=' + r.kind + ' html=' + clip(v.html));
  }

  /* 7 fetch 抛异常 → 文案，不崩溃 */
  {
    const b = bootApi(makeStorage());
    b.setImpl(async () => { throw new Error('net down'); });
    let crashed = false; let r;
    try { r = await b.api.medAskRequest('抛错问句丙丁'); } catch (e) { crashed = true; }
    const v = r ? b.api.medAskHtml('抛错问句丙丁', r) : { html: '' };
    ok('7 fetch 异常 → AI 暂不可用且不崩溃', !crashed && r.kind === 'error' && v.html.indexOf('AI 暂不可用') !== -1,
      'kind=error 且含「AI 暂不可用」', crashed ? '抛异常' : ('kind=' + r.kind));
  }

  /* 8 我不确定 → unsure */
  {
    const b = bootApi(makeStorage());
    const v = b.api.medAskHtml('药A和药B', { kind: 'ok', answer: '我不确定。资料有限，无法给出确定结论。', q: '药A和药B' });
    ok('8 我不确定 → 带 unsure', v.html.indexOf('我不确定') !== -1 && /unsure/.test(v.html),
      '含「我不确定」且带 unsure', 'html=' + clip(v.html));
  }

  /* 9 相同问句第二次命中缓存，fetch 不增加；并显示缓存小字 */
  {
    const b = bootApi(makeStorage());
    b.setImpl(async () => okResp('缓存答案'));
    const q = '缓存问句甲乙';
    await b.api.medAskRequest(q);
    const afterFirst = b.calls.length;
    const r2 = await b.api.medAskRequest(q);
    const v = b.api.medAskHtml(q, r2);
    ok('9 同页第二次命中缓存', afterFirst === 1 && b.calls.length === 1 && r2.cached === true && r2.answer === '缓存答案',
      'fetch 恒为 1 次且 cached=true', 'fetch=' + b.calls.length + ' cached=' + (r2 && r2.cached));

    ok('9 命中缓存显示小字', v.html.indexOf('（结果来自本地缓存）') !== -1, '含「（结果来自本地缓存）」', clip(v.html));
  }

  /* 10 新建沙箱（模拟重开页面）后仍命中缓存 */
  {
    const storage = makeStorage();
    const b1 = bootApi(storage);
    b1.setImpl(async () => okResp('持久答案'));
    const q = '跨页问句丙丁';
    await b1.api.medAskRequest(q);
    const b2 = bootApi(storage);
    b2.setImpl(async () => { throw new Error('不应再次请求'); });
    const r = await b2.api.medAskRequest(q);
    ok('10 重开页面仍命中缓存', b2.calls.length === 0 && r.kind === 'ok' && r.cached === true && r.answer === '持久答案',
      '新沙箱 fetch=0 且 cached=true', 'fetch=' + b2.calls.length + ' cached=' + (r && r.cached));
  }

  /* 11 点示例按钮 → textarea 被填充且不发送 */
  {
    const b = bootDom(makeStorage(), ['华法林和布洛芬能一起吃吗', '吃完头孢能喝酒吗', '他汀和西柚能一起吃吗', '左氧氟沙星和牛奶能一起吃吗']);
    const quick = b.quicks[0];
    quick.listeners.click.forEach(fn => fn());
    ok('11 示例按钮只填不发', b.els.medAskQ.value === '华法林和布洛芬能一起吃吗' && b.calls.length === 0 && b.els.medAskQ.focused === true,
      'textarea 填示例、fetch=0、获得焦点', 'value=' + b.els.medAskQ.value + ' fetch=' + b.calls.length);
  }

  const failed = results.filter(r => !r.ok);
  if (failed.length) {
    console.error('用药问答测试失败：');
    failed.forEach(f => {
      console.error('  ✗ ' + f.name);
      console.error('    期望：' + f.expected);
      console.error('    实际：' + f.actual);
    });
    process.exit(1);
  }
  console.log('用药问答 ' + results.length + ' 项断言通过（11 类场景）');
})();