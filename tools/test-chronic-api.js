/*
 * 慢病随访改走本站 /api/chat 后不再持有用户 API Key：node tools/test-chronic-api.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'chronic.html'), 'utf8');

let total = 0; const errors = [];
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

/* 1 三个 Key 输入框已删除 */
ok('不再有 #apiKey', html.indexOf('id="apiKey"') === -1);
ok('不再有 #apiBase', html.indexOf('id="apiBase"') === -1);
ok('不再有 #apiModel', html.indexOf('id="apiModel"') === -1);

/* 2 不再携带 Authorization / Bearer */
ok('不含 Authorization', html.indexOf('Authorization') === -1);
ok('不含 Bearer 前缀', html.indexOf('Bearer ') === -1);

/* 3 走本站代理 */
ok("含 fetch('/api/chat'", html.indexOf("fetch('/api/chat'") !== -1);

/* 4 本地降级仍在 */
ok('仍保留 localAnswer 降级', html.indexOf('localAnswer') !== -1);

/* 5 迁移清除老 Key */
ok('含迁移清理分支',
  html.indexOf('旧版本把 API Key 存在本机') !== -1 ||
  (html.indexOf('state.settings = {}') !== -1 && html.indexOf('state.settings.key') !== -1));

/* 6 不含 sk- 片段 */
ok('不含 sk- 片段', html.indexOf('sk-') === -1, 'found@' + html.indexOf('sk-'));

if (errors.length) {
  console.error('慢病随访 /api/chat 校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('慢病随访 /api/chat ' + total + '/' + total + ' 通过（无 Key 输入 / 无 Authorization / 走 /api/chat / 本地降级 / 迁移清 Key / 无 sk-）');