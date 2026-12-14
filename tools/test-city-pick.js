/*
 * 同名城市选省份测试：node tools/test-city-pick.js
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

const citiesMatch = html.match(/const CN_CITIES = (\{[\s\S]*?\});/);
const ambigMatch = html.match(/const CN_AMBIG = (\{[\s\S]*?\});/);
if (!citiesMatch || !ambigMatch) { console.error('未找到 CN_CITIES / CN_AMBIG'); process.exit(1); }
const CN_CITIES = new Function('return ' + citiesMatch[1])();
const CN_AMBIG = new Function('return ' + ambigMatch[1])();

let total = 0; const errors = [];
const ok = (name, cond, expected, actual) => { total++; if (!cond) errors.push(name + '：期望 ' + expected + '，实际 ' + actual); };

/* 1 条目数 */
const nc = Object.keys(CN_CITIES).length, na = Object.keys(CN_AMBIG).length;
ok('CN_CITIES 条目 ≥ 1100', nc >= 1100, '≥1100', nc);
ok('CN_AMBIG 条目 ≥ 15', na >= 15, '≥15', na);

/* 2 太和：2 个候选，省份含黑龙江、重庆 */
{
  const v = CN_AMBIG['太和'];
  const provs = Array.isArray(v) ? v.map(o => o[0]) : [];
  ok('CN_AMBIG.太和 有 2 个候选且含黑龙江、重庆',
    !!v && v.length === 2 && provs.indexOf('黑龙江') !== -1 && provs.indexOf('重庆') !== -1,
    '2 个且含黑龙江/重庆', JSON.stringify(v));
}
/* 3 新城：2 个候选，省份含新疆、河南 */
{
  const v = CN_AMBIG['新城'];
  const provs = Array.isArray(v) ? v.map(o => o[0]) : [];
  ok('CN_AMBIG.新城 有 2 个候选且含新疆、河南',
    !!v && v.length === 2 && provs.indexOf('新疆') !== -1 && provs.indexOf('河南') !== -1,
    '2 个且含新疆/河南', JSON.stringify(v));
}
/* 4 洛阳已回到可信表 */
{
  const v = CN_CITIES['洛阳'];
  ok('CN_CITIES.洛阳 坐标约 [112.44,34.67]',
    Array.isArray(v) && Math.abs(v[0] - 112.44) <= 1 && Math.abs(v[1] - 34.67) <= 1,
    '[112.44,34.67]±1', v ? JSON.stringify(v) : 'MISSING');
}

/* 5 新增函数/错误码存在 */
ok('源码含 renderCityPick / chooseCityCoords / city_need_choice',
  html.indexOf('function renderCityPick') !== -1 &&
  html.indexOf('function chooseCityCoords') !== -1 &&
  html.indexOf("city_need_choice") !== -1, '三者都出现', 'missing');

/* 6 fetchWeatherData 第三个参数 forceCoords */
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
const fetchSrc = extractFn(html, 'fetchWeatherData');
ok('fetchWeatherData 第三个参数 forceCoords',
  /function\s+fetchWeatherData\s*\(\s*city\s*,\s*force\s*,\s*forceCoords\s*\)/.test(fetchSrc) &&
  fetchSrc.indexOf('forceCoords') !== -1,
  'fetchWeatherData(city, force, forceCoords)', 'len=' + fetchSrc.length);

/* 7 旧文案消失 */
ok('源码不再出现「请加上省份再试」', html.indexOf('请加上省份再试') === -1, '不存在', 'found');

/* 8 记忆坐标 / 同省不弹选择 / 清空不隐藏整块 */
ok('fetchWeatherData 使用 ENV_COORD_KEY 或 readCityCoord',
  fetchSrc.indexOf('ENV_COORD_KEY') !== -1 || fetchSrc.indexOf('readCityCoord') !== -1,
  '含其一', 'len=' + fetchSrc.length);
ok('源码含 writeCityCoord', html.indexOf('writeCityCoord') !== -1, '存在', 'missing');
ok('CN_AMBIG 判断带 Set(...).size >= 2',
  /new Set\(CN_AMBIG\[rawNorm\]\.map\(o => o\[0\]\)\)\.size >= 2/.test(fetchSrc),
  'Set 去重后 size>=2', 'not matched');
const saveSrc = extractFn(html, 'saveEnvCity');
ok('saveEnvCity 清空分支不再 box.hidden = true',
  saveSrc.indexOf('box.hidden = true') === -1, '不存在 box.hidden = true', 'found');

if (errors.length) {
  console.error('同名城市选省份校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('同名城市选省份 ' + total + '/' + total + ' 通过（' + nc + ' 城市 / ' + na + ' 歧义 / 太和·新城·洛阳 / 函数与 forceCoords / 无旧文案）');