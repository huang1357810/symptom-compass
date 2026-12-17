/*
 * 提醒横幅校验：node tools/test-reminder-banner.js
 *
 * 断言：提醒已从居中模态改为图表容器内顶部横幅（advise）+ 页面顶部横幅（care），
 * 旧模态（care-mask / care-open / dialog / aria-modal）已从提醒组件移除，
 * 横幅样式/动画/响应式/自动隐藏/7 天静默均已接线。
 *
 * 说明：#gate 使用须知仍是合法的 role="dialog" aria-modal，不属本次范围，
 * 故「无 dialog/aria-modal」只针对提醒横幅本身断言，而非全文件。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');
const htmlN = html.replace(/\r\n/g, '\n');

let total = 0; const errors = [];
const ok = (name, cond, detail) => { total++; if (!cond) errors.push(name + (detail ? '：' + detail : '')); };

function extractFn(src, name) {
  const s = src.indexOf('function ' + name + '(');
  if (s < 0) return '';
  const i = src.indexOf('{', s);
  let d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) return src.slice(s, j + 1); }
  }
  return '';
}

/* 1 结构位置：careSlot 在 .wrap 顶部，adviseSlot 在图容器内且在 #relgraph 之前 */
const wrapIdx = html.indexOf('id="relgraphWrap"');
const advSlotIdx = html.indexOf('id="adviseSlot"');
const advBannerIdx = html.indexOf('id="adviseBanner"');
const relIdx = html.indexOf('id="relgraph"');
const careSlotIdx = html.indexOf('id="careSlot"');
const careBannerIdx = html.indexOf('id="careBanner"');
ok('careBanner 在 careSlot 内', careSlotIdx !== -1 && careBannerIdx > careSlotIdx, 'idx=' + careSlotIdx + '>' + careBannerIdx);
ok('adviseSlot 在 relgraphWrap 内且在 #relgraph 之前',
  wrapIdx !== -1 && advSlotIdx > wrapIdx && advSlotIdx < relIdx, 'wrap=' + wrapIdx + ' slot=' + advSlotIdx + ' rel=' + relIdx);
ok('adviseBanner 在 #relgraph 之前', advBannerIdx > advSlotIdx && advBannerIdx < relIdx, 'idx=' + advBannerIdx);

/* 2 两个横幅都属于非模态 status role */
const careTag = (html.match(/<div class="reminder-bar" id="careBanner"[^>]*>/) || [''])[0];
const advTag = (html.match(/<div class="reminder-bar" id="adviseBanner"[^>]*>/) || [''])[0];
ok('careBanner 是 role=status 非模态',
  careTag.indexOf('role="status"') !== -1 && careTag.indexOf('role="dialog"') === -1 && careTag.indexOf('aria-modal') === -1, careTag);
ok('adviseBanner 是 role=status 非模态',
  advTag.indexOf('role="status"') !== -1 && advTag.indexOf('role="dialog"') === -1 && advTag.indexOf('aria-modal') === -1, advTag);

/* 3 旧模态类彻底移除 */
ok('源码无 care-mask', html.indexOf('care-mask') === -1, 'found');
ok('源码无 care-open', html.indexOf('care-open') === -1, 'found');
ok('源码无 care-banner 旧类', html.indexOf('care-banner') === -1, 'found');
ok('源码无 careTitle 旧 id', html.indexOf('careTitle') === -1, 'found');

/* 4 CSS：高度折叠 + 滑入淡出 */
const slotRule = (html.match(/\.reminder-slot\{[\s\S]*?\}/) || [''])[0];
const barRule = (html.match(/\.reminder-bar\{[\s\S]*?\}/) || [''])[0];
ok('.reminder-slot 初始 0fr', slotRule.indexOf('grid-template-rows:0fr') !== -1, 'len=' + slotRule.length);
ok('.reminder-slot.is-open 1fr', html.indexOf('.reminder-slot.is-open{grid-template-rows:1fr}') !== -1, 'missing');
ok('.reminder-bar 背景 #FFF8F0', barRule.indexOf('#FFF8F0') !== -1, 'missing');
ok('.reminder-bar 左侧 4px #F0A868', barRule.indexOf('border-left:4px solid #F0A868') !== -1, 'missing');
ok('.reminder-bar 初始 translateY(-100%)', barRule.indexOf('translateY(-100%)') !== -1, 'missing');
ok('.reminder-bar opacity 过渡', barRule.indexOf('opacity .4s ease') !== -1, 'missing');
ok('.reminder-bar box-shadow', barRule.indexOf('box-shadow:0 2px 8px rgba(0,0,0,.06)') !== -1, 'missing');

