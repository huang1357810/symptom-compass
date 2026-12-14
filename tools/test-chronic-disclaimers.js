/*
 * 慢病随访页免责套话移除校验：node tools/test-chronic-disclaimers.js
 *
 * 断言：常驻免责套话已删除；急症阈值提示、chatMode 状态、断网降级提示仍在。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'chronic.html'), 'utf8');

let total = 0; const errors = [];
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

/* 已删除的常驻免责 */
ok('不含「仅作健康管理参考」', html.indexOf('仅作健康管理参考') === -1);
ok('不含「不能替代医生面诊」', html.indexOf('不能替代医生面诊') === -1);
ok('不含「不提供诊断、处方或调药建议」', html.indexOf('不提供诊断、处方或调药建议') === -1);
ok('不含 id="chatNote"', html.indexOf('id="chatNote"') === -1);

/* 必须保留的急症阈值与状态/降级 */
ok('仍包含「立即就医或拨打 120」', html.indexOf('立即就医或拨打 120') !== -1);
ok('仍包含「血压 ≥180/110」', html.indexOf('血压 ≥180/110') !== -1);
ok("仍包含 $('chatMode').textContent", html.indexOf("$('chatMode').textContent") !== -1);
ok('仍包含「本地知识库」', html.indexOf('本地知识库') !== -1);

if (errors.length) {
  console.error('慢病随访免责移除校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('慢病随访免责移除 ' + total + '/' + total + ' 通过（4 项套话已删 / 急症阈值·chatMode·降级仍在）');