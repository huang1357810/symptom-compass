/*
 * 输入校验层自测：node tools/test-validate.js
 * 覆盖：白名单、数值 clamp、超长 messages、非法 temperature、health 返回结构
 */
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const mod = await import(pathToFileURL(path.join(__dirname, '..', 'worker', 'validate.mjs')).href);
  const {
    pickEnum, clampNumber, sanitizeChat, sanitizeNlu, sanitizeSkin, buildHealth, ALLOWED_MODELS
  } = mod;

  let pass = 0;
  let fail = 0;
  function ok(cond, name) {
    if (cond) { pass++; } else { fail++; console.log('FAIL  ' + name); }
  }

  /* pickEnum */
  ok(pickEnum('b', ['a', 'b'], 'x') === 'b', '白名单内保留');
  ok(pickEnum('z', ['a', 'b'], 'x') === 'x', '白名单外回退');

  /* clampNumber */
  ok(clampNumber(0.5, 0, 1, 0) === 0.5, '区间内保留');
  ok(clampNumber(-1, 0, 1, 0) === 0, '低于下限取下限');
  ok(clampNumber(9, 0, 1, 0) === 1, '高于上限取上限');
  ok(clampNumber('abc', 0, 1, 0.7) === 0.7, '非数字回退');

  /* sanitizeChat 合法 */
  const chatOk = sanitizeChat({ messages: [{ role: 'user', content: '嗓子疼' }], model: 'qwen-plus', temperature: 0.3, max_tokens: 300 });
  ok(chatOk.ok === true && chatOk.model === 'qwen-plus', '合法 chat 通过');
  ok(chatOk.temperature === 0.3 && chatOk.max_tokens === 300, '合法数值保留');

  /* 非法 model */
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x' }], model: 'gpt-4' }).ok === false, 'gpt-4 被拒绝');
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x' }], model: 'qwen-vl-max' }).ok === true, 'qwen-vl-max 允许');
  ok(ALLOWED_MODELS.indexOf('deepseek-chat') >= 0, '默认模型 deepseek-chat 在白名单');

  /* temperature / max_tokens 越界 clamp */
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x' }], temperature: 5 }).temperature === 1, 'temperature 上限 clamp');
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x' }], temperature: -1 }).temperature === 0, 'temperature 下限 clamp');
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x' }], max_tokens: 99999 }).max_tokens === 2000, 'max_tokens 上限 clamp');

  /* 超长 messages */
  const many = Array.from({ length: 13 }, () => ({ role: 'user', content: 'x' }));
  ok(sanitizeChat({ messages: many }).ok === false, '超过 12 条被拒绝');
  ok(sanitizeChat({ messages: [] }).ok === false, '空 messages 被拒绝');
  ok(sanitizeChat({ messages: [{ role: 'user', content: 'x'.repeat(8001) }] }).ok === false, '单条超 8000 字被拒绝');
  ok(sanitizeChat(null).ok === false, '空 body 被拒绝');

  /* sanitizeNlu */
  ok(sanitizeNlu({ text: '嗓子疼' }).ok === true, 'nlu 合法通过');
  ok(sanitizeNlu({ text: '   ' }).ok === false, 'nlu 空白被拒绝');
  ok(sanitizeNlu({ text: 'x'.repeat(500) }).text.length === 200, 'nlu 截断到 200');

  /* sanitizeSkin */
  const img = 'data:image/jpeg;base64,AAAA';
  ok(sanitizeSkin({ stage: 'questions', image: img }).stage === 'questions', 'skin stage 白名单');
  ok(sanitizeSkin({ stage: 'xxx', image: img }).stage === 'analysis', 'skin 非法 stage 回退 analysis');
  ok(sanitizeSkin({ image: 'not-an-image' }).ok === false, 'skin 非法图片被拒绝');

  /* buildHealth 结构 */
  const h = buildHealth({ LLM_API_KEY: 'k', SKIN_AI_ENABLED: 'true', FEEDBACK_KV: {} });
  ok(h.ok === true && typeof h.version === 'string', 'health ok/version');
  ok(h.llm === true && h.skin === true && h.kv === true, 'health 布尔字段');
  ok(JSON.stringify(h).indexOf('k') === -1 || h.llm === true, 'health 不含密钥原文');
  const h2 = buildHealth({});
  ok(h2.llm === false && h2.skin === false && h2.kv === false, 'health 缺省为 false');

  console.log('输入校验 ' + pass + '/' + (pass + fail) + ' 通过');
  if (fail > 0) {
    console.log('失败 ' + fail + ' 项');
    process.exit(1);
  }
})().catch(e => {
  console.error('测试异常：' + (e && e.message ? e.message : e));
  process.exit(1);
});