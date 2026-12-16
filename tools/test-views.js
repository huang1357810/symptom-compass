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

/* ---- 三 bug 修复回归断言 ---- */
/* 11 data-view 值只能是合法视图（不允许 front/back） */
const dvVals = Array.from(html.matchAll(/data-view="([^"]*)"/g)).map(m => m[1]);
const allowViews = ['view-home', 'view-triage', 'view-med', 'view-skin', 'view-profile'];
ok('data-view 值均为合法视图（无 front/back）', dvVals.every(v => allowViews.includes(v)), Array.from(new Set(dvVals)).join(','));

/* 12 人体图翻页用 data-face front/back */
ok('.body-tab 使用 data-face 且有 front/back', html.indexOf('class="body-tab on" data-face="front"') !== -1 && html.indexOf('class="body-tab" data-face="back"') !== -1);
ok('人体图 <g> 不再使用 data-view', html.indexOf('<g class="body-view" data-view') === -1);

/* 13 initViews 选择器限定门厅入口 */
const iv = html.match(/function initViews\([\s\S]*?\n\}/);
const ivText = iv ? iv[0] : '';
ok('initViews 选择器限定门厅入口（含 .home-grid/home-card）', ivText.indexOf('.home-grid') !== -1 && ivText.indexOf('home-card') !== -1, ivText.slice(0, 90));

/* 14 #profileModal 在 #view-profile 内 */
const vpStart = html.indexOf('id="view-profile"');
const vpEnd = html.indexOf('/view-profile -->');
const pm = html.indexOf('id="profileModal"');
ok('#profileModal 在 #view-profile 内', vpStart !== -1 && vpEnd !== -1 && pm > vpStart && pm < vpEnd, 'vp[' + vpStart + ',' + vpEnd + '] pm=' + pm);

/* 15 不再出现「点身体部位 / 3D」 */
ok('无「点身体部位 / 3D」字样', html.indexOf('点身体部位 / 3D') === -1);

/* 16 四个功能视图仍各有 vbar/vback */
ok('四个功能视图 vbar=4 且 vback=4', (html.match(/class="vbar"/g) || []).length === 4 && (html.match(/class="vback"/g) || []).length === 4, 'vbar=' + (html.match(/class="vbar"/g) || []).length);

/* 17 路由回归：#/home、#/med 不再白屏（applyHashRoute 复用 viewFromHash + 兜底） */
function extractFn(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  const i = src.indexOf('{', start);
  let depth = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  return '';
}
const ahrSrc = extractFn(html, 'applyHashRoute');
ok('applyHashRoute 复用 viewFromHash(', ahrSrc.indexOf('viewFromHash(') !== -1);
ok('applyHashRoute 有兜底回门厅分支', ahrSrc.indexOf("showView('view-home'") !== -1);
const vfhSrc = extractFn(html, 'viewFromHash');
const vsSrc = (html.match(/var VIEW_SHORT = \{[^}]*\};/) || [''])[0];
function runViewFromHash(hash) {
  const f = new Function('location', vsSrc + '\n' + vfhSrc + '\nreturn viewFromHash();');
  return f({ hash: hash });
}
[['#/home', 'view-home'], ['#/triage', 'view-triage'], ['#/med', 'view-med'],
 ['#/skin', 'view-skin'], ['#/profile', 'view-profile']].forEach(function (p) {
  ok('viewFromHash ' + p[0] + ' → ' + p[1], runViewFromHash(p[0]) === p[1], runViewFromHash(p[0]));
});

/* 18 用药页不再整页折叠：view-med 区间无 details，两张卡直接相邻 */
const medStart = html.indexOf('id="view-med"');
const medEnd = html.indexOf('id="view-profile"');
const medSeg = (medStart !== -1 && medEnd !== -1 && medEnd > medStart) ? html.slice(medStart, medEnd) : '';
ok('view-med 区间不含 details', medSeg.indexOf('<details') === -1, 'len=' + medSeg.length);
ok('view-med 区间同时含 medQueryCard 与 medAskCard',
  medSeg.indexOf('id="medQueryCard"') !== -1 && medSeg.indexOf('id="medAskCard"') !== -1, 'len=' + medSeg.length);
const detailsCount = (html.match(/<details/g) || []).length;
ok('details 数量（用药整页折叠与皮肤设置折叠各移除 1 后为 6）', detailsCount === 6, '实际 ' + detailsCount);

/* 19 用药页双页签：自查 / 问答 */
const tabsBlock = (html.match(/<div class="med-tabs"[\s\S]*?<\/div>/) || [''])[0];
const tabValList = tabsBlock.match(/data-medtab="([^"]+)"/g) || [];
ok('存在 med-tabs 且恰好 2 个 data-medtab（query / ask）',
  tabsBlock.indexOf('class="med-tabs"') !== -1 && tabValList.length === 2 &&
    tabValList.join('|') === 'data-medtab="query"|data-medtab="ask"',
  '实际 ' + tabValList.join(','));
const setTabSrc = extractFn(html, 'setMedTab');
ok('setMedTab 函数体同时含 medQueryCard 与 medAskCard',
  setTabSrc.indexOf('medQueryCard') !== -1 && setTabSrc.indexOf('medAskCard') !== -1, 'len=' + setTabSrc.length);
