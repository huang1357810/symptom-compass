/*
 * 视图结构测试：node tools/test-views.js
 * 断言：4 个功能视图/返回栏/门厅六卡/无 data-act skin/skin 归属/history 规则/关键 id 仍存
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

let total = 0; const errors = [];
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };
const idx = s => html.indexOf(s);

/* 1 恰好 4 个功能视图（加 home 共 5 个 .view） */
const funcViews = ['view-triage', 'view-med', 'view-skin', 'view-profile'];
funcViews.forEach(v => ok('存在功能视图 #' + v, idx('id="' + v + '"') !== -1, v));
ok('恰好 4 个功能视图 id（不含 home）', (html.match(/id="view-(?!home)[a-z]+"/g) || []).length === 4, (html.match(/id="view-(?!home)[a-z]+"/g) || []).join(','));
ok('共 5 个 .view 容器', (html.match(/class="view"/g) || []).length === 5, (html.match(/class="view"/g) || []).length);

/* 2 每个功能视图内都有 .vbar 与 .vback */
funcViews.forEach(v => {
  const start = idx('id="' + v + '"');
  const win = start >= 0 ? html.slice(start, start + 320) : '';
  ok(v + ' 顶部有 .vbar', win.indexOf('class="vbar"') !== -1);
  ok(v + ' 有 .vback', win.indexOf('class="vback"') !== -1);
});

/* 3 门厅 6 卡 data-view 顺序 + 慢病随访为 href */
const navM = html.match(/<nav class="home-grid"[\s\S]*?<\/nav>/);
const nav = navM ? navM[0] : '';
const seq = Array.from(nav.matchAll(/data-view="([^"]+)"/g)).map(m => m[1]);
ok('门厅 data-view 顺序 = triage,med,med,skin,profile', seq.join(',') === 'view-triage,view-med,view-med,view-skin,view-profile', seq.join(','));
ok('慢病随访为 href chronic.html', nav.indexOf('href="chronic.html"') !== -1);

/* 4 不存在 data-act="skin" */
ok('不存在 data-act="skin"', html.indexOf('data-act="skin"') === -1);

/* 5 #skinPhoto 在 view-skin 内、不在 intake 内 */
const skinPhoto = idx('id="skinPhoto"');
const viewSkin = idx('id="view-skin"');
const viewMed = idx('id="view-med"');
const intake = idx('id="intake"');
const intakeEnd = html.indexOf('</section>', intake);
ok('#skinPhoto 在 view-skin 区间内', skinPhoto > viewSkin && skinPhoto < viewMed, skinPhoto + ' in (' + viewSkin + ',' + viewMed + ')');
ok('#skinPhoto 不在 intake 内', !(html.slice(intake, intakeEnd).indexOf('id="skinPhoto"') !== -1), 'intake[' + intake + ',' + intakeEnd + ']');

/* 6 #skinSummary 在 view-skin 内 */
const skinSummary = idx('id="skinSummary"');
ok('#skinSummary 在 view-skin 区间内', skinSummary > viewSkin && skinSummary < viewMed, skinSummary + ' in (' + viewSkin + ',' + viewMed + ')');

/* 7 .vback 处理不含 history.back() */
ok('全文件不存在 history.back(', html.indexOf('history.back(') === -1);

/* 8 showView 内存在 pushState 与 replaceState */
const sv = html.match(/function showView\([\s\S]*?\n\}/);
const svText = sv ? sv[0] : '';
ok('showView 含 history.pushState', svText.indexOf('history.pushState') !== -1);
ok('showView 含 history.replaceState', svText.indexOf('history.replaceState') !== -1);

/* 9 VIEW_SHORT 值集合 */
const vs = html.match(/var VIEW_SHORT = \{([^}]*)\}/);
const vals = vs ? Array.from(vs[1].matchAll(/:\s*'([a-z]+)'/g)).map(m => m[1]).sort() : [];
ok('VIEW_SHORT 值 = home/med/profile/skin/triage', vals.join(',') === 'home,med,profile,skin,triage', vals.join(','));

/* 10 test-dom-contract 的 11 个关键 id 仍存在 */
[['nluInput', 'id="nluInput"'], ['go', 'id="go"'], ['toResults', 'id="toResults"'], ['triage', 'id="triage"'],
 ['results', 'id="results"'], ['list', 'id="list"'], ['feedback', 'id="feedback"'], ['envTips', 'id="envTips"'],
 ['largeTextToggle', 'id="largeTextToggle"'], ['clear', 'id="clear"'], ['logo', 'class="logo"']].forEach(function (x) {
  ok('关键元素仍在 ' + x[0], html.indexOf(x[1]) !== -1, x[1]);
});

if (errors.length) {
  console.error('视图结构校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('视图结构 ' + total + '/' + total + ' 通过（4 视图/返回栏/门厅六卡/皮肤归属/history/关键 id）');