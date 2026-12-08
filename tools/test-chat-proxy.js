/*
 * /api/chat 代理自测：node tools/test-chat-proxy.js（mock fetch，不调真实模型）
 *
 * 覆盖：无 key 503、方法限制、messages 校验、体积上限、正常转发、上游 401、超时、限流 10/分。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

if (!globalThis.crypto) globalThis.crypto = require('crypto').webcrypto;

const ROOT = path.join(__dirname, '..');

function makeKV() {
  const map = new Map();
  return {
    async get(k) { return map.has(k) ? map.get(k) : null; },
    async put(k, v) { map.set(k, String(v)); },
    async delete(k) { map.delete(k); },
    async list() { return { keys: [], list_complete: true }; }
  };
}

(async () => {
  const auth = await import(pathToFileURL(path.join(ROOT, 'worker', 'auth.mjs')).href);
  const { summarizeFeedback } = await import(pathToFileURL(path.join(ROOT, 'worker', 'feedback-stats.mjs')).href);
  const { validateEvals } = await import(pathToFileURL(path.join(ROOT, 'worker', 'evals-schema.mjs')).href);
  const evalsSeed = JSON.parse(fs.readFileSync(path.join(ROOT, 'worker', 'evals-seed.json'), 'utf8'));
  const validate = await import(pathToFileURL(path.join(ROOT, 'worker', 'validate.mjs')).href);
  const __rate = await import(pathToFileURL(path.join(ROOT, 'worker', 'skin-rate.mjs')).href);

  let src = fs.readFileSync(path.join(ROOT, 'worker', 'index.js'), 'utf8');
  src = src.replace(/^import \{ summarizeFeedback \} from '\.\/feedback-stats\.mjs';$/m, '');
  src = src.replace(/^import \{ validateEvals \} from '\.\/evals-schema\.mjs';$/m, '');
  src = src.replace(/^import \{[\s\S]*?\} from '\.\/auth\.mjs';$/m, '');
  src = src.replace(/^import evalsSeed from '\.\/evals-seed\.json';$/m, '');
  src = src.replace(/^import \{ extractSymptoms \} from '\.\/nlu-llm\.mjs';$/m, '');
  src = src.replace(/^import \{ analyzeSkin, SKIN_PROMPT_VERSION \} from '\.\/skin-ai\.mjs';$/m, '');
  src = src.replace(/^import \{ sanitizeChat, sanitizeNlu, sanitizeSkin, buildHealth \} from '\.\/validate\.mjs';$/m, '');
  src = src.replace(/^import .*from '\.\/skin-rate\.mjs';$/m, '');
  src = src.replace('export default {', 'globalThis.__worker = {');

  const sandbox = Object.assign({}, globalThis, {
    URL: globalThis.URL, Response: globalThis.Response, Request: globalThis.Request,
    Headers: globalThis.Headers, crypto: globalThis.crypto,
    AbortController: globalThis.AbortController,
    TextEncoder: globalThis.TextEncoder, TextDecoder: globalThis.TextDecoder,
    setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout,
    summarizeFeedback, validateEvals, evalsSeed,
    fetch: function () { return globalThis.fetch.apply(globalThis, arguments); },
    extractSymptoms: async () => null,
    analyzeSkin: async () => null, skinDailyLimit: __rate.skinDailyLimit, skinDailyLimited: __rate.skinDailyLimited,
    SKIN_PROMPT_VERSION: 'skin-v1',
    register: auth.register, login: auth.login, logout: auth.logout, me: auth.me,
    recover: auth.recover, deleteAccount: auth.deleteAccount,
    resolveFeedbackOwner: auth.resolveFeedbackOwner,
    listUsers: auth.listUsers, userFeedback: auth.userFeedback,
    timelineGet: auth.timelineGet, timelineAppend: auth.timelineAppend, timelineClear: auth.timelineClear,
    getCookie: auth.getCookie, sessionCookie: auth.sessionCookie,
    clearCookie: auth.clearCookie, jsonNoStore: auth.jsonNoStore,
    sanitizeChat: validate.sanitizeChat, sanitizeNlu: validate.sanitizeNlu,
    sanitizeSkin: validate.sanitizeSkin, buildHealth: validate.buildHealth,
    __worker: null
  });
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox, { timeout: 10000 });
  const worker = sandbox.__worker;

  const errors = [];
  const ok = (name, cond, detail) => { if (!cond) errors.push(name + (detail ? '：' + detail : '')); };
  const baseEnv = () => ({ FEEDBACK_KV: makeKV(), LLM_API_KEY: 'mock-key', LLM_BASE: 'https://mock.example/v1', LLM_MODEL: 'mock-vl' });

  const call = (env, body, ip, method) => worker.fetch(new Request('https://example.com/api/chat', {
    method: method || 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip || '1.1.1.1' },
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body))
  }), env);

  const okResp = { ok: true, status: 200, async json() { return { choices: [{ message: { content: '{"ok":1}' } }] }; } };

  /* 1. 无 key → 503 */
  let env = { FEEDBACK_KV: makeKV() };
  globalThis.fetch = async () => okResp;
  let r = await call(env, { messages: [{ role: 'user', content: 'hi' }] });
  let j = await r.json();
  ok('无 key 返回 503', r.status === 503 && j.error.indexOf('未配置模型密钥') !== -1, r.status + ' ' + j.error);

  /* 2. 非 POST → 405 */
  r = await call(baseEnv(), undefined, '1.1.1.1', 'GET');
  ok('GET 返回 405', r.status === 405, r.status);

  /* 3. messages 非数组 → 400 */
  env = baseEnv();
  r = await call(env, { messages: 'x' });
  ok('messages 非数组 400', r.status === 400, r.status);

  /* 4. messages 超过 12 → 400 */
  r = await call(env, { messages: new Array(13).fill({ role: 'user', content: 'x' }) });
  ok('messages 超过 12 条 400', r.status === 400, r.status);

  /* 5. 单条 content 超过 8000 → 400 */
  r = await call(env, { messages: [{ role: 'user', content: 'a'.repeat(8001) }] });
  ok('单条内容过长 400', r.status === 400, r.status);

  /* 6. 请求体超过 200KB → 400 */
  r = await call(env, 'x'.repeat(200 * 1024 + 10));
  ok('请求体过大 400', r.status === 400, r.status);

  /* 7. 正常转发 */
  let captured = null;
  globalThis.fetch = async (url, opts) => { captured = { url, opts, body: JSON.parse(opts.body) }; return okResp; };
  r = await call(env, { messages: [{ role: 'user', content: '你好' }], model: 'qwen-vl-max' });
  j = await r.json();
  ok('正常返回 ok+content', r.ok && j.ok === true && j.content === '{"ok":1}', JSON.stringify(j));
  ok('转发使用服务端 Key', captured && captured.opts.headers.Authorization === 'Bearer mock-key');
  ok('转发到 /chat/completions', captured && captured.url === 'https://mock.example/v1/chat/completions', captured && captured.url);
  ok('请求体 model 优先', captured && captured.body.model === 'qwen-vl-max');

  /* 8. 上游 401 → 401 */
  globalThis.fetch = async () => ({ ok: false, status: 401, async json() { return {}; } });
  r = await call(baseEnv(), { messages: [{ role: 'user', content: 'x' }] });
  ok('上游 401 透传 401', r.status === 401, r.status);

  /* 9. 超时 → 502 */
  globalThis.fetch = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
  r = await call(baseEnv(), { messages: [{ role: 'user', content: 'x' }] });
  j = await r.json();
  ok('超时返回 502 且提示', r.status === 502 && j.error.indexOf('超时') !== -1, r.status + ' ' + j.error);

  /* 10. 限流 10/分：第 11 次 429 */
  globalThis.fetch = async () => okResp;
  env = baseEnv();
  const codes = [];
  for (let i = 0; i < 11; i++) {
    const rr = await call(env, { messages: [{ role: 'user', content: 'x' }] }, '9.9.9.9');
    codes.push(rr.status);
  }
  ok('同 IP 第 11 次触发 429', codes[10] === 429, codes.join(','));

  if (errors.length) {
    console.error('chat 代理校验失败：\n  ' + errors.join('\n  '));
    process.exit(1);
  }
  console.log('chat 代理 12/12 通过（503/405/400 校验/正常转发/401/超时/限流）');
})();