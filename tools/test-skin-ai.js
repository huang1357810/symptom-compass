/*
 * 皮肤 AI 自查自测：node tools/test-skin-ai.js（全部 mock fetch，不调真实模型）
 *
 * 覆盖：结构化裁剪、危险信号升级、poor 质量、药物过滤、固定免责、风景照提示、
 * 两轮消息、JSON 非法/超时回退、前端免责勾选与结果顺序。
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const origFetch = globalThis.fetch;

(async () => {
  const skin = await import(pathToFileURL(path.join(ROOT, 'worker', 'skin-ai.mjs')).href);
  const errors = [];
  let total = 0;
  const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

  /* 1. questions 裁剪 */
  const q1 = skin.sanitizeSkinResult({
    stage: 'questions',
    image_quality: { level: 'good', issues: [], retake_tips: [] },
    features: { morphology: ['斑块', '鳞屑'], color: ['淡红'], border: '边界不清', surface: ['干燥'], uncertain: ['是否有渗液'] },
    questions: [
      { id: 'q1', question: '出现多久了？', why: '病程', options: ['3 天内', '1 周', '1 个月', '半年以上', '说不清', '多余'], allow_free_text: true },
      { id: 'q2', question: '痒不痒？', options: ['痒', '不痒'], allow_free_text: true },
      { id: 'q3', question: '第三个问题', options: ['a'] }
    ],
    differential: [],
    urgency: { level: 'soon', reason: '待补充' },
    red_flags: [],
    actions: [],
    disclaimer: '模型自己写的免责'
  });
  ok('questions 最多保留 2 个', q1.questions.length === 2, q1.questions.length);
  ok('选项最多 5 个', q1.questions[0].options.length === 5, q1.questions[0].options.length);
  ok('不再输出免责字段', q1.disclaimer === undefined && skin.SKIN_DISCLAIMER === undefined, String(q1.disclaimer));

  /* 2. analysis 裁剪与归一 */
  const q2 = skin.sanitizeSkinResult({
    stage: 'analysis',
    image_quality: { level: 'good' },
    differential: [
      { name: '湿疹 / 皮炎类', fit: '高', support: ['对称'], against: [], must_rule_out: false },
      { name: '真菌感染（体癣）', fit: 'medium' },
      { name: '荨麻疹', fit: 'low' },
      { name: '银屑病', fit: 'high' },
      { name: '色素痣', fit: 'high' },
      { name: '第六条', fit: 'high' }
    ],
    urgency: { level: 'bad', reason: 'x' },
    red_flags: [],
    actions: [],
    disclaimer: ''
  });
  ok('方向最多 5 个', q2.differential.length === 5, q2.differential.length);
  ok('吻合度归一为 high/medium/low', q2.differential[0].fit === 'high' && q2.differential[1].fit === 'medium');
  ok('非法 urgency 回退 soon', q2.urgency.level === 'soon', q2.urgency.level);

  /* 3. 危险信号自动升级 */
  const q3 = skin.sanitizeSkinResult({
    stage: 'analysis',
    image_quality: { level: 'good' },
    differential: [],
    urgency: { level: 'routine', reason: 'x' },
    red_flags: ['色素痣近期明显变化'],
    actions: ['尽快皮肤科就诊'],
    disclaimer: ''
  });
  ok('有危险信号时 urgency 至少 urgent', q3.urgency.level === 'urgent', q3.urgency.level);

  /* 4. poor 质量：清空问题与方向 */
  const q4 = skin.sanitizeSkinResult({
    stage: 'questions',
    image_quality: { level: 'poor', issues: ['过暗'], retake_tips: ['补光重拍'] },
    questions: [{ id: 'q1', question: '多久了？' }],
    differential: [{ name: '湿疹', fit: 'high' }],
    urgency: { level: 'soon' },
    red_flags: [],
    actions: [],
    disclaimer: ''
  });
  ok('poor 时不追问', q4.questions.length === 0);
  ok('poor 时不给方向', q4.differential.length === 0);
  ok('poor 保留重拍建议', q4.image_quality.retake_tips.length === 1);

  /* 5. 药物/剂量过滤，否定建议保留 */
  const q5 = skin.sanitizeSkinResult({
    stage: 'analysis',
    image_quality: { level: 'good' },
    differential: [],
    urgency: { level: 'soon' },
    red_flags: [],
    actions: ['涂抹莫匹罗星软膏', '不要自行涂抹激素药膏', '每日 2 次 50mg'],
    disclaimer: ''
  });
  ok('推荐性药名被替换', q5.actions[0] === '具体用药由皮肤科医生决定', q5.actions[0]);
  ok('否定性用药建议保留', q5.actions[1].indexOf('不要自行涂抹') === 0, q5.actions[1]);
  ok('剂量被替换', q5.actions[2] === '具体用药由皮肤科医生决定', q5.actions[2]);

  /* 6. 风景照：方向为空时提示上传皮损照片 */
  const q6 = skin.sanitizeSkinResult({
    stage: 'analysis',
    image_quality: { level: 'good' },
    differential: [],
    urgency: { level: 'routine' },
    red_flags: [],
    actions: [],
    disclaimer: ''
  });
  ok('非皮肤照片提示上传皮损照片', q6.actions.some(x => x.indexOf('皮损') !== -1), JSON.stringify(q6.actions));

  /* 7. 两轮消息 */
  const mQ = skin.buildMessages('questions', { image: 'data:image/jpeg;base64,AAAA', text: '手臂起疹子' });
  ok('第一轮含图片 content', Array.isArray(mQ[1].content) && mQ[1].content.some(c => c.type === 'image_url'));
  const mA = skin.buildMessages('analysis', { image: 'data:image/jpeg;base64,AAAA', features: { color: ['淡红'] }, answers: [{ id: 'q1', answer: '1 周' }] });
  ok('第二轮含特征与回答', JSON.stringify(mA[1].content).indexOf('第一轮特征') !== -1 &&
    JSON.stringify(mA[1].content).indexOf('1 周') !== -1);

  /* 8. 系统提示铁律 */
  const sys = mQ[0].content;
  ['禁止下诊断', '剂量', '只输出 JSON', 'image_quality', 'urgent'].forEach(k => {
    ok('系统提示包含「' + k + '」', sys.indexOf(k) !== -1);
  });

  /* 9. analyzeSkin：正常 JSON（含代码块包裹） */
  const env = { SKIN_AI_API_KEY: 'mock-key' };
  globalThis.fetch = async () => ({
    ok: true, status: 200,
    async json() {
      return { choices: [{ message: { content: '```json\n{"stage":"questions","image_quality":{"level":"good"},"questions":[{"id":"q1","question":"多久了？","options":["3 天","1 周"]}],"differential":[],"urgency":{"level":"soon"},"red_flags":[],"actions":[],"disclaimer":""}\n```' } }] };
    }
  });
  let r = await skin.analyzeSkin(env, { stage: 'questions', image: 'data:image/jpeg;base64,AAAA', text: 'x' });
  ok('正常 JSON 可解析', r.ok === true && r.result.questions.length === 1, JSON.stringify(r && r.result && r.result.questions));

  /* 10. 非 JSON → null */
  globalThis.fetch = async () => ({ ok: true, status: 200, async json() { return { choices: [{ message: { content: '抱歉，我无法判断' } }] }; } });
  r = await skin.analyzeSkin(env, { stage: 'analysis', image: 'data:image/jpeg;base64,AAAA' });
  ok('非 JSON 返回 bad_json（回退本地）', r.ok === false && r.reason === 'bad_json', JSON.stringify(r));

  /* 11. 超时 → null（重试 1 次） */
  let calls = 0;
  globalThis.fetch = async () => { calls += 1; const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
  r = await skin.analyzeSkin(env, { stage: 'analysis', image: 'data:image/jpeg;base64,AAAA' });
  ok('超时返回 timeout', r.ok === false && r.reason === 'timeout', JSON.stringify(r));
  ok('失败重试 1 次（共 2 次）', calls === 2, 'calls=' + calls);

  /* 12. 无 key → no_key */
  globalThis.fetch = async () => { throw new Error('should not call'); };
  r = await skin.analyzeSkin({}, { stage: 'analysis', image: 'data:image/jpeg;base64,AAAA' });
  ok('无 key 返回 no_key', r.ok === false && r.reason === 'no_key', JSON.stringify(r));

  /* 12c. 401 → http_401；reason 不含密钥/Authorization/data:image */
  globalThis.fetch = async () => ({ ok: false, status: 401, async json() { return {}; } });
  const r401 = await skin.analyzeSkin({ SKIN_AI_API_KEY: 'sk-SECRET-XYZ' }, { stage: 'analysis', image: 'data:image/jpeg;base64,AAAA' });
  ok('401 → reason http_401', r401.ok === false && r401.reason === 'http_401', JSON.stringify(r401));
  const reasonStr = JSON.stringify(r401);
  ok('reason 不含密钥/Authorization/data:image', reasonStr.indexOf('sk-SECRET-XYZ') === -1 && reasonStr.indexOf('Bearer') === -1 && reasonStr.indexOf('data:image') === -1, reasonStr);

  /* 12b. callVision 请求体含 max_tokens=2000；默认超时 20000ms */
  let capBody = null, capMs = null;
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn, ms) => { capMs = ms; return origSetTimeout(fn, ms); };
  globalThis.fetch = async (u, opts) => { capBody = JSON.parse(opts.body); return { ok: true, status: 200, async json() { return { choices: [{ message: { content: '{"stage":"analysis","image_quality":{"level":"good"},"differential":[],"urgency":{"level":"routine"},"red_flags":[],"actions":[],"disclaimer":""}' } }] }; } }; };
  await skin.analyzeSkin(env, { stage: 'analysis', image: 'data:image/jpeg;base64,AAAA' });
  globalThis.setTimeout = origSetTimeout;
  ok('callVision 请求体含 max_tokens=2000', capBody && capBody.max_tokens === 2000, JSON.stringify(capBody && capBody.max_tokens));
  ok('默认超时为 20000ms', capMs === 20000, String(capMs));

  globalThis.fetch = origFetch;

  /* 13. 前端静态约束 */
  const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
  ok('前端有免责勾选', html.indexOf('id="skinConsent"') !== -1);
  ok('前端有允许 AI 勾选', html.indexOf('id="skinAllowAi"') !== -1);
  ok('未勾选不能上传的提示', html.indexOf('请先勾选同意再上传') !== -1);
  ok('AI 失败兜底文案', html.indexOf('AI 分析暂不可用') !== -1);
  ok('请求带 prompt 版本', html.indexOf("const SKIN_AI_VERSION = 'skin-v1'") !== -1 || html.indexOf('skin-v1') !== -1);
  const iRed = html.indexOf('result.red_flags');
  const iDiff = html.indexOf('result.differential');
  const iDisc = html.indexOf('result.disclaimer');
  ok('结果顺序：危险信号 → 方向', iRed > 0 && iRed < iDiff, iRed + ',' + iDiff);
  ok('结果区不再渲染免责字段', iDisc === -1, String(iDisc));
  ok('前端有 AI 识图设置开关', html.indexOf('id="skinAiEnabled"') !== -1);
  ok('前端有急救词前置', html.indexOf('SKIN_EMERGENCY_RE') !== -1);
  ok('前端有 AI 设置存储键', html.indexOf('mingbian.skin.ai.v1') !== -1);
  ok('压缩最长边 1280', html.indexOf('const max = 1280') !== -1);
  ok('JPEG 质量 0.72', html.indexOf("toDataURL('image/jpeg', 0.72)") !== -1);
  ok('质量检查提示', html.indexOf('照片太小，请靠近一点重拍') !== -1);
  ok('设置区不再含「测试连接」按钮', html.indexOf('id="skinAiTest"') === -1);
  ok('仍含「开启 AI 识图」勾选框', html.indexOf('id="skinAiEnabled"') !== -1 && html.indexOf('开启 AI 识图') !== -1);

  /* 14. 每日调用上限（默认 20，可配）与前端错误区分 */
  const rate = await import(pathToFileURL(path.join(ROOT, 'worker', 'skin-rate.mjs')).href);
  const makeKv = () => { const m = new Map(); return { async get(k){ return m.has(k) ? m.get(k) : null; }, async put(k, v){ m.set(k, v); } }; };

  ok('未设置时默认上限为 20', rate.skinDailyLimit({}) === 20, String(rate.skinDailyLimit({})));

  {
    const env = { FEEDBACK_KV: makeKv() };
    let firstTrue = 0;
    for (let i = 1; i <= 21; i++){ if (await rate.skinDailyLimited(env, '1.1.1.1')){ firstTrue = i; break; } }
    ok('默认 20：第 20 次不拒、第 21 次被拒', firstTrue === 21, '第 ' + firstTrue + ' 次');
  }
  {
    const env = { FEEDBACK_KV: makeKv(), SKIN_AI_DAILY_LIMIT: '3' };
    const rs = [];
    for (let i = 1; i <= 4; i++) rs.push(await rate.skinDailyLimited(env, '2.2.2.2'));
    ok('配置上限 3：前 3 次放行、第 4 次被拒', rs[0] === false && rs[1] === false && rs[2] === false && rs[3] === true, JSON.stringify(rs));
  }
  ok('KV 不可用时不阻断', (await rate.skinDailyLimited({}, '3.3.3.3')) === false);

  ok('前端 daily_limit 显示「今天的 AI 识图次数用完了」', html.indexOf('今天的 AI 识图次数用完了') !== -1);

  const rs0 = html.indexOf('async function runSkinAi');
  const rs1 = html.indexOf('function renderSkinQuestions');
  const runSkinSrc = (rs0 !== -1 && rs1 !== -1) ? html.slice(rs0, rs1) : '';
  ok('前端 daily_limit 分支仍渲染本机结论', runSkinSrc.indexOf("'daily_limit'") !== -1 && runSkinSrc.indexOf('renderSkinResult()') !== -1, String(runSkinSrc.length));

  const idxSrc = fs.readFileSync(path.join(ROOT, 'worker', 'index.js'), 'utf8');
  ok('服务端命中日限返回 429 且 error 为 daily_limit', /error:\s*'daily_limit'/.test(idxSrc) && idxSrc.indexOf('skinDailyLimited(env, ip)') !== -1 && idxSrc.indexOf(', 429)') !== -1);

  if (errors.length) {
    console.error('皮肤 AI 自查校验失败：\n  ' + errors.join('\n  '));
    process.exit(1);
  }
  console.log('皮肤 AI 自查 ' + total + '/' + total + ' 通过（结构化/升级/poor/药物过滤/风景照/两轮/回退/急救词/设置开关/压缩/前端约束/max_tokens/超时/reason）');
})();