/* 5 响应式 */
ok('移动端按钮竖排', htmlN.indexOf('@media (max-width:767px){\n    .reminder-actions{flex-direction:column') !== -1, 'missing');
ok('移动端副标题 --fs-2', html.indexOf('.reminder-sub{font-size:var(--fs-2)}') !== -1, 'missing');

/* 6 常量与存储 */
ok('REMINDER_AUTO_MS=8000', html.indexOf('const REMINDER_AUTO_MS = 8000;') !== -1, 'missing');
ok('PROFILE_RULES.ignoreDays=7', html.indexOf('ignoreDays: 7,') !== -1, 'missing');
ok('emptyProfile 含 ignoreUntil', html.indexOf('ignoreUntil: {}') !== -1, 'missing');
ok('loadProfile 读 ignoreUntil', html.indexOf('ignoreUntil: data.ignoreUntil || {}') !== -1, 'missing');
const sumFn = extractFn(html, 'summarizeProfile');
ok('summarizeProfile 使用 ignoreUntil', sumFn.indexOf('ignoreUntil') !== -1 && sumFn.indexOf("ignoreUntil['advise:' + dir]") !== -1, 'len=' + sumFn.length);

/* 7 渲染与显示时机 */
const renderFn = extractFn(html, 'renderCareBanner');
ok('renderCareBanner 分渲染 advise/care',
  renderFn.indexOf("renderReminder('advise'") !== -1 && renderFn.indexOf("renderReminder('care'") !== -1, 'len=' + renderFn.length);
const remFn = extractFn(html, 'renderReminder');
ok('renderReminder 含数字高亮与不再提醒', remFn.indexOf('reminder-count') !== -1 && remFn.indexOf('advise-never') !== -1, 'len=' + remFn.length);
const closeFn = extractFn(html, 'closeReminder');
ok('closeReminder 反向滑出（is-leaving + 收起）', closeFn.indexOf('is-leaving') !== -1 && closeFn.indexOf('is-open') !== -1, 'len=' + closeFn.length);
const showFn = extractFn(html, 'showResults');
ok('showResults 补 renderCareBanner()', showFn.indexOf('renderCareBanner()') !== -1, 'len=' + showFn.length);
const viewFn = extractFn(html, 'relGraphViewChange');
ok('relGraphViewChange 补 renderCareBanner()', viewFn.indexOf('renderCareBanner()') !== -1, 'len=' + viewFn.length);
const canShow = extractFn(html, 'adviseCanShow');
ok('adviseCanShow 检查视图/结果/图容器', canShow.indexOf("view-triage") !== -1 && canShow.indexOf("results") !== -1 && canShow.indexOf("relgraphWrap") !== -1, 'len=' + canShow.length);

/* 8 交互委托：两个横幅都绑定 */
ok('点击委托同时绑定两个横幅', html.indexOf("['adviseBanner', 'careBanner']") !== -1, 'missing');
ok('handleCare 传 action/dir/kind', html.indexOf('handleCare(btn.dataset.care, btn.dataset.dir, btn.dataset.kind)') !== -1, 'missing');
const handleFn = extractFn(html, 'handleCare');
ok('handleCare 写 ignoreUntil', handleFn.indexOf('ignoreUntil') !== -1 && handleFn.indexOf('ignoreDays') !== -1, 'len=' + handleFn.length);
ok('handleCare 处理 close 不写 resolved', handleFn.indexOf("action === 'close'") !== -1, 'missing');

/* 9 文案保留 */
['知道了', '7 天内不再提醒', '好多了', '还没好'].forEach(t => {
  ok('含按钮文案「' + t + '」', html.indexOf(t) !== -1, 'missing');
});

if (errors.length) {
  console.error('提醒横幅校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('提醒横幅 ' + total + '/' + total + ' 通过（非模态双横幅 / 滑入淡出 / 高度收起 / 7 天静默 / 显示时机）');