const homeMedCards = html.match(/<button[^>]*class="home-card"[^>]*data-view="view-med"[^>]*>/g) || [];
const homeTabVals = homeMedCards.map(s => (s.match(/data-medtab="([^"]+)"/) || [])[1] || '');
ok('首页两张用药卡各带 data-medtab 且一 ask 一 query',
  homeMedCards.length === 2 && homeTabVals.slice().sort().join(',') === 'ask,query',
  'cards=' + homeMedCards.length + ' vals=' + homeTabVals.join(','));
const dmButtons = html.match(/<button[^>]*data-medtab[^>]*>/g) || [];
ok('未复用 .pager-tab（med-tab 存在、data-medtab 元素不含 pager-tab）',
  html.indexOf('med-tab') !== -1 && html.indexOf('data-medtab') !== -1 &&
    dmButtons.length >= 2 && dmButtons.every(s => !/pager-tab/.test(s)),
  'buttons=' + dmButtons.length + ' pagerReuse=' + dmButtons.filter(s => /pager-tab/.test(s)).length);
ok('applyHashRoute 函数体含 setMedTab', ahrSrc.indexOf('setMedTab') !== -1, 'len=' + ahrSrc.length);

/* 20 搜索框移入全部症状折叠区 */
const allSymStart = html.indexOf('id="allSymptomsBox"');
const allSymEnd = html.indexOf('</details>', allSymStart);
const searchPos = html.indexOf('id="search"');
ok('搜索框位于全部症状折叠区内',
  allSymStart !== -1 && allSymEnd !== -1 && searchPos > allSymStart && searchPos < allSymEnd,
  'search 在 allSymptomsBox 区间内', 'start=' + allSymStart + ' search=' + searchPos + ' end=' + allSymEnd);
ok('页签文案不再包含「说一句话 / 搜索」',
  html.indexOf('说一句话 / 搜索') === -1, '不存在', 'found');

/* 21 内页返回按钮统一为胶囊，文案统一「← 返回首页」 */
const vbackRule = (html.match(/\.vback\{[^}]*\}/) || [''])[0];
ok('.vback 使用胶囊圆角 border-radius:999px',
  vbackRule.indexOf('border-radius:999px') !== -1, '含 border-radius:999px', 'len=' + vbackRule.length);
const backPlain = (html.match(/← 返回(?!首页)/g) || []).length;
const backHome = (html.match(/← 返回首页/g) || []).length;
ok('返回按钮文案统一为「← 返回首页」',
  backPlain === 0 && backHome === 4, '0 个「← 返回」/ 4 个「← 返回首页」', backPlain + ' / ' + backHome);

/* 22 内页顶部栏改为通栏深绿页头（与慢病随访一致） */
const showViewSrc = extractFn(html, 'showView');
ok('showView 函数体含 inner-view 切换',
  showViewSrc.indexOf('inner-view') !== -1, '含 inner-view', 'len=' + showViewSrc.length);
const vbarRule = (html.match(/\.vbar\{[^}]*\}/) || [''])[0];
ok('.vbar 使用深绿渐变 linear-gradient(122deg',
  vbarRule.indexOf('linear-gradient(122deg') !== -1, '含 linear-gradient(122deg', 'len=' + vbarRule.length);
const vsubCount = (html.match(/class="vsub"/g) || []).length;
ok('四处 vsub 副标题', vsubCount === 4, '4 处', vsubCount);

/* 23 后退恢复用药页签 / profileModal 改 region / 须知措辞 */
const vfhSrc2 = extractFn(html, 'viewFromHash');
ok('viewFromHash 含 medask 别名', vfhSrc2.indexOf('medask') !== -1, '含 medask', 'len=' + vfhSrc2.length);
ok('profileModal 不再是 aria-modal 模态框', !/id="profileModal"[^>]*aria-modal/.test(html), '不匹配 aria-modal', 'matched');
ok('须知不再写「照片经你勾选同意后才会发送」', html.indexOf('照片经你勾选同意后才会发送') === -1, '不存在', 'found');

/* 24 档案登录后可见：未登录只留标题与登录区 */
ok('renderAccount 切换 body.ac-on', html.indexOf("classList.toggle('ac-on'") !== -1, "含 classList.toggle('ac-on'", 'missing');
ok('存在登录提示条 #profileGate', html.indexOf('id="profileGate"') !== -1, '存在', 'missing');
ok('CSS 含 body:not(.ac-on)', html.indexOf('body:not(.ac-on)') !== -1, '存在', 'missing');
const gateHideRule = (html.match(/body:not\(\.ac-on\)[\s\S]*?\{display:none\}/) || [''])[0];
ok('隐藏块不含 .profile-tools', gateHideRule.indexOf('.profile-tools') === -1, '不含 .profile-tools', 'len=' + gateHideRule.length);

/* 25 footer 位于 view-profile 之后、.wrap 闭合之前 */
const footerPos = html.indexOf('<footer');
const profilePos = html.indexOf('id="view-profile"');
ok('footer 位于 view-profile 之后',
  footerPos !== -1 && profilePos !== -1 && footerPos > profilePos,
  'footer 在 profile 之后', 'footer=' + footerPos + ' profile=' + profilePos);
const footerEnd = html.indexOf('</footer>');
const scriptAfterFooter = html.indexOf('<script', footerEnd);
const tailAfterFooter = (footerEnd !== -1 && scriptAfterFooter > footerEnd)
  ? html.slice(footerEnd + '</footer>'.length, scriptAfterFooter) : '';
ok('footer 之后只剩 .wrap 闭合与 script',
  /^\s*<\/div>\s*$/.test(tailAfterFooter), '只有 </div> 与 script', JSON.stringify(tailAfterFooter.slice(0, 40)));

if (errors.length) {
  console.error('视图结构校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('视图结构 ' + total + '/' + total + ' 通过（4 视图/返回栏/门厅六卡/皮肤归属/history/关键 id）');