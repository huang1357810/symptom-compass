/*
 * 前置「使用须知」页自测：node tools/test-gate.js
 *
 * 覆盖：门厅在 body 最前且层级盖住视图、初始禁用确认按钮、
 * 正文关键内容（120/不能诊断/不上传/模型/剂量）、
 * 免责文案已集中到门厅（产品内不再散落）、localStorage 读写、重看入口，
 * 以及危险信号与用药红级等安全提示仍保留。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

const errors = [];
let total = 0;
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

/* 切片：门厅正文 / 门厅外其余 HTML */
const gateStart = html.indexOf('<div id="gate"');
const heroStart = html.indexOf('<header class="hero"');
const bodyStart = html.indexOf('id="gateBody"');
const footStart = html.indexOf('class="gate-foot"');
const gateBody = (bodyStart !== -1 && footStart !== -1) ? html.slice(bodyStart, footStart) : '';
const outsideGate = (gateStart !== -1 && heroStart !== -1)
  ? html.slice(0, gateStart) + html.slice(heroStart)
  : html;

/* a. 门厅位置与层级 */
ok('门厅存在于页面', gateStart !== -1);
ok('门厅在 .hero 之前（body 最前）', gateStart !== -1 && heroStart !== -1 && gateStart < heroStart, gateStart + ',' + heroStart);
const firstView = html.indexOf('data-view=');
ok('门厅早于任何 data-view 视图', gateStart !== -1 && firstView !== -1 && gateStart < firstView, gateStart + ',' + firstView);

const gateZ = /\.gate\{[^}]*z-index:(\d+)/.exec(html);
const viewRule = /\.view\{([^}]*)\}/.exec(html);
const viewZ = viewRule && /z-index:(\d+)/.test(viewRule[1]) ? parseInt(/z-index:(\d+)/.exec(viewRule[1])[1], 10) : 0;
ok('门厅 z-index 大于 .view', !!gateZ && parseInt(gateZ[1], 10) > viewZ, 'gate=' + (gateZ && gateZ[1]) + ' view=' + viewZ);

/* b. 确认按钮初始禁用 */
const gateOkTag = /<button[^>]*id="gateOk"[^>]*>/.exec(html);
ok('确认按钮初始 disabled', !!gateOkTag && /\bdisabled\b/.test(gateOkTag[0]), gateOkTag && gateOkTag[0]);

/* c. 门厅正文含关键内容 */
ok('正文含「120」', gateBody.indexOf('120') !== -1);
ok('正文含「不能诊断」', gateBody.indexOf('不能诊断') !== -1);
ok('正文含「不会上传」', gateBody.indexOf('不会上传') !== -1);
ok('正文含「模型」', gateBody.indexOf('模型') !== -1);
ok('正文含「剂量」', gateBody.indexOf('剂量') !== -1);
ok('正文含「我已知晓」按钮文案', html.indexOf('我已知晓，开始使用') !== -1);

/* d. 门厅之外不再出现免责类文案 */
['仅供参考', '不替代就医', '不构成诊断'].forEach(w => {
  ok('门厅外不含「' + w + '」', outsideGate.indexOf(w) === -1);
});

/* e. localStorage 读写 mingbian.gate.v1 */
ok('含 localStorage.getItem(\'mingbian.gate.v1\')', html.indexOf("localStorage.getItem('mingbian.gate.v1')") !== -1);
ok('含 localStorage.setItem(\'mingbian.gate.v1\'', html.indexOf("localStorage.setItem('mingbian.gate.v1'") !== -1);

/* f. 危险信号安全提示仍保留 */
ok('仍保留「立即拨打 120」急救提示', html.indexOf('立即拨打 120') !== -1);

/* g. 用药红级提示仍保留 */
ok('用药红级样式仍在（safety-box li.red）', html.indexOf('safety-box li.red') !== -1);
ok('用药红级规则仍在（level: \'red\'）', html.indexOf("level: 'red'") !== -1);
ok('用药红级具体提示仍在', html.indexOf('出血风险叠加，通常不建议同服') !== -1);

/* h. 重看入口：存在且清除存储键 */
ok('存在「重新查看使用须知」入口', html.indexOf('id="reopenGate"') !== -1 && html.indexOf('重新查看使用须知') !== -1);
ok('重看入口清 localStorage.removeItem(\'mingbian.gate.v1\')', html.indexOf("localStorage.removeItem('mingbian.gate.v1')") !== -1);

/* 门厅滚动解禁逻辑存在 */
ok('门厅滚动解锁逻辑存在', /scrollTop \+ body\.clientHeight >= body\.scrollHeight/.test(html));
ok('读完提示文案存在', html.indexOf('已读完，可以开始了') !== -1);

if (errors.length) {
  console.error('使用须知页校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('使用须知页 ' + total + '/' + total + ' 通过（位置/层级/禁用/正文/免责集中/存储/重看/急救与红级保留/滚动解锁）');