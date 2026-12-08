/*
 * 智能体入口页测试：node tools/test-assistant.js
 * assistant.html 已改为纯跳转页（location.replace 到首页门厅），不再内嵌六宫格菜单与任何判定逻辑。
 * 断言 5 条：存在 / ≤40 行 / 含 location.replace('./index.html') / 无六宫格类名 / 无症状用药关键词表。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const file = path.join(ROOT, 'site', 'assistant.html');

const errors = [];
let total = 0;
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

/* 1 assistant.html 存在 */
const exists = fs.existsSync(file);
const html = exists ? fs.readFileSync(file, 'utf8') : '';
ok('assistant.html 存在', exists);

/* 2 文件不超过 40 行 */
const lineCount = html ? html.split(/\r?\n/).length : 0;
ok('文件不超过 40 行', lineCount > 0 && lineCount <= 40, lineCount + ' 行');

/* 3 含 location.replace('./index.html') */
ok("含 location.replace('./index.html')", html.indexOf("location.replace('./index.html')") !== -1);

/* 4 不含六宫格相关类名（home-grid / home-card） */
ok('不含六宫格类名 home-grid/home-card', html.indexOf('home-grid') === -1 && html.indexOf('home-card') === -1);

/* 5 不含任何症状/用药关键词表（DIR、RED、medCheck 等） */
const banned = /\b(DIR|RED|analyze|renderTriage|medAnswer|medCheck)\b/;
const bm = html.match(banned);
ok('不含症状/用药关键词表标识', !bm, bm && bm[0]);

if (errors.length) {
  console.error('智能体入口页校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('智能体入口页 ' + total + '/' + total + ' 通过（存在 / ≤40 行 / location.replace / 无六宫格 / 无关键词表）');