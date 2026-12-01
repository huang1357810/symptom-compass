/*
 * 用药问答测试：node tools/test-med-ask.js
 *
 * 覆盖 medAskRequest / medAskHtml 的 8 项行为：
 * 双输入校验、请求参数、429/异常降级、XSS 转义、缓存命中、我不确定原样渲染、输入截断 60。
 * 用 vm 在沙箱里跑页面脚本，注入 crypto(webcrypto) / TextEncoder / sessionStorage / fetch。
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

function boot() {
  const calls = [];
  const store = makeStorage();
  let impl = async () => okResp('可以同用。');
  const sb = {
    console,
    crypto: nodeCrypto.webcrypto,
    TextEncoder,
    sessionStorage: store,
    fetch: (...a) => { calls.push(a); return impl(...a); }
  };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(script[1] + '\n;globalThis.__o={medAskRequest,medAskHtml,MED_ASK_SYSTEM};', sb, { timeout: 10000 });
  return { api: sb.__o, calls, store, setImpl: f => { impl = f; } };
}

const results = [];
function ok(name, cond, expected, actual) { results.push({ name, ok: !!cond, expected, actual }); }
const clip = s => String(s == null ? '' : s).replace(/\s+/g, ' ').slice(0, 160);

(async () => {
  /* 1 两个输入都填才发请求；缺一个不发 */
  {
    const b = boot(); b.setImpl(async () => okResp('可以同用。'));
    const r1 = await b.api.medAskRequest('布洛芬', '酒精');
    const afterBoth = b.calls.length;
    const b2 = boot();
    const r2 = await b2.api.medAskRequest('布洛芬', '');
    ok('1 两个都填 → 发请求', r1.kind === 'ok' && afterBoth === 1, 'kind=ok 且 fetch=1 次', 'kind=' + r1.kind + ' fetch=' + afterBoth);
    ok('1 缺一个 → 不发请求', r2.kind === 'invalid' && b2.calls.length === 0, 'kind=invalid 且 fetch=0 次', 'kind=' + r2.kind + ' fetch=' + b2.calls.length);
  }

  /* 2 请求体参数：temperature 0.2 / max_tokens 250 / model qwen-plus / system 原文 / user「A 与 B」 */
  {
    const b = boot(); b.setImpl(async () => okResp('可以同用。'));
    await b.api.medAskRequest('华法林', '西柚');
    const body = JSON.parse(b.calls[0][1].body);
    ok('2 temperature=0.2', body.temperature === 0.2, '0.2', body.temperature);
    ok('2 max_tokens=250', body.max_tokens === 250, '250', body.max_tokens);
    ok('2 model=qwen-plus', body.model === 'qwen-plus', 'qwen-plus', body.model);
    ok('2 system 为原文且 user 为「A 与 B」',
      body.messages[0].role === 'system' && body.messages[0].content === b.api.MED_ASK_SYSTEM &&
      body.messages[1].role === 'user' && body.messages[1].content === '华法林 与 西柚',
      'system=原文，user=华法林 与 西柚', 'user=' + body.messages[1].content);
  }

  /* 3 429 → 问得太频繁 */
  {
    const b = boot(); b.setImpl(async () => errResp(429));
    const r = await b.api.medAskRequest('测试药甲', '测试物乙');
    const v = b.api.medAskHtml('测试药甲', '测试物乙', r);
    ok('3 429 → ratelimit 且文案正确', r.kind === 'ratelimit' && v.html.indexOf('问得太频繁') !== -1, 'kind=ratelimit 且含「问得太频繁」', 'kind=' + r.kind + ' html=' + clip(v.html));
  }

  /* 4 fetch 抛异常 → AI 暂不可用，不崩溃 */
  {
    const b = boot(); b.setImpl(async () => { throw new Error('net down'); });
    let crashed = false; let r;
    try { r = await b.api.medAskRequest('抛错药甲', '抛错物乙'); } catch (e) { crashed = true; }
    const v = r ? b.api.medAskHtml('抛错药甲', '抛错物乙', r) : { html: '' };
    ok('4 fetch 异常 → error 且不崩溃', !crashed && r.kind === 'error' && v.html.indexOf('AI 暂不可用') !== -1, 'kind=error 且含「AI 暂不可用」', crashed ? '抛异常' : ('kind=' + r.kind));
  }

  /* 5 模型返回 <script> → 转义后不生效 */
  {
    const b = boot();
    const v = b.api.medAskHtml('药A', '药B', { kind: 'ok', answer: '<script>alert(1)</script>', a: '药A', b: '药B' });
    ok('5 <script> 被转义', v.html.indexOf('<script>') === -1 && v.html.indexOf('&lt;script&gt;') !== -1, '无原始 <script>，含转义', 'html=' + clip(v.html));
  }

  /* 6 相同问题第二次命中缓存，fetch 不增加 */
  {
    const b = boot(); b.setImpl(async () => okResp('缓存内容'));
    const r1 = await b.api.medAskRequest('缓存药甲', '缓存物乙');
    const afterFirst = b.calls.length;
    const r2 = await b.api.medAskRequest('缓存药甲', '缓存物乙');
    ok('6 第二次命中缓存', afterFirst === 1 && b.calls.length === 1 && r2.cached === true && r2.answer === '缓存内容', 'fetch 恒为 1 次且 answer=缓存内容', 'fetch=' + b.calls.length + ' cached=' + (r2 && r2.cached));
  }

  /* 7 「我不确定」原样渲染（灰色）不被替换 */
  {
    const b = boot();
    const v = b.api.medAskHtml('药A', '药B', { kind: 'ok', answer: '我不确定。资料有限，无法给出确定结论。', a: '药A', b: '药B' });
    ok('7 我不确定 原样渲染', v.html.indexOf('我不确定') !== -1 && /unsure/.test(v.html), '含「我不确定」且带 unsure 样式', 'html=' + clip(v.html));
  }

  /* 8 输入 200 字 → 截断到 60 字 */
  {
    const b = boot(); b.setImpl(async () => okResp('可以同用。'));
    const long = 'a'.repeat(200);
    await b.api.medAskRequest(long, 'B');
    const body = JSON.parse(b.calls[0][1].body);
    const user = body.messages[1].content;
    const expected = 'a'.repeat(60) + ' 与 B';
    ok('8 输入截断到 60 字', user === expected, expected.slice(0, 20) + '…（60 个 a）+ 与 B', 'user 长度=' + user.length + ' 前缀=' + user.slice(0, 12));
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
  console.log('用药问答 ' + results.length + ' 项断言通过（8 类场景）');
})();