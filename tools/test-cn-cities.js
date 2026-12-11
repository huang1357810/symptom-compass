/*
 * 内置中国城市坐标表测试：node tools/test-cn-cities.js
 *
 * 断言：CN_CITIES 条目 ≥1100；12 个验收城市坐标在 ±1 度内；
 * 源码不再出现「请加上省份再试」；fetchWeatherData 内含 CN_CITIES 与 city_not_found。
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'site', 'index.html'), 'utf8');

const m = html.match(/const CN_CITIES = (\{[\s\S]*?\});/);
if (!m) { console.error('未找到 CN_CITIES'); process.exit(1); }
const CN_CITIES = new Function('return ' + m[1])();

let total = 0; const errors = [];
const ok = (name, cond, expected, actual) => { total++; if (!cond) errors.push(name + '：期望 ' + expected + '，实际 ' + actual); };

/* 1 条目数 */
const keyCount = Object.keys(CN_CITIES).length;
ok('CN_CITIES 条目数 ≥ 1100', keyCount >= 1100, '≥1100', keyCount);

/* 2 12 个验收城市，[经度, 纬度]，容差 ±1 度 */
const expected = {
  '商丘': [115.66, 34.41], '周口': [114.65, 33.61], '洛阳': [112.44, 34.67],
  '新乡': [113.80, 35.19], '邢台': [114.49, 37.06], '保定': [115.46, 38.87],
  '唐山': [118.18, 39.64], '杭州': [120.16, 30.29], '北京': [116.40, 39.91],
  '上海': [121.47, 31.22], '广州': [113.26, 23.13], '成都': [104.07, 30.67]
};
Object.keys(expected).forEach(function (name) {
  const exp = expected[name];
  const got = CN_CITIES[name];
  const inTol = Array.isArray(got) && got.length === 2 &&
    Math.abs(got[0] - exp[0]) <= 1 && Math.abs(got[1] - exp[1]) <= 1;
  ok('城市坐标 ' + name, inTol, JSON.stringify(exp) + '±1度', got ? JSON.stringify(got) : 'MISSING');
});

/* 3 文案：不再出现「请加上省份再试」 */
ok('源码不再出现「请加上省份再试」', html.indexOf('请加上省份再试') === -1, '不存在', 'found');

/* 4 fetchWeatherData 使用内置表与 city_not_found */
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
ok('fetchWeatherData 含 CN_CITIES 与 city_not_found',
  fetchSrc.indexOf('CN_CITIES') !== -1 && fetchSrc.indexOf('city_not_found') !== -1,
  '两者都出现', 'len=' + fetchSrc.length);

if (errors.length) {
  console.error('内置城市表校验失败：\n  ' + errors.join('\n  '));
  process.exit(1);
}
console.log('内置城市表 ' + total + '/' + total + ' 通过（' + keyCount + ' 条 / 12 城 ±1° / 无旧文案 / fetchWeatherData 接线